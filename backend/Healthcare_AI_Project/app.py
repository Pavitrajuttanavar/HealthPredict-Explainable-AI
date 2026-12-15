"""Flask API for the HealthAI gender-aware diabetes-risk prototype."""

from pathlib import Path
import json
import logging

import joblib
import numpy as np
import pandas as pd
import shap

from flask import Flask, jsonify, request
from flask_cors import CORS


# =========================================
# CONFIGURATION
# =========================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_DIR = BASE_DIR / "models"
MODEL_PATH = MODEL_DIR / "diabetes_model.pkl"
METRICS_PATH = MODEL_DIR / "evaluation_metrics.json"
BACKGROUND_PATH = MODEL_DIR / "shap_background.csv"

FEATURES = [
    "Glucose",
    "BloodPressure",
    "SkinThickness",
    "Insulin",
    "BMI",
    "DiabetesPedigreeFunction",
    "Age"
]

FRONTEND_TO_MODEL = {
    "age": "Age",
    "glucose": "Glucose",
    "bloodPressure": "BloodPressure",
    "skinThickness": "SkinThickness",
    "insulin": "Insulin",
    "bmi": "BMI",
    "diabetesPedigree": "DiabetesPedigreeFunction"
}


# =========================================
# FLASK APPLICATION
# =========================================

app = Flask(__name__)

app.config["JSON_SORT_KEYS"] = False

CORS(
    app,
    resources={
        r"/*": {
            "origins": "*",
            "methods": ["GET", "POST", "OPTIONS"],
            "allow_headers": ["Content-Type"]
        }
    }
)

app.logger.setLevel(logging.INFO)

model = None
metrics = {}
background = None


# =========================================
# LOAD MODEL ARTIFACTS
# =========================================

def load_artifacts():
    global model, metrics, background

    model = None
    metrics = {}
    background = None

    try:
        if MODEL_PATH.exists():
            model = joblib.load(MODEL_PATH)
            app.logger.info("Diabetes prediction model loaded.")

        else:
            app.logger.warning(
                "Model file not found: %s",
                MODEL_PATH
            )

        if METRICS_PATH.exists():
            metrics = json.loads(
                METRICS_PATH.read_text(encoding="utf-8")
            )

            app.logger.info("Evaluation metrics loaded.")

        else:
            app.logger.warning(
                "Evaluation metrics file not found."
            )

        if BACKGROUND_PATH.exists():
            background_data = pd.read_csv(BACKGROUND_PATH)

            missing_features = [
                feature
                for feature in FEATURES
                if feature not in background_data.columns
            ]

            if missing_features:
                app.logger.warning(
                    "SHAP background is missing features: %s",
                    missing_features
                )

            else:
                background = background_data[FEATURES].copy()
                app.logger.info("SHAP background data loaded.")

    except Exception:
        app.logger.exception(
            "Error while loading model artifacts."
        )

        model = None
        metrics = {}
        background = None


load_artifacts()


# =========================================
# HOME ROUTE
# =========================================

@app.get("/")
def home():
    return jsonify({
        "status": "running",
        "service": "HealthAI Healthcare Risk Prediction API",
        "model_loaded": model is not None,
        "metrics_loaded": bool(metrics),
        "scope": "Diabetes-only academic prototype",
        "endpoints": [
            "/",
            "/health",
            "/metrics",
            "/predict"
        ],
        "disclaimer": (
            "Educational prototype only. "
            "Not a clinical diagnosis or medical decision tool."
        )
    })


# =========================================
# HEALTH CHECK
# =========================================

@app.get("/health")
def health():
    return jsonify({
        "status": "ok",
        "model_loaded": model is not None,
        "metrics_loaded": bool(metrics),
        "shap_background_loaded": (
            background is not None and len(background) > 0
        )
    })


# =========================================
# MODEL EVALUATION METRICS
# =========================================

@app.get("/metrics")
def get_metrics():
    if not metrics:
        return jsonify({
            "error": (
                "Model evaluation metrics are unavailable. "
                "Train the model and generate evaluation_metrics.json."
            )
        }), 503

    return jsonify(metrics)


# =========================================
# SHAP EXPLANATION
# =========================================

def explain_prediction(frame):
    if model is None:
        return []

    try:
        reference = (
            background
            if background is not None and len(background) > 0
            else frame
        )

        def predict_positive(values):
            shaped = pd.DataFrame(
                values,
                columns=FEATURES
            )

            return model.predict_proba(shaped)[:, 1]

        explainer = shap.KernelExplainer(
            predict_positive,
            reference
        )

        shap_values = explainer.shap_values(
            frame,
            nsamples=100
        )

        if isinstance(shap_values, list):
            shap_values = shap_values[-1]

        shap_array = np.asarray(shap_values)

        if shap_array.ndim == 3:
            shap_array = shap_array[0, :, -1]

        elif shap_array.ndim == 2:
            shap_array = shap_array[0]

        if shap_array.ndim != 1:
            return []

        if len(shap_array) != len(FEATURES):
            return []

        explanations = []

        for feature, impact in zip(FEATURES, shap_array):

            impact_value = float(impact)

            if not np.isfinite(impact_value):
                continue

            explanations.append({
                "feature": feature,
                "impact": round(impact_value, 6)
            })

        explanations.sort(
            key=lambda item: abs(item["impact"]),
            reverse=True
        )

        return explanations

    except Exception:
        app.logger.exception(
            "SHAP explanation generation failed."
        )

        return []


