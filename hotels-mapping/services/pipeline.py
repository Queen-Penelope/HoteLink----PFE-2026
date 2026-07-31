from services.convertion import convert_to_csv
from services.extract import extract
from services.transform import transform_chunk
import pandas as pd
import psycopg2
import os


IMAGE_COLUMN_CANDIDATES = ["photo", "image", "image_url", "picture", "thumbnail", "img", "img_url"]


def get_db_connection():
    db_url = os.getenv("DATABASE_URL")
    if "localhost" in db_url:
        db_url = db_url.replace("localhost", "127.0.0.1")
    return psycopg2.connect(db_url)


def get_existing_uids_global():
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute('SELECT "uid", "id" FROM "HotelCleaned" WHERE "uid" IS NOT NULL;')
    result = {str(row[0]).strip(): row[1] for row in cur.fetchall() if row[0] is not None}
    cur.close()
    conn.close()
    return result  # { uid_string → hotel_id }


def get_existing_names_global():
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute('SELECT "id", "name", "address" FROM "HotelCleaned";')
    rows = cur.fetchall()
    cur.close()
    conn.close()

    name_map = {}
    for id_, name, address in rows:
        if name:
            name_map[str(name).strip().lower()] = id_
        if name and address:
            key = f"{str(name).strip()}|{str(address).strip()}".lower()
            name_map[key] = id_
    return name_map


def ensure_hotel_supplier_link(hotel_id: int, suplier_id: int):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        '''
        INSERT INTO "HotelSupplier" ("hotelId", "suplierId")
        VALUES (%s, %s)
        ON CONFLICT ("hotelId", "suplierId") DO NOTHING
        ''',
        (hotel_id, suplier_id),
    )
    conn.commit()
    cur.close()
    conn.close()


def normalize_photo(df: pd.DataFrame) -> pd.DataFrame:
    for candidate in IMAGE_COLUMN_CANDIDATES:
        match = next((c for c in df.columns if c.lower() == candidate), None)
        if match:
            if match != "photo":
                df = df.rename(columns={match: "photo"})
            break
    else:
        df["photo"] = None

    df["photo"] = df["photo"].apply(
        lambda x: x.strip() if isinstance(x, str) and x.strip() != "" else None
    )
    return df


def _clean_uid(val) -> str:
    """
    Normalize a uid value. Returns empty string if the value is missing,
    NaN, None, or any pandas/string representation of null.
    """
    if val is None:
        return ""
    s = str(val).strip()
    if s.lower() in ("nan", "none", "null", ""):
        return ""
    return s


def insert_hotels(rows: list, suplier_id: int):
    """Insert brand-new hotels into HotelCleaned and link them via HotelSupplier."""
    from psycopg2.extras import execute_values

    conn = get_db_connection()
    cur = conn.cursor()

    df = pd.DataFrame(rows)
    df["suplierId"] = suplier_id

    if "cityId" not in df.columns:
        df["cityId"] = "PENDING_CITY"
    if "stars" not in df.columns:
        df["stars"] = 0
    if "address" not in df.columns:
        df["address"] = "No Address"
    if "uid" not in df.columns:
        df["uid"] = df.index.astype(str)

    df = normalize_photo(df)

    df["stars"] = pd.to_numeric(df["stars"], errors="coerce").fillna(0).astype(int).clip(0, 5)
    df["cityId"] = df["cityId"].astype(str)

    # ── FIX: sanitize uid — replace NaN/None/empty with None (SQL NULL) ──
    df["uid"] = df["uid"].apply(lambda x: _clean_uid(x) or None)

    cols = ["name", "stars", "address", "uid", "suplierId", "cityId", "photo"]
    data = [tuple(x) for x in df[cols].to_numpy()]

    inserted_ids = []
    for row_data in data:
        cur.execute(
            '''
            INSERT INTO "HotelCleaned"
                ("name", "stars", "address", "uid", "suplierId", "cityId", "photo")
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            RETURNING id
            ''',
            row_data,
        )
        new_id = cur.fetchone()[0]
        inserted_ids.append(new_id)

    conn.commit()

    for hotel_id in inserted_ids:
        cur.execute(
            '''
            INSERT INTO "HotelSupplier" ("hotelId", "suplierId")
            VALUES (%s, %s)
            ON CONFLICT ("hotelId", "suplierId") DO NOTHING
            ''',
            (hotel_id, suplier_id),
        )
    conn.commit()
    cur.close()
    conn.close()
    return len(data)


