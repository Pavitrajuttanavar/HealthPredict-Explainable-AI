"""Train HealthAI's educational diabetes classifier on the NIDDK Pima cohort.

Scope: 768 women aged 21+ of Pima Indian heritage. Outcome is diabetes status
in this cohort, not a universal future-risk label. The app's current-pregnancy
Yes/No field is not equivalent to lifetime pregnancy count and is not a model
feature. This model is not validated for male patients or clinical use.
"""
from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, precision_score, recall_score,
    f1_score, roc_auc_score, brier_score_loss, confusion_matrix,
    classification_report)
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "dataset" / "diabetes.csv"
MODEL_DIR = BASE_DIR / "models"
FEATURES = ["Glucose", "BloodPressure", "SkinThickness", "Insulin",
            "BMI", "DiabetesPedigreeFunction", "Age"]
TARGET = "Outcome"
ZERO_IS_MISSING = ["Glucose", "BloodPressure", "SkinThickness", "Insulin", "BMI"]


def load_dataset():
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"Dataset not found: {DATA_PATH}")
    data = pd.read_csv(DATA_PATH)
    missing = set(FEATURES + [TARGET]) - set(data.columns)
    if missing:
        raise ValueError(f"Dataset is missing columns: {sorted(missing)}")
    data = data[FEATURES + [TARGET]].copy()
    for column in FEATURES:
        data[column] = pd.to_numeric(data[column], errors="coerce")
    for column in ZERO_IS_MISSING:
        data.loc[data[column] == 0, column] = np.nan
    data[TARGET] = pd.to_numeric(data[TARGET], errors="coerce")
    data = data.dropna(subset=[TARGET])
    data[TARGET] = data[TARGET].astype(int)
    data = data[data[TARGET].isin([0, 1])]
    if len(data) != 768:
        raise ValueError(f"Expected the documented 768-row Pima cohort; found {len(data)} rows.")
    if data["Age"].min() < 21 or data[TARGET].nunique() != 2:
        raise ValueError("Dataset does not match the documented age range or binary classes.")
    return data[FEATURES], data[TARGET]


def make_base_model():
    return Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
        ("classifier", LogisticRegression(C=0.5, max_iter=3000,
                                           solver="liblinear", random_state=42)),
    ])


def main():
    X, y = load_dataset()
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y)

    evaluated_model = CalibratedClassifierCV(
        estimator=make_base_model(), method="sigmoid", cv=5)
    evaluated_model.fit(X_train, y_train)
    test_probabilities = evaluated_model.predict_proba(X_test)[:, 1]
    test_predictions = (test_probabilities >= 0.5).astype(int)

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_auc = cross_val_score(make_base_model(), X, y, cv=cv,
                             scoring="roc_auc", n_jobs=-1)

    holdout_metrics = {
        "accuracy": round(float(accuracy_score(y_test, test_predictions)), 4),
        "precision": round(float(precision_score(y_test, test_predictions, zero_division=0)), 4),
        "recall": round(float(recall_score(y_test, test_predictions, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_test, test_predictions, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, test_probabilities)), 4),
        "brier_score": round(float(brier_score_loss(y_test, test_probabilities)), 4),
        "confusion_matrix_labels_0_1": confusion_matrix(y_test, test_predictions, labels=[0, 1]).tolist(),
        "classification_report": classification_report(y_test, test_predictions,
            output_dict=True, zero_division=0),
        "test_rows": int(len(y_test)),
    }

    final_model = CalibratedClassifierCV(
        estimator=make_base_model(), method="sigmoid", cv=5)
    final_model.fit(X, y)
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(final_model, MODEL_DIR / "diabetes_model.pkl")

    background = X_train.copy()
    background = background.fillna(background.median(numeric_only=True))
    background.sample(n=min(40, len(background)), random_state=42).to_csv(
        MODEL_DIR / "shap_background.csv", index=False)

    output = {
        "selected_model": "Calibrated Logistic Regression",
        "calibration": "Sigmoid calibration (5-fold internal CV)",
        "dataset_name": "Pima Indians Diabetes Database (NIDDK source cohort)",
        "dataset_rows": int(len(X)),
        "class_counts": {"non_diabetic_0": int((y == 0).sum()),
                          "diabetic_1": int((y == 1).sum())},
        "features": FEATURES,
        "excluded_features": {
            "Pregnancies": "The source has lifetime pregnancy count; the app asks current pregnant yes/no. They are not equivalent, so it is not used.",
            "Gender": "All records in this source cohort are female.",
        },
        "cross_validation": {
            "method": "5-fold stratified cross-validation on the uncalibrated pipeline",
            "roc_auc_mean": round(float(cv_auc.mean()), 4),
            "roc_auc_std": round(float(cv_auc.std()), 4),
            "fold_scores": [round(float(v), 4) for v in cv_auc],
        },
        "holdout_test_metrics": holdout_metrics,
        "risk_bands": {
            "low": "model probability < 0.34",
            "moderate": "0.34 <= model probability < 0.67",
            "high": "model probability >= 0.67",
            "note": "Illustrative display bands only; not clinically validated or diagnostic.",
        },
        "dataset_limitations": [
            "768 women aged 21+ of Pima Indian heritage.",
            "The source outcome represents diabetes status in this cohort, not universal future risk.",
            "Not validated for male patients, people under 21, pregnant patients, or other populations.",
            "Current pregnancy yes/no is recorded for context only and is not a model feature.",
            "Zero-coded missing clinical measurements are median-imputed.",
            "Internal holdout and cross-validation are not external clinical validation.",
            "Educational prototype only; not for diagnosis, treatment, or medical decisions.",
        ],
    }
    (MODEL_DIR / "evaluation_metrics.json").write_text(json.dumps(output, indent=2), encoding="utf-8")
    print("Training completed.")
    print("Class counts:", output["class_counts"])
    print("5-fold CV ROC-AUC:", output["cross_validation"]["roc_auc_mean"])
    print("Holdout metrics:", json.dumps(holdout_metrics, indent=2))


if __name__ == "__main__":
    main()
