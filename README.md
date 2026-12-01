<<<<<<< HEAD
# ClaimShield — Healthcare Insurance Claim Fraud Detection System

ClaimShield is an end-to-end machine learning and full-stack web application for triaging healthcare insurance claims for potential fraud risk. It combines a scikit-learn and XGBoost ensemble pipeline (`models/model_pipeline.joblib`), a FastAPI backend (`backend/app.py`), MongoDB Atlas persistence (`claimshield`), and a React + TypeScript operational dashboard (`frontend/`).

> **Important Governance & Synthetic Data Notice:**
> - The machine learning pipeline is trained on `dataset/synthetic_health_claims.csv` (a synthetic Kaggle healthcare claims dataset). Model metrics demonstrate performance on this synthetic dataset and do **not** represent validated performance on real-world payer claims.
> - A model prediction is a **probabilistic risk signal**, not proof of fraud. ClaimShield never automatically rejects a claim based solely on ML output; all flagged cases require human Special Investigations Unit (SIU) review.

---

## 1. Problem Statement & Objectives

Healthcare claim fraud (phantom billing, upcoding, unnecessary procedures, anomalous provider-patient patterns) drains payer resources when manual auditing cannot inspect every claim at submission time.

### Objectives
- Inspect, clean, and analyze the supplied `dataset/synthetic_health_claims.csv` without data leakage.
- Engineer reproducible single-claim features inside a scikit-learn transformer (`ml_core/features.py`).
- Train, cross-validate, tune, and compare multiple classification algorithms and ensembles.
- Persist the entire preprocessing + feature-engineering + model pipeline in `models/model_pipeline.joblib`.
- Serve real-time predictions via FastAPI with Argon2 + JWT RBAC authentication and MongoDB Atlas persistence.
- Provide a full React + TypeScript interface for Claims Management, Fraud Scoring, SIU Investigations, Analytics, Model Evaluation, Reports, Notifications, and Administration.

---

## 2. Dataset Source & Schema Description

- **Primary File:** `dataset/synthetic_health_claims.csv` (20,100 rows, 30 columns)
- **Cleaned Output:** `dataset/processed/claims_cleaned.csv` (19,928 unique claims after removing 28 exact duplicate rows and 72 contradictory `Claim_ID` pairs / 144 rows with identical features and opposing labels)
- **Target Variable:** `Is_Fraudulent` (`False`: 15,017 / 75.36%, `True`: 4,911 / 24.64% after cleaning)
- **Prediction Unit:** Individual healthcare insurance claim (`Claim_ID`)
- **Excluded Identifiers (Leakage Prevention):** `Patient_ID`, `Policy_Number`, `Claim_ID`, `Hospital_ID`
- **25 Inference Input Features (`RAW_INPUT_COLUMNS`):**
  - Dates: `Claim_Date`, `Service_Date`, `Policy_Expiration_Date`
  - Numerical: `Claim_Amount`, `Patient_Age`, `Number_of_Procedures`, `Length_of_Stay_Days`, `Deductible_Amount`, `CoPay_Amount`, `Number_of_Previous_Claims_Patient`, `Number_of_Previous_Claims_Provider`, `Provider_Patient_Distance_Miles`
  - Categorical & Boolean: `Patient_Gender`, `Patient_City`, `Patient_State`, `Provider_Type`, `Provider_Specialty`, `Provider_City`, `Provider_State`, `Diagnosis_Code`, `Procedure_Code` (cast as nominal string), `Admission_Type`, `Discharge_Type`, `Service_Type`, `Claim_Submitted_Late`

---

## 3. Machine Learning Methodology

