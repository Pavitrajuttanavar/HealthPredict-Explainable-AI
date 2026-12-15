# Healthcare Risk Prediction — Frontend

React + Vite frontend for the academic diabetes-risk prediction prototype.

## Run
1. Install Node.js (LTS).
2. From this folder run `npm install`.
3. Copy `.env.example` to `.env` (or use the default API URL).
4. Run `npm run dev`.

The UI calls `POST /predict` on the Flask API. The API must be running and its model must be trained before submitting an assessment.

## Important scope note
The included training dataset is the Pima Indians Diabetes dataset. It supports a diabetes-focused student prototype, not a multimodal or multi-disease clinical system. The risk bands are demonstration thresholds only and are not clinically validated.
