import json
import re
import pandas as pd
import psycopg2
import os


# ─────────────────────────────────────────────────────────────────────────────
# DB connection
# ─────────────────────────────────────────────────────────────────────────────

def get_conn():
    db_url = os.getenv("DATABASE_URL")
    if "localhost" in db_url:
        db_url = db_url.replace("localhost", "127.0.0.1")
    return psycopg2.connect(db_url)


# ─────────────────────────────────────────────────────────────────────────────
# DB helpers
# ─────────────────────────────────────────────────────────────────────────────

def get_hotels_map(suplier_id):
    """
    Returns two dicts for matching incoming room rows to HotelCleaned ids.
    GLOBAL lookup — not filtered by supplier.
    """
    conn = get_conn()
    cur = conn.cursor()
    cur.execute('SELECT id, uid, name, address FROM "HotelCleaned"')
    rows = cur.fetchall()
    cur.close()
    conn.close()

    uid_map  = {}
    name_map = {}

    for id_, uid, name, address in rows:
        if uid and _clean_uid(uid):
            uid_map[_clean_uid(uid)] = id_
        if name:
            name_map[str(name).strip().lower()] = id_
        if name and address:
            key = f"{name.strip()}|{address.strip()}".lower()
            name_map[key] = id_

    return uid_map, name_map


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


def _norm_price(val):
    try:
        return str(round(float(val), 2))
    except (TypeError, ValueError):
        return str(val)


def get_existing_rooms(suplier_id):
    """
    Returns a set of (type, price, hotelId, suplierId) tuples already in RoomCleaned.
    Dedup is scoped to (hotel, supplier).
    """
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        'SELECT type, price, "hotelId", "suplierId" FROM "RoomCleaned" WHERE "suplierId" = %s',
        (suplier_id,),
    )
    rows = cur.fetchall()
    cur.close()
    conn.close()
    return {(str(r[0]).strip().lower(), _norm_price(r[1]), r[2], r[3]) for r in rows}


def ensure_hotel_supplier_link(hotel_id: int, suplier_id: int):
    conn = get_conn()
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


def insert_rooms(clean_rooms: list):
    if not clean_rooms:
        return 0

    conn = get_conn()
    cur = conn.cursor()

    for r in clean_rooms:
        cur.execute(
            """
            INSERT INTO "RoomCleaned"
                (uid, name, type, capacity, price, currency,
                 "bedTypes", equipments, "hotelId", "suplierId")
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                r.get("uid"),
                r.get("name"),
                r.get("type"),
                r.get("capacity"),
                r.get("price"),
                r.get("currency", "TND"),
                r.get("bedTypes", []),
                r.get("equipments", []),
                r["hotelId"],
                r["suplierId"],
            ),
        )

    conn.commit()
    cur.close()
    conn.close()
    return len(clean_rooms)


# ─────────────────────────────────────────────────────────────────────────────
# CSV parsing helpers
# ─────────────────────────────────────────────────────────────────────────────

def _parse_line(line):
    fields, current, depth = [], [], 0
    for ch in line:
        if ch == '[':
            depth += 1
            current.append(ch)
        elif ch == ']':
            depth -= 1
            current.append(ch)
        elif ch == ',' and depth == 0:
            fields.append(''.join(current).strip())
            current = []
        else:
            current.append(ch)
    last = ''.join(current).strip()
    if last:
        fields.append(last)
    return fields


def _parse_array_field(val):
    if val is None:
        return []
    s = str(val).strip()
    if not s or s.lower() in ('nan', 'none', '[]'):
        return []
    if s.startswith('['):
        try:
            return json.loads(s)
        except json.JSONDecodeError:
            inner = s[1:-1]
            return [i.strip().strip('"').strip("'") for i in inner.split(',') if i.strip()]
    return [s]


def _read_csv_safe(filepath):
    with open(filepath, encoding='utf-8-sig') as f:
        raw_lines = [l.rstrip('\n').rstrip('\r') for l in f if l.strip()]

    if not raw_lines:
        raise ValueError("The CSV file is empty.")

    header_line = raw_lines[0]
    if '\t' in header_line and len(header_line.split('\t')) > len(header_line.split(',')):
        delimiter = '\t'
        header = [c.strip().lower() for c in header_line.split('\t')]
        rows   = [r.split('\t') for r in raw_lines[1:]]
    else:
        delimiter = ','
        header = [c.strip().lower() for c in _parse_line(header_line)]
        rows   = [_parse_line(r) for r in raw_lines[1:]]

    if not rows:
        raise ValueError("The CSV file has no data rows.")

    max_cols = max(len(header), max(len(r) for r in rows))
    while len(header) < max_cols:
        header.append(f"_extra_{len(header)}")

    normalised = []
    for row in rows:
        padded = row + [''] * (max_cols - len(row))
        normalised.append(padded[:max_cols])

    df = pd.DataFrame(normalised, columns=header)
    df.replace('', float('nan'), inplace=True)

    print(f"[INFO] CSV parsed: {len(df)} rows × {len(df.columns)} cols  (delimiter='{delimiter}')")
    return df


# ─────────────────────────────────────────────────────────────────────────────
# Hotel matching — global, not per-supplier
# ─────────────────────────────────────────────────────────────────────────────

def _resolve_hotel_id(row, uid_map, name_map):
    # ── FIX: sanitize uid before lookup ──
    raw_uid = row.get("hotel_uid")
    uid = _clean_uid(raw_uid)

    if uid:
        hotel_id = uid_map.get(uid)
        if hotel_id:
            return hotel_id
        print(f"[WARN] UID '{uid}' not found in uid_map")

    h_name    = str(row.get("hotel_name", "") or "").strip()
    h_address = str(row.get("hotel_address", "") or "").strip()

    if h_name and h_address:
        hotel_id = name_map.get(f"{h_name}|{h_address}".lower())
        if hotel_id:
            return hotel_id
        print(f"[WARN] name+address '{h_name}|{h_address}' not found in name_map")

    if h_name:
        hotel_id = name_map.get(h_name.lower())
        if hotel_id:
            return hotel_id
        print(f"[WARN] name-only '{h_name}' not found in name_map")

    return None


# ─────────────────────────────────────────────────────────────────────────────
# Main pipeline
# ─────────────────────────────────────────────────────────────────────────────

def process_rooms_file(filepath: str, suplier_id: int):
    df = _read_csv_safe(filepath)

    uid_map, name_map = get_hotels_map(suplier_id)
    existing_rooms    = get_existing_rooms(suplier_id)

    print(f"[INFO] Hotels in uid_map : {len(uid_map)}")
    print(f"[INFO] Hotels in name_map: {len(name_map)}")
    print(f"[INFO] Existing rooms    : {len(existing_rooms)}")
    print(f"[INFO] CSV columns       : {df.columns.tolist()}")

    to_insert  = []
    duplicates = []
    unmatched  = []
    linked_pairs = set()

    for _, row in df.iterrows():

        # ── 1. Resolve hotel (global) ─────────────────────────────────────
        hotel_id = _resolve_hotel_id(row, uid_map, name_map)
        if not hotel_id:
            print(f"[ERROR] Unmatched row: {row.to_dict()}")
            unmatched.append(row.to_dict())
            continue

        # ── 2. Validate required fields ───────────────────────────────────
        room_type  = row.get("type")
        room_price = row.get("price")

        def is_missing(v):
            return v is None or (isinstance(v, float) and pd.isna(v)) or str(v).strip() in ("", "nan", "none")

        if is_missing(room_type) or is_missing(room_price):
            print(f"[WARN] Missing type or price — type={room_type}, price={room_price}")
            unmatched.append(row.to_dict())
            continue

        # ── 3. Dedup — scoped to (type, price, hotel, supplier) ───────────
        dedup_key = (str(room_type).strip().lower(), _norm_price(room_price), hotel_id, suplier_id)
        if dedup_key in existing_rooms:
            duplicates.append(row.to_dict())
            continue
        existing_rooms.add(dedup_key)

        # ── 4. Ensure HotelSupplier join row exists ───────────────────────
        link_key = (hotel_id, suplier_id)
        if link_key not in linked_pairs:
            ensure_hotel_supplier_link(hotel_id, suplier_id)
            linked_pairs.add(link_key)

        # ── 5. Build room record ──────────────────────────────────────────
        bed_types  = _parse_array_field(row.get("bedtypes")   or row.get("bed_types"))
        equipments = _parse_array_field(row.get("equipments") or row.get("equipment"))

        # ── FIX: sanitize room uid too ──
        uid_val  = _clean_uid(row.get("uid")) or None
        capacity = row.get("capacity")

        to_insert.append({
            "uid":        uid_val,
            "name":       str(row.get("name") or room_type).strip(),
            "type":       str(room_type).strip(),
            "capacity":   int(float(str(capacity))) if capacity is not None and pd.notna(capacity) else None,
            "price":      float(room_price),
            "currency":   str(row.get("currency") or "TND").strip(),
            "bedTypes":   bed_types,
            "equipments": equipments,
            "hotelId":    hotel_id,
            "suplierId":  suplier_id,
        })

    inserted_count = insert_rooms(to_insert)

    print(f"[DONE] inserted={inserted_count}, duplicates={len(duplicates)}, unmatched={len(unmatched)}")

    return {
        "status":          "success",
        "inserted_count":  inserted_count,
        "duplicate_count": len(duplicates),
        "unmatched_count": len(unmatched),
    }