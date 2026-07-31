from flask import Blueprint, request, jsonify
import os
from services.pipeline import process_file

process_bp = Blueprint("process", __name__)

UPLOAD_FOLDER = "uploads"

@process_bp.route("/process", methods=["POST"])
def process():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]

    os.makedirs(UPLOAD_FOLDER, exist_ok=True)

    filepath = os.path.join(UPLOAD_FOLDER, file.filename)
    file.save(filepath)

    result = process_file(filepath)

    return jsonify(result)