All 33 sections are implemented and executed in `notebooks/final_ml_project.ipynb`:
1. **Cleaning & Split:** Stratified split into Train (64%), Validation (16%), and untouched Test (20%) with `random_state=42`.
2. **Feature Engineering (`ml_core.features.ClaimFeatureEngineer`):**
   - Temporal lags & calendar fields (`Days_To_Submit`, `Days_Until_Policy_Expiry`, `Claim_Month`, `Claim_DayOfWeek`, `Service_Month`)
   - Billing ratios (`Claim_Amount_Log`, `Amount_Per_Procedure`, `Amount_Per_Stay_Day`, `Total_Out_Of_Pocket`, `Out_Of_Pocket_Ratio`)
   - Geographic & clinical indicators (`Out_Of_State_Flag`, `Out_Of_City_Flag`, `High_Distance_Flag`, `Is_Specialist_Office`, `Claim_Submitted_Late_Int`)
   - Domain combinations (`Provider_Risk_Combo`, `Service_Admission_Combo`)
3. **Algorithms Compared:** Dummy Baseline, Logistic Regression, Decision Tree, Random Forest, Gradient Boosting, AdaBoost, XGBoost, Tuned GB (`GridSearchCV`), Tuned XGBoost (`RandomizedSearchCV`), Tuned Random Forest (`RandomizedSearchCV`), Soft Voting Ensemble, and Stacking Ensemble.
4. **Explainability & Diagnostics:** Built-in feature importance, Permutation Importance, SHAP TreeExplainer, Model Diversity (disagreement & error correlation), Learning Curve, and Error Analysis.
5. **Persistence:** Full `Pipeline([("prep", ...), ("clf", ...)])` exported to `models/model_pipeline.joblib` and verified by reloading and asserting identical outputs.

---

## 4. Application Architecture & Technology Stack

![ClaimShield Architecture](architecture.png)

- **ML & Notebook:** Python 3.12, scikit-learn, XGBoost, SHAP, pandas, numpy, matplotlib, seaborn, joblib, Jupyter
- **Backend:** FastAPI, Pydantic v2, PyMongo (`AsyncMongoClient`), Argon2 (`argon2-cffi`), PyJWT, Uvicorn
- **Database:** MongoDB Atlas (`claimshield`)
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, TanStack Query, TanStack Table, React Hook Form, Zod, Axios, Framer Motion, Lucide React

### Directory Structure

```text
ClaimShield/
├── dataset/
│   ├── synthetic_health_claims.csv
│   ├── raw/
│   ├── processed/
│   └── reports/
├── ml_core/
│   └── features.py
├── notebooks/
│   └── final_ml_project.ipynb
├── models/
│   ├── model_pipeline.joblib
│   ├── model_metadata.json
│   ├── model_evaluation.json
│   └── model_comparison.json
├── backend/
│   ├── app.py
│   ├── routes/
│   ├── models/
│   ├── schemas/
│   ├── services/
│   ├── database/
│   ├── middleware/
│   ├── utils/
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── .env.example
├── architecture.png
├── README.md
└── requirements.txt
```

---

## 5. Windows Local Setup & Execution (No Docker)

### 1. Configure Environment Variables
1. Copy `backend/.env.example` to `backend/.env` and set your MongoDB Atlas URI and generated `JWT_SECRET`:
   ```env
   MONGODB_URL=YOUR_MONGODB_ATLAS_CONNECTION_STRING
   MONGODB_DATABASE=claimshield
   JWT_SECRET=YOUR_GENERATED_SECRET
   JWT_EXPIRE_MINUTES=720
   CORS_ORIGINS=http://localhost:5173
   MODEL_JOBLIB_PATH=../models/model_pipeline.joblib
   MODEL_METADATA_PATH=../models/model_metadata.json
   ```
2. Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://127.0.0.1:8000
   ```

### 2. Install Python Dependencies & Train/Verify Model
From the project root (`ClaimShield/`):
```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pip install -r backend\requirements.txt
```
To regenerate and execute the full 33-section notebook:
```powershell
python scripts\generate_notebook.py
jupyter nbconvert --to notebook --execute notebooks\final_ml_project.ipynb --inplace --ExecutePreprocessor.timeout=1200
```

### 3. Bootstrap First Administrator (Optional CLI)
Public signup always assigns the `CLAIMS_OFFICER` role. To provision the first `ADMIN` account safely:
```powershell
python -m backend.utils.bootstrap_admin --email admin@claimshield.local --password YourStrongPassword123 --name "ClaimShield Admin"
```

### 4. Start the FastAPI Backend
From the project root:
```powershell
.venv\Scripts\activate
uvicorn backend.app:app --reload
```
- Backend API: `http://127.0.0.1:8000`
- Swagger / OpenAPI Docs: `http://127.0.0.1:8000/docs`

