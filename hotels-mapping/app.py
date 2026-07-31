# app.py
import os
import asyncio 
import traceback
from io import BytesIO
from datetime import datetime

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from dotenv import load_dotenv

from services.pipeline import process_file
from services.report_generator import generate_agency_report
from services.report_admin import generate_admin_report   # ← was missing
from services.rooms_pipeline import process_rooms_file
from services.mcp_weather import smart_search

load_dotenv()

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = "uploads"


# ── /process ──────────────────────────────────────────────────────────
@app.route('/process', methods=['POST'])
def process():
    file = request.files.get('file')
    suplier_id = request.form.get('suplierId')

    if not file or not suplier_id:
        return jsonify({"error": "Missing file or suplierId"}), 400

    try:
        os.makedirs(UPLOAD_FOLDER, exist_ok=True)
        safe_name = file.filename if file.filename else f"upload_{suplier_id}.tmp"
        filepath = os.path.join(UPLOAD_FOLDER, safe_name)
        file.save(filepath)
        result = process_file(filepath, int(suplier_id))
        return jsonify(result)
    except ValueError as ve:
        return jsonify({"error": str(ve)}), 400
    except Exception as e:
        print(f"💥 Error: {traceback.format_exc()}")
        return jsonify({"error": str(e)}), 500


# ── /generate-report  (agency) ────────────────────────────────────────
@app.route('/generate-report', methods=['POST'])
def generate_report():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data provided"}), 400

        pdf_bytes = generate_agency_report(data)
        agency_name = data.get('agencyName', 'agence').replace(' ', '_')

        return send_file(
            BytesIO(pdf_bytes),
            mimetype='application/pdf',
            as_attachment=True,
            download_name=f"rapport_agence_{agency_name}.pdf",
        )
    except Exception as e:
        print(f"💥 Report error: {traceback.format_exc()}")
        return jsonify({"error": str(e)}), 500


# ── /generate-report-admin ────────────────────────────────────────────
@app.route('/generate-report-admin', methods=['POST'])
def generate_report_admin():
    try:
        data = request.get_json(force=True)
        if not data:
            return jsonify({"error": "No data provided"}), 400

        pdf_bytes = generate_admin_report(data)
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')

        return send_file(
            BytesIO(pdf_bytes),
            mimetype='application/pdf',
            as_attachment=True,
            download_name=f"rapport_admin_plateforme_{timestamp}.pdf",
        )
    except Exception as e:
        print(f"💥 Admin Report error: {traceback.format_exc()}")
        return jsonify({"error": str(e)}), 500


# ── /process-rooms ───────────────────────────────────────────────────
@app.route('/process-rooms', methods=['POST'])
def process_rooms():
    file = request.files.get('file')
    suplier_id = request.form.get('suplierId')

    if not file or not suplier_id:
        return jsonify({"error": "Missing file or suplierId"}), 400

    try:
        os.makedirs(UPLOAD_FOLDER, exist_ok=True)

        safe_name = file.filename if file.filename else f"rooms_{suplier_id}.tmp"
        filepath = os.path.join(UPLOAD_FOLDER, safe_name)
        file.save(filepath)

        result = process_rooms_file(filepath, int(suplier_id))
        return jsonify(result)

    except ValueError as ve:
        print(f"⚠️  Rooms validation error: {ve}")
        return jsonify({"error": str(ve)}), 400

    except Exception as e:
        print(f"💥 Rooms error: {traceback.format_exc()}")
        return jsonify({"error": str(e)}), 500


# ── /smart-search ─────────────────────────────────────────────────────
@app.route('/smart-search', methods=['POST'])
def smart_search_route():
    try:
        data = request.get_json(force=True)
        if not data:
            return jsonify({"error": "No data provided"}), 400

        query     = data.get("query")
        check_in  = data.get("checkIn")
        check_out = data.get("checkOut")
        hotels    = data.get("hotels", [])

        if not query or not check_in or not check_out:
            return jsonify({"error": "query, checkIn and checkOut are required"}), 400
        if not hotels:
            return jsonify({"results": []})

        # smart_search is async — run it in the event loop
        result = asyncio.run(smart_search(query, check_in, check_out, hotels))
        return jsonify(result)

    except Exception as e:
        print(f"💥 Smart search error: {traceback.format_exc()}")
        return jsonify({"error": str(e)}), 500


# ── entrypoint ────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("=" * 70)
    print("🚀 FLASK SERVER STARTED SUCCESSFULLY")
    print("   → POST /process")
    print("   → POST /generate-report")
    print("   → POST /generate-report-admin")
    #print("   → POST /process-rooms")
    print("   → POST /smart-search")
    print("=" * 70)
    app.run(host='0.0.0.0', port=5000, debug=True)