import pandas as pd
import json
import xml.etree.ElementTree as ET
import os

def xml_to_dict(element):
    data = {}
    if list(element):
        for child in element:
            child_data = xml_to_dict(child)
            if child.tag in data:
                if not isinstance(data[child.tag], list):
                    data[child.tag] = [data[child.tag]]
                data[child.tag].append(child_data)
            else:
                data[child.tag] = child_data
    else:
        return element.text
    return data

def convert_to_csv(input_file, output_file="output.csv"):
    ext = os.path.splitext(input_file)[1].lower()

    if ext == ".csv":
        df = pd.read_csv(input_file)

    elif ext == ".json":
        with open(input_file, "r", encoding="utf-8") as f:
            data = json.load(f)

        if isinstance(data, list):
            df = pd.json_normalize(data)
        else:
            df = pd.json_normalize(data)

    elif ext == ".xml":
        tree = ET.parse(input_file)
        root = tree.getroot()
        data = [xml_to_dict(child) for child in root]
        df = pd.json_normalize(data)

    else:
        raise ValueError("Unsupported format")

    for col in df.columns:
        df[col] = df[col].apply(
            lambda x: ", ".join(x) if isinstance(x, list) else x
        )

    df.to_csv(output_file, index=False)
    return df