import pandas as pd
import unicodedata
import re

def clean_text(text):
    if pd.isna(text):
        return ""
    text = text.lower().strip()
    text = unicodedata.normalize('NFKD', text)
    text = re.sub(r'[^a-z0-9\s]', '', text)
    text = re.sub(r'\s+', ' ', text)
    return text

def transform_chunk(df):
    df['cityId'] = df['cityId'].astype(str)

    df['name_clean'] = df['name'].apply(clean_text)
    df['address_clean'] = df['address'].apply(clean_text)

    df = df.drop_duplicates(
        subset=['name_clean', 'address_clean', 'rank', 'stars']
    )

    df = df.drop(columns=['name_clean', 'address_clean'])

    return df