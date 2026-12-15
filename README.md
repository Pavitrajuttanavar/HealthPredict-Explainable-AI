# Healthcare AI Risk Prediction — corrected model update

This version preserves the existing React frontend and Flask backend while replacing the unreliable mixed-gender training file/model with a documented NIDDK Pima Indians Diabetes cohort and a newly trained, calibrated Logistic Regression pipeline.

## Important model scope

The included cohort contains 768 women aged 21 and above of Pima Indian heritage. Therefore, the application only generates predictions for female patients aged 21+. Male patients and people under 21 are not supported by this model; the form and API prevent unsupported predictions instead of silently applying the model to them.

The source dataset includes lifetime pregnancy count, while the application asks current pregnancy status (Yes/No). Those are different measurements, so pregnancy status is saved for patient context only and is not used by the model.

The model predicts the positive diabetes class in this historical dataset. It is not a universal future-onset risk score and is not a clinical diagnostic tool. Low/Moderate/High are illustrative display bands, not medically validated thresholds.

See `backend/Healthcare_AI_Project/dataset/README.md` for dataset provenance and limitations, and `backend/Healthcare_AI_Project/models/evaluation_metrics.json` for the actual holdout and cross-validation metrics.

## Run the backend (PowerShell)

```powershell
cd backend/Healthcare_AI_Project
py -m venv venv
.\venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
python train_model.py
python app.py
```

The API runs at `http://127.0.0.1:5000` by default.

## Run the frontend (second terminal)

```powershell
cd frontend/Healthcare-Risk-Prediction
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). Keep both terminals running.

## Deploying the backend on Render

Set the backend service root directory to `backend/Healthcare_AI_Project`, build command to `pip install -r requirements.txt`, and start command to `gunicorn app:app`. Set the frontend `VITE_API_URL` environment variable to the deployed backend URL, then redeploy the frontend.

## Existing application features retained

- Patient sign-in uses Patient ID and password.
- Doctor sign-in requires name, email address and password.
- Doctor dashboard navigation displays Patient Records.
- Female pregnancy field contains Yes/No choices.
- Generated Patient ID has a copy action.
- Patient/doctor dashboards, history, assessment, reports and SHAP explanation pages remain in the project.

This is an academic prototype. It must not be used for diagnosis, treatment, or clinical decisions.