# =========================================
# INPUT VALIDATION
# =========================================

def validate_prediction_payload(payload):

    gender = str(payload.get("gender", "")).strip().title()

    # The documented NIDDK Pima training cohort contains female participants only.
    if gender != "Female":
        raise ValueError(
            "The current model was trained on a female-only cohort aged 21 and above. "
            "It cannot generate a supported prediction for male patients."
        )

    values = {}

    for frontend_name, model_name in FRONTEND_TO_MODEL.items():
        raw_value = payload.get(frontend_name, payload.get(model_name))

        if raw_value is None or raw_value == "":
            values[model_name] = np.nan
            continue

        try:
            number = float(raw_value)
        except (TypeError, ValueError):
            raise ValueError(f"{frontend_name} must be a valid number.")

        if not np.isfinite(number) or number < 0:
            raise ValueError(f"{frontend_name} must be a finite non-negative number.")

        values[model_name] = number

    if not np.isfinite(values["Age"]) or not 21 <= values["Age"] <= 120:
        raise ValueError(
            "The current model supports patients aged 21 years and above only."
        )

    for field in ("Glucose", "BloodPressure", "BMI"):
        if not np.isfinite(values[field]) or values[field] <= 0:
            raise ValueError(f"{field} is required and must be greater than zero.")

    # In the source cohort, zero for these measurements is a missing-value code.
    for field in ("SkinThickness", "Insulin"):
        if values[field] == 0:
            values[field] = np.nan

    return values


# =========================================
# DIABETES RISK PREDICTION
# =========================================

@app.post("/predict")
def predict():

    if model is None:
        return jsonify({
            "error": (
                "The diabetes prediction model is not loaded. "
                "Check models/diabetes_model.pkl and run train_model.py."
            )
        }), 503

    payload = request.get_json(silent=True)

    if not isinstance(payload, dict):
        return jsonify({
            "error": (
                "Invalid request. Send patient measurements "
                "as a JSON object."
            )
        }), 400

    try:

        # VALIDATE INPUT
        values = validate_prediction_payload(payload)

        # CREATE MODEL INPUT
        frame = pd.DataFrame(
            [[values[name] for name in FEATURES]],
            columns=FEATURES
        )

        # MODEL PREDICTION
        probabilities = model.predict_proba(frame)

        if probabilities.ndim != 2 or probabilities.shape[1] < 2:
            raise ValueError(
                "The trained model does not provide binary class probabilities."
            )

        probability = float(probabilities[0, 1])

        if not np.isfinite(probability):
            raise ValueError(
                "The model returned an invalid prediction probability."
            )

        probability = min(max(probability, 0.0), 1.0)

        # RISK CATEGORY
        if probability < 0.34:
            risk = "Low"

        elif probability < 0.67:
            risk = "Moderate"

        else:
            risk = "High"

        # EXPLAINABLE AI
        explanation = explain_prediction(frame)

        # RESPONSE
        response = {
            "prediction": int(probability >= 0.5),

            "risk_level": risk,

            "risk_percentage": round(
                probability * 100,
                2
            ),

            "result": (
                f"{risk} model probability band for the positive diabetes class"
            ),

            "explanation": explanation,

            "model_name": metrics.get(
                "selected_model",
                "Trained classifier"
            ),

            "threshold_note": (
                "Low <34%, Moderate 34–66.99%, High ≥67%. "
                "These are illustrative display bands, not clinically validated thresholds. "
                "The model is trained on a historical female cohort aged 21+ only."
            ),

            "disease": "Diabetes",

            "disclaimer": (
                "Educational prototype only. The training cohort contains women aged 21+ "
                "of Pima Indian heritage. Not validated for men, people under 21, "
                "pregnant patients, or other populations. Not a diagnosis or treatment recommendation."
            )
        }

        app.logger.info(
            "Prediction completed successfully."
        )

        return jsonify(response), 200

    except (TypeError, ValueError) as exc:

        return jsonify({
            "error": str(exc)
        }), 400

    except Exception:

        app.logger.exception(
            "Unexpected prediction error."
        )

        return jsonify({
            "error": (
                "Prediction failed. "
                "Check backend logs and model artifacts."
            )
        }), 500


# =========================================
# START SERVER
# =========================================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )