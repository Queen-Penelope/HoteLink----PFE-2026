import os
import pandas as pd
from sqlalchemy import create_engine, inspect
from rapidfuzz import fuzz

def clean_text(text):
    if pd.isna(text):
        return ""
    return str(text).lower().strip()

def get_existing_hotels():
    database_url = os.getenv("DATABASE_URL")
    engine = create_engine(database_url)

    inspector = inspect(engine)

    if "hotels_cleaned" not in inspector.get_table_names():
        return pd.DataFrame()

    df = pd.read_sql("SELECT * FROM hotels_cleaned", engine)

    df['name'] = df['name'].apply(clean_text)
    df['address'] = df['address'].apply(clean_text)
    df['cityId'] = df['cityId'].astype(str)

    return df

def compute_similarity(new_row, db_row):
    name_score = fuzz.token_sort_ratio(new_row['name'], db_row['name'])
    address_score = fuzz.token_sort_ratio(new_row['address'], db_row['address'])
    return 0.6 * name_score + 0.4 * address_score

def match_and_detect(df_new):
    df_db = get_existing_hotels()

    df_new['name'] = df_new['name'].apply(clean_text)
    df_new['address'] = df_new['address'].apply(clean_text)
    df_new['cityId'] = df_new['cityId'].astype(str)

    duplicates = []
    clean_rows = []

    if df_db.empty:
        return {
            "duplicates": [],
            "clean": df_new.to_dict(orient="records")
        }

    for _, new_row in df_new.iterrows():
        best_score = 0
        best_match = None

        candidates = df_db[df_db['cityId'] == new_row['cityId']].head(50)

        for _, db_row in candidates.iterrows():
            score = compute_similarity(new_row, db_row)

            if score > best_score:
                best_score = score
                best_match = db_row

        if best_score > 75:
            duplicates.append({
                "new": new_row.to_dict(),
                "existing": best_match.to_dict() if best_match is not None else None,
                "score": round(best_score, 2)
            })
        else:
            clean_rows.append(new_row.to_dict())

    return {
        "duplicates": duplicates,
        "clean": clean_rows
    }