def link_existing_hotel(hotel_id: int, suplier_id: int):
    ensure_hotel_supplier_link(hotel_id, suplier_id)


def insert_pending(rows: list, suplier_id: int):
    """Insert duplicate rows into HotelPending."""
    from psycopg2.extras import execute_values

    conn = get_db_connection()
    cur = conn.cursor()

    df = pd.DataFrame(rows)
    df["suplierId"] = suplier_id

    if "stars" not in df.columns:
        df["stars"] = 0
    if "address" not in df.columns:
        df["address"] = "No Address"
    if "uid" not in df.columns:
        df["uid"] = df.index.astype(str)

    df["stars"] = pd.to_numeric(df["stars"], errors="coerce").fillna(0).astype(int).clip(0, 5)

    # ── FIX: same uid sanitization for pending rows ──
    df["uid"] = df["uid"].apply(lambda x: _clean_uid(x) or None)

    cols = ["name", "stars", "address", "uid", "suplierId"]
    data = [tuple(x) for x in df[cols].to_numpy()]

    execute_values(
        cur,
        '''
        INSERT INTO "HotelPending"
            ("name", "stars", "address", "uid", "suplierId")
        VALUES %s
        ''',
        data,
        page_size=1000,
    )
    conn.commit()
    cur.close()
    conn.close()
    return len(data)


def process_file(input_file: str, suplier_id: int):
    raw_csv = "raw.csv"

    # Step 1: convert to raw.csv
    convert_to_csv(input_file, raw_csv)

    # Step 2: fetch global UID and name maps
    existing_uid_map  = get_existing_uids_global()   # { uid → hotel_id }
    existing_name_map = get_existing_names_global()   # { "name|address" / "name" → hotel_id }

    print(f"[INFO] Global existing hotels (uid): {len(existing_uid_map)}")
    print(f"[INFO] Global existing hotels (name): {len(existing_name_map)}")

    inserted_count  = 0
    duplicate_count = 0
    linked_count    = 0

    for chunk in extract(raw_csv):
        df_clean = transform_chunk(chunk)

        if "uid" not in df_clean.columns:
            df_clean["uid"] = ""

        # ── FIX: sanitize uid column immediately after loading the chunk ──
        df_clean["uid"] = df_clean["uid"].apply(_clean_uid)

        new_rows     = []
        link_rows    = []
        pending_rows = []

        for _, row in df_clean.iterrows():
            uid = _clean_uid(row.get("uid", ""))

            # 1. Check uid map first (only if uid is non-empty)
            if uid and uid in existing_uid_map:
                link_rows.append(existing_uid_map[uid])
                pending_rows.append(row.to_dict())
                continue

            # 2. Check name map
            name    = str(row.get("name", "") or "").strip()
            address = str(row.get("address", "") or "").strip()
            name_key = f"{name}|{address}".lower() if address else name.lower()

            if name_key and name_key in existing_name_map:
                existing_hotel_id = existing_name_map[name_key]
                # Only link if it's a real DB id (not our -1 within-run placeholder)
                if existing_hotel_id != -1:
                    link_rows.append(existing_hotel_id)
                    pending_rows.append(row.to_dict())
                    continue

            # 3. Truly new hotel
            new_rows.append(row.to_dict())

            # Mark as seen so later chunks in the same run don't re-insert
            if uid:
                existing_uid_map[uid] = -1   # placeholder until real id known
            if name_key:
                existing_name_map[name_key] = -1

        # Insert new hotels
        if new_rows:
            inserted = insert_hotels(new_rows, suplier_id)
            inserted_count += inserted
            print(f"[INFO] Inserted {inserted} new hotels")

        # Link existing hotels to this supplier
        for hotel_id in link_rows:
            link_existing_hotel(hotel_id, suplier_id)
        if link_rows:
            linked_count += len(link_rows)
            print(f"[INFO] Linked {len(link_rows)} existing hotels to supplier {suplier_id}")

        # Save pending/duplicates
        if pending_rows:
            dupes = insert_pending(pending_rows, suplier_id)
            duplicate_count += dupes
            print(f"[INFO] Flagged {dupes} as pending/duplicate")

    print(f"[DONE] inserted={inserted_count}, linked={linked_count}, duplicates={duplicate_count}")
    return {
        "status":          "success",
        "inserted_count":  inserted_count,
        "linked_count":    linked_count,
        "duplicate_count": duplicate_count,
    }