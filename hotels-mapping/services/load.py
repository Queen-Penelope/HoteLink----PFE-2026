import os
from sqlalchemy import create_engine

engine = None

def init_db():
    global engine

    database_url = os.getenv("DATABASE_URL")

    if not database_url:
        raise Exception("❌ DATABASE_URL not found in .env")

    engine = create_engine(database_url)
    print("[DB] Connected")


def load_chunk(df, first_batch=False):
    if df.empty:
        print("[LOAD] No data to insert")
        return

    df.to_sql(
        name="hotels_cleaned",
        con=engine,
        if_exists='append',# if first_batch else 'append',
        index=False,
        method='multi'
    )

    print(f"[LOAD] Inserted {len(df)} rows")