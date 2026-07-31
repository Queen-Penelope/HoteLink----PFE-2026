import pandas as pd

def extract(csv_path, chunk_size=10000):
    for chunk in pd.read_csv(csv_path, chunksize=chunk_size):
        yield chunk