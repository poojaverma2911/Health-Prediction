from flask import Flask, jsonify, request
from flask_cors import CORS
from database import init_db
import sqlite3
import re
from datetime import datetime
import google.generativeai as genai
from dotenv import load_dotenv
import os

load_dotenv()

app = Flask(__name__)
CORS(app)

# Initialize Database
init_db()

# Gemini Configuration
genai.configure(
    api_key=os.getenv("GEMINI_API_KEY")
)
model = genai.GenerativeModel("models/gemini-2.5-flash")


def get_connection():
    conn = sqlite3.connect("patients.db")
    conn.row_factory = sqlite3.Row
    return conn


@app.route('/api/patients', methods=['GET'])
def get_patients():
    conn = get_connection()

    patients = conn.execute(
        "SELECT * FROM patients ORDER BY id DESC"
    ).fetchall()

    conn.close()

    return jsonify([dict(row) for row in patients])


@app.route('/api/patients/<int:id>', methods=['GET'])
def get_patient(id):
    conn = get_connection()

    patient = conn.execute(
        "SELECT * FROM patients WHERE id = ?",
        (id,)
    ).fetchone()

    conn.close()

    if not patient:
        return jsonify({"error": "Patient not found"}), 404

    return jsonify(dict(patient))


@app.route('/api/patients', methods=['POST'])
def create_patient():
    data = request.json

    errors = {}

    email = data.get("email", "")

    if not re.match(r"^[^@]+@[^@]+\.[^@]+$", email):
        errors["email"] = "Invalid email address"

    dob = data.get("date_of_birth")

    try:
        birth_date = datetime.strptime(
            dob,
            "%Y-%m-%d"
        ).date()

        if birth_date > datetime.today().date():
            errors["date_of_birth"] = "Future date not allowed"

    except Exception:
        errors["date_of_birth"] = "Invalid date"

    try:
        glucose = float(data.get("glucose"))
    except Exception:
        errors["glucose"] = "Must be numeric"

    try:
        haemoglobin = float(data.get("haemoglobin"))
    except Exception:
        errors["haemoglobin"] = "Must be numeric"

    try:
        cholesterol = float(data.get("cholesterol"))
    except Exception:
        errors["cholesterol"] = "Must be numeric"

    if errors:
        return jsonify({"errors": errors}), 400

    # Gemini AI Prediction
    try:
        response = model.generate_content(
            f"""
            Analyze the following patient blood test results:

            Glucose: {glucose}
            Haemoglobin: {haemoglobin}
            Cholesterol: {cholesterol}

            Predict possible health risks and provide remarks in 2-3 short sentences.
            """
        )

        final_remarks = response.text

    except Exception as e:
        final_remarks = f"AI prediction unavailable: {str(e)}"

    conn = get_connection()

    cursor = conn.cursor()

    cursor.execute(
        """
        INSERT INTO patients
        (
            full_name,
            date_of_birth,
            email,
            glucose,
            haemoglobin,
            cholesterol,
            remarks
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            data["full_name"],
            data["date_of_birth"],
            data["email"],
            glucose,
            haemoglobin,
            cholesterol,
            final_remarks
        )
    )

    conn.commit()

    patient_id = cursor.lastrowid

    conn.close()

    return jsonify({
        "id": patient_id,
        "full_name": data["full_name"],
        "date_of_birth": data["date_of_birth"],
        "email": data["email"],
        "glucose": glucose,
        "haemoglobin": haemoglobin,
        "cholesterol": cholesterol,
        "remarks": final_remarks
    }), 201


@app.route('/api/patients/<int:id>', methods=['PUT'])
def update_patient(id):
    data = request.json

    conn = get_connection()

    conn.execute(
        """
        UPDATE patients
        SET
            full_name=?,
            date_of_birth=?,
            email=?,
            glucose=?,
            haemoglobin=?,
            cholesterol=?
        WHERE id=?
        """,
        (
            data["full_name"],
            data["date_of_birth"],
            data["email"],
            data["glucose"],
            data["haemoglobin"],
            data["cholesterol"],
            id
        )
    )

    conn.commit()

    patient = conn.execute(
        "SELECT * FROM patients WHERE id=?",
        (id,)
    ).fetchone()

    conn.close()

    return jsonify(dict(patient))


@app.route('/api/patients/<int:id>', methods=['DELETE'])
def delete_patient(id):
    conn = get_connection()

    conn.execute(
        "DELETE FROM patients WHERE id=?",
        (id,)
    )

    conn.commit()
    conn.close()

    return jsonify({
        "message": "Patient deleted successfully"
    })


if __name__ == '__main__':
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )