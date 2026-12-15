# HealthPredict – Explainable AI Healthcare Risk Prediction System

## About the Project

HealthPredict is an Explainable Artificial Intelligence (XAI)-based healthcare risk prediction system developed using Machine Learning. It aims to support early healthcare risk assessment through patient data analysis and interpretable predictions.

The system provides separate dashboards for doctors and patients, allowing doctors to perform assessments and patients to view their health reports and recommendations.

## Project Modules

### 1. Frontend
Developed using React and Vite.

Features:
- Doctor and Patient Login and Registration
- Doctor Dashboard
- Patient Dashboard
- Patient Health Assessment Form
- Risk Prediction Results
- Assessment History
- Explainable AI Visualizations
- Reports and Settings

### 2. Backend
Developed using Python and Flask.

Features:
- REST API for healthcare risk prediction
- Patient data processing
- Machine Learning model integration
- Risk classification
- Model evaluation
- Explainable AI support

### 3. Machine Learning

The system uses Machine Learning algorithms to analyze healthcare data and generate risk predictions.

Algorithms include:
- Random Forest
- Support Vector Machine (SVM)
- Gradient Boosting

### 4. Explainable AI

Explainable AI techniques help interpret model predictions and identify important factors influencing the results.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Python, Flask |
| Machine Learning | Scikit-learn |
| Explainable AI | SHAP |
| Styling | CSS |
| Development Tools | VS Code, Git, GitHub |

## Project Structure

```text
HealthPredict-Explainable-AI/
│
├── frontend/
│   └── Healthcare-Risk-Prediction/
│       ├── src/
│       ├── public/
│       ├── package.json
│       └── vite.config.js
│
├── backend/
│   └── Healthcare_AI_Project/
│       ├── app.py
│       ├── train_model.py
│       ├── dataset/
│       ├── models/
│       ├── requirements.txt
│       └── evaluation_metrics.json
│
└── .gitignore
```

## Installation and Execution

### Backend Setup

```bash
cd backend/Healthcare_AI_Project
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the backend:

```bash
python app.py
```

Backend URL:

`http://127.0.0.1:5000`

### Frontend Setup

Open another terminal:

```bash
cd frontend/Healthcare-Risk-Prediction
npm install
npm run dev
```

Frontend URL:

`http://localhost:5173`

## Project Objective

The main objective is to develop an AI-powered healthcare risk prediction system that combines Machine Learning and Explainable AI to provide understandable risk assessments and support healthcare