### 5. Start the React Frontend
Open a second PowerShell terminal:
```powershell
cd frontend
npm install
npm run dev
```
- Frontend App: `http://localhost:5173`

---

## 6. Key API Endpoints

- `GET /health` — Live API, MongoDB Atlas ping, and `.joblib` model readiness status
- `POST /predict` — Runs live fraud risk inference via `model_pipeline.joblib`
- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET/POST /api/claims`, `GET/PUT/DELETE /api/claims/{id}`
- `GET /api/predictions`
- `GET/POST /api/investigations`, `GET/PUT /api/investigations/{id}`, `POST /api/investigations/{id}/notes`, `POST /api/investigations/{id}/decision`
- `GET /api/analytics/overview`, `/api/analytics/claims`, `/api/analytics/fraud`, `/api/analytics/providers`
- `GET /api/models/current`, `/versions`, `/metrics`, `/comparison`, `/confusion-matrix`, `/roc-curve`, `/precision-recall-curve`, `/feature-importance`, `/cross-validation`, `/error-analysis`
- `GET /api/notifications`, `PATCH /api/notifications/{id}/read`, `PATCH /api/notifications/read-all`
- `GET /api/reports`, `POST /api/reports/generate`, `GET /api/reports/{id}`
- `GET/POST /api/admin/users`, `PATCH /api/admin/users/{id}`, `GET /api/admin/audit-logs`, `GET /api/admin/system-status`, `POST /api/admin/import-synthetic-sample`

---

## 7. Observed Model Evaluation & Verified Test Results

### Model Selection & Untouched Test Metrics (`Tuned XGBoost` via RandomizedSearchCV)
Evaluated on the untouched 20% test split (`3,986` cleaned synthetic claims):
- **Accuracy:** `87.86%` (`0.8786`)
- **Precision:** `92.35%` (`0.9235`)
- **Recall:** `55.30%` (`0.5530`)
- **F1-Score:** `69.17%` (`0.6917`)
- **ROC-AUC:** `0.8826`
- **PR-AUC:** `0.8191`
- **Confusion Matrix:** `TN = 2,959`, `FP = 45`, `FN = 439`, `TP = 543`

*(Full validation comparison across 12 candidates including Baseline, Logistic Regression, Decision Tree, Random Forest, Gradient Boosting, AdaBoost, XGBoost, Tuned GB, Tuned RF, Tuned XGBoost, Soft Voting Ensemble, and Stacking Ensemble is saved in `models/model_comparison.json` and `models/model_evaluation.json`.)*

### Testing Instructions & Verified Outcomes

```powershell
# Backend & ML tests (5 passed: ML pipeline reload + FastAPI + MongoDB Atlas CRUD/RBAC/Predict)
.venv\Scripts\pytest.exe backend\tests -v

# Frontend unit & integration tests (3 passed: Sign In, Sign Up, Fraud Prediction integration)
cd frontend
npm test
npm run build
```

---

## 8. Limitations, Ethics & Responsible Use

- **Synthetic Training Data:** Patterns reflect `synthetic_health_claims.csv`; retraining on real audited payer claims is required prior to clinical/financial deployment.
- **No Automated Rejections:** Predictions serve strictly as risk triage scores for human Fraud Analysts and Auditors.
- **Fairness & Privacy:** Patient/hospital identifiers are excluded from ML features; sensitive credentials remain isolated in `backend/.env`.
=======
# ClaimShield
ClaimShield is an ML-powered healthcare insurance fraud detection platform that analyzes insurance claims, predicts potential fraud, assesses risk levels, and provides interactive dashboards, analytics, and investigation tools to support faster, data-driven decisions.
>>>>>>> 971d74f33c7d0550ead5429ffbe189da692e0225
