# HealthAI Healthcare Risk Prediction Backend

Flask API for the academic diabetes classification prototype.

## Setup

```bash
python -m venv venv
# Windows PowerShell: .\\venv\\Scripts\\Activate.ps1
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python train_model.py
python app.py
```

The API starts on `http://127.0.0.1:5000` by default. Health check: `/health`; model metrics: `/metrics`; prediction: `/predict`.

For Render or another production WSGI host, use `gunicorn app:app` as the start command and set the service root directory to this backend folder.

## Model scope

The model uses the NIDDK Pima Indians Diabetes Database (768 women aged 21+ of Pima Indian heritage). Male patients and patients under 21 are not supported by this training cohort, and the API rejects those requests. Current pregnancy Yes/No is stored as context only; it is not a model feature. See `dataset/README.md` and `models/README.md` before interpreting outputs.

This is an educational prototype, not a medical device or diagnostic service.
