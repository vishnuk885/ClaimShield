<p align="center">
  <img src="docs/assets/claimshield-banner.gif"
       width="100%"
       alt="ClaimShield animated banner">
</p>
<div align="center">

# 🛡️ ClaimShield

### Healthcare Insurance Claim Fraud Detection System

**Intelligent Claim Analysis · Machine Learning · Risk Assessment · Investigation Management**

An end-to-end machine learning-powered healthcare insurance claim fraud detection platform designed to identify suspicious claims, assess potential fraud risks, and support data-driven investigation workflows.

<br/>

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-Frontend-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-Enabled-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Machine Learning](https://img.shields.io/badge/Machine-Learning-FF7043?style=for-the-badge)

<br/>

[Features](#-key-features) · [Architecture](#-system-architecture) · [ML Pipeline](#-machine-learning-pipeline) · [Installation](#-installation-and-setup) · [API](#-api-reference) · [Testing](#-testing)

<br/>

**Repository:** [ClaimShield](https://github.com/vishnuk885/ClaimShield)

</div>

---

## 📌 Table of Contents

<details open>
<summary><strong>Explore ClaimShield</strong></summary>

1. [Project Overview](#-project-overview)
2. [Problem Statement](#-problem-statement)
3. [Key Features](#-key-features)
4. [System Architecture](#-system-architecture)
5. [Technology Stack](#-technology-stack)
6. [Machine Learning Pipeline](#-machine-learning-pipeline)
7. [Model Evaluation](#-model-evaluation)
8. [Application Modules](#-application-modules)
9. [Database Design](#-database-design)
10. [Project Structure](#-project-structure)
11. [Installation and Setup](#-installation-and-setup)
12. [Running the Application](#-running-the-application)
13. [API Reference](#-api-reference)
14. [Testing](#-testing)
15. [Security](#-security)
16. [Responsible AI and Limitations](#-responsible-ai-and-limitations)
17. [Future Enhancements](#-future-enhancements)
18. [Contributing](#-contributing)
19. [License](#-license)

</details>

---

## 🚀 Project Overview

ClaimShield is a full-stack healthcare insurance claim fraud detection application integrating machine learning, backend APIs, database persistence, and an interactive frontend.

The system analyzes healthcare insurance claim information and generates probabilistic fraud-risk predictions.

It provides healthcare claims teams with tools to:

- Manage insurance claims.
- Identify potentially suspicious claims.
- Generate ML-powered risk assessments.
- Investigate flagged claims.
- Monitor model performance.
- Visualize fraud analytics.
- Generate reports.
- Maintain audit trails.

> **Core principle:** ClaimShield supports human investigation. A machine learning prediction is a risk signal, not proof of fraudulent activity.

---

## 🎯 Problem Statement

Healthcare insurance fraud can involve:

- Phantom billing.
- Upcoding.
- Unnecessary medical procedures.
- Suspicious billing patterns.
- Unusual provider-patient relationships.
- Abnormal claim amounts.
- Inconsistent claim information.

Traditional manual auditing cannot always examine every claim efficiently.

ClaimShield addresses this challenge through machine learning-based risk assessment and centralized investigation management.

### Project Objectives

| Objective | Description |
|---|---|
| Fraud Detection | Identify potentially fraudulent claims |
| Risk Assessment | Generate probability-based risk scores |
| ML Evaluation | Compare multiple classification algorithms |
| Claim Management | Maintain and manage claim records |
| Investigation | Support SIU review workflows |
| Analytics | Visualize claim and fraud patterns |
| Security | Implement authentication and role-based access |
| Reporting | Generate operational reports |

---

## ✨ Key Features

### 🧠 Machine Learning Intelligence

- Multiple classification algorithms.
- Feature engineering.
- Data preprocessing.
- Hyperparameter optimization.
- Ensemble learning.
- Model comparison.
- Feature importance.
- SHAP explainability.
- Fraud probability estimation.

### 📊 Interactive Analytics

- Total claims overview.
- Fraud-risk distribution.
- Claim trends.
- Provider analytics.
- Prediction history.
- Model performance charts.
- Confusion matrix.
- ROC and Precision-Recall curves.

### 🏥 Claim Management

- Create insurance claims.
- View claim details.
- Update claim information.
- Search and filter claims.
- Track prediction results.

### 🔍 Investigation Management

- Review suspicious claims.
- Assign investigations.
- Track investigation status.
- Add investigation notes.
- Record human decisions.

### 🔐 Authentication and Security

- User registration.
- Secure login.
- JWT authentication.
- Argon2 password hashing.
- Role-based access control.
- Protected application routes.
- Audit logging.

### 📑 Reports and Notifications

- Generate reports.
- Monitor notifications.
- Track important activities.
- Review system events.

---

## 🏗️ System Architecture

ClaimShield follows a modular full-stack architecture.

```mermaid
flowchart TB
    U["👤 User / Administrator"]

    subgraph FRONTEND["Frontend Layer"]
        UI["React + TypeScript"]
        DASH["Dashboard and Analytics"]
        CLAIM["Claims and Investigations"]
        MODELUI["Model Evaluation"]
    end

    subgraph BACKEND["Backend Layer"]
        API["FastAPI Application"]
        AUTH["Authentication and RBAC"]
        ROUTES["REST API Routes"]
        SERVICE["Business Services"]
    end

    subgraph ML["Machine Learning Layer"]
        PRE["Feature Engineering"]
        PIPE["Saved ML Pipeline"]
        PRED["Fraud Risk Prediction"]
        EXPLAIN["Model Explainability"]
    end

    subgraph DATABASE["Persistence Layer"]
        MONGO[("MongoDB Atlas")]
    end

    U --> UI
    UI --> DASH
    UI --> CLAIM
    UI --> MODELUI

    DASH --> API
    CLAIM --> API
    MODELUI --> API

    API --> AUTH
    API --> ROUTES
    ROUTES --> SERVICE

    SERVICE --> PRE
    PRE --> PIPE
    PIPE --> PRED
    PRED --> EXPLAIN

    SERVICE <--> MONGO
```

### Prediction Workflow

```mermaid
flowchart TD
    A["Submit Healthcare Claim"] --> B["Validate Input"]
    B --> C["Preprocess Claim Data"]
    C --> D["Feature Engineering"]
    D --> E["Load Saved ML Pipeline"]
    E --> F["Generate Fraud Probability"]
    F --> G["Assign Risk Category"]
    G --> H["Save Prediction"]
    H --> I["Display Result"]
    I --> J["Human Investigation"]
    J --> K["Record Investigation Outcome"]
```

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS |
| UI Components | Custom UI Components, Lucide React |
| Animations | Framer Motion |
| Charts | Recharts |
| State Management | TanStack Query |
| Forms | React Hook Form, Zod |
| HTTP Client | Axios |
| Backend | Python, FastAPI |
| Validation | Pydantic |
| Database | MongoDB Atlas |
| Database Driver | PyMongo AsyncMongoClient |
| Authentication | JWT |
| Password Security | Argon2 |
| Machine Learning | Scikit-learn, XGBoost |
| Data Processing | Pandas, NumPy |
| Explainability | SHAP |
| Model Persistence | Joblib |
| Notebook | Jupyter Notebook |
| Testing | Pytest, Frontend Test Framework |

---

## 🤖 Machine Learning Pipeline

The ML implementation is documented in:

`notebooks/final_ml_project.ipynb`

### Dataset Information

| Attribute | Value |
|---|---|
| Dataset | Synthetic Healthcare Claims |
| File | `dataset/synthetic_health_claims.csv` |
| Original Rows | 20,100 |
| Original Columns | 30 |
| Target Variable | `Is_Fraudulent` |
| Prediction Unit | Individual Insurance Claim |
| Cleaned Dataset | `dataset/processed/claims_cleaned.csv` |

### Data Processing

1. Dataset loading.
2. Data inspection.
3. Data-quality validation.
4. Duplicate and contradictory-record handling.
5. Exploratory data analysis.
6. Feature engineering.
7. Feature selection.
8. Data splitting.
9. Preprocessing pipeline construction.

### Models Compared

| Model | Purpose |
|---|---|
| Dummy Classifier | Baseline |
| Logistic Regression | Linear classification |
| Decision Tree | Rule-based classification |
| Random Forest | Ensemble classification |
| Gradient Boosting | Boosting |
| AdaBoost | Adaptive boosting |
| XGBoost | Gradient boosting |
| Tuned Gradient Boosting | Hyperparameter optimization |
| Tuned Random Forest | Hyperparameter optimization |
| Tuned XGBoost | Hyperparameter optimization |
| Soft Voting | Ensemble learning |
| Stacking | Ensemble learning |

### Model Evaluation Metrics

- Accuracy
- Precision
- Recall
- F1-score
- ROC-AUC
- PR-AUC
- Confusion Matrix
- Classification Report
- Cross-validation

### Explainability and Diagnostics

- Feature Importance.
- Permutation Importance.
- SHAP TreeExplainer.
- Model Diversity.
- Learning Curves.
- False Positive Analysis.
- False Negative Analysis.

### Saved Model Artifacts

```text
models/
├── model_pipeline.joblib
├── model_metadata.json
├── model_evaluation.json
└── model_comparison.json
```

The complete preprocessing and classification pipeline is persisted so the backend can use consistent feature transformations during inference.

---

## 📈 Model Evaluation

The following results are reported in the supplied project evaluation documentation for the tuned XGBoost model on the untouched synthetic test split.

| Metric | Reported Result |
|---|---:|
| Accuracy | 87.86% |
| Precision | 92.35% |
| Recall | 55.30% |
| F1-Score | 69.17% |
| ROC-AUC | 0.8826 |
| PR-AUC | 0.8191 |

### Confusion Matrix

| Actual / Predicted | Not Fraud | Fraud |
|---|---:|---:|
| Not Fraud | 2,959 | 45 |
| Fraud | 439 | 543 |

**Interpretation:** The reported model has high precision but misses some fraudulent examples. Recall and false-negative reduction are important areas for further improvement.

For reproducible results, refer to:

- `models/model_evaluation.json`
- `models/model_comparison.json`

---

## 🖥️ Application Modules

| Module | Functionality |
|---|---|
| Landing Page | Project introduction |
| Authentication | Sign In and Sign Up |
| Dashboard | Application overview |
| Claims | Claim management |
| Fraud Prediction | ML-based risk assessment |
| Prediction History | Previous predictions |
| Investigations | SIU investigation workflow |
| Analytics | Fraud and claim analytics |
| Provider Analytics | Provider-level analysis |
| Model Performance | Evaluation metrics |
| Model Comparison | Compare algorithms |
| Explainability | Feature importance |
| Reports | Report generation |
| Notifications | System notifications |
| User Management | Administrative user management |
| Audit Logs | Activity monitoring |
| Profile | User account management |

---

## 🗄️ Database Design

**Database:** MongoDB Atlas  
**Database Name:** `claimshield`

Main collections:

| Collection | Purpose |
|---|---|
| users | User accounts and roles |
| claims | Healthcare claim records |
| predictions | ML prediction history |
| investigations | Investigation records |
| notifications | User notifications |
| reports | Generated reports |
| audit_logs | System activity history |
| model_versions | Model metadata and versions |

The backend manages all database access. The frontend does not connect directly to MongoDB.

---

## 📁 Project Structure

```text
ClaimShield/
│
├── dataset/
│   ├── synthetic_health_claims.csv
│   ├── raw/
│   ├── processed/
│   └── reports/
│
├── ml_core/
│   └── features.py
│
├── notebooks/
│   └── final_ml_project.ipynb
│
├── models/
│   ├── model_pipeline.joblib
│   ├── model_metadata.json
│   ├── model_evaluation.json
│   └── model_comparison.json
│
├── backend/
│   ├── app.py
│   ├── database/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── schemas/
│   ├── services/
│   ├── tests/
│   ├── utils/
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── types/
│   ├── package.json
│   ├── vite.config.ts
│   └── .env.example
│
├── scripts/
├── architecture.png
├── README.md
└── requirements.txt
```

---

# ⚙️ Installation and Setup

## Prerequisites

Install the following:

- Python 3.12
- Node.js and npm
- Git
- MongoDB Atlas account
- VS Code (recommended)

> ClaimShield is configured to run locally without Docker.

## 1. Clone Repository

```bash
git clone https://github.com/vishnuk885/ClaimShield.git
```

```bash
cd ClaimShield
```

## 2. Create Python Virtual Environment

```powershell
python -m venv .venv
```

Activate:

```powershell
.venv\Scripts\activate
```

## 3. Install Backend Dependencies

```powershell
pip install -r requirements.txt
```

```powershell
pip install -r backend\requirements.txt
```

## 4. Configure MongoDB Atlas

Create a MongoDB Atlas cluster.

Create a database user and configure network access.

Create a database named:

```text
claimshield
```

Copy:

```text
backend/.env.example
```

to:

```text
backend/.env
```

Configure:

```env
MONGODB_URL=YOUR_MONGODB_ATLAS_CONNECTION_STRING
MONGODB_DATABASE=claimshield

JWT_SECRET=YOUR_GENERATED_SECRET
JWT_EXPIRE_MINUTES=720

CORS_ORIGINS=http://localhost:5173

MODEL_JOBLIB_PATH=../models/model_pipeline.joblib
MODEL_METADATA_PATH=../models/model_metadata.json
```

**Security:** Never commit your actual `.env` file or expose MongoDB credentials.

## 5. Configure Frontend

Copy:

```text
frontend/.env.example
```

to:

```text
frontend/.env
```

Configure:

```env
VITE_API_URL=http://127.0.0.1:8000
```

## 6. Bootstrap Administrator

From the project root:

```powershell
python -m backend.utils.bootstrap_admin --email admin@claimshield.local --password YourStrongPassword123 --name "ClaimShield Admin"
```

Use a strong, unique password.

## 7. Install Frontend Dependencies

```powershell
cd frontend
```

```powershell
npm install
```

---

# 🚀 Running the Application

ClaimShield requires two terminal windows.

### Terminal 1 — Backend

From the project root:

```powershell
.venv\Scripts\activate
```

```powershell
uvicorn backend.app:app --reload
```

Backend:

http://127.0.0.1:8000

API Documentation:

http://127.0.0.1:8000/docs

### Terminal 2 — Frontend

```powershell
cd frontend
```

```powershell
npm run dev
```

Frontend:

http://localhost:5173

### Application Workflow

1. Open the frontend.
2. Register or sign in.
3. Access the dashboard.
4. Create or select a healthcare claim.
5. Run fraud-risk prediction.
6. Review the prediction and risk score.
7. Send flagged claims for human investigation.
8. Review analytics and reports.

---

## 🔌 API Reference

Base URL:

```text
http://127.0.0.1:8000
```

### Health

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | API, database and model health |

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register user |
| POST | `/api/auth/login` | Authenticate |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Current user |

### Claims

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/claims` | List claims |
| POST | `/api/claims` | Create claim |
| GET | `/api/claims/{id}` | Get claim |
| PUT | `/api/claims/{id}` | Update claim |
| DELETE | `/api/claims/{id}` | Delete claim |

### Predictions

| Method | Endpoint | Description |
|---|---|---|
| POST | `/predict` | Generate fraud prediction |
| GET | `/api/predictions` | Prediction history |

### Investigations

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/investigations` | List investigations |
| POST | `/api/investigations` | Create investigation |
| GET | `/api/investigations/{id}` | Investigation details |
| PUT | `/api/investigations/{id}` | Update investigation |

### Analytics and Models

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/analytics/overview` | Overview analytics |
| GET | `/api/analytics/claims` | Claim analytics |
| GET | `/api/analytics/fraud` | Fraud analytics |
| GET | `/api/models/current` | Current model |
| GET | `/api/models/metrics` | Model metrics |
| GET | `/api/models/comparison` | Model comparison |
| GET | `/api/models/confusion-matrix` | Confusion matrix |
| GET | `/api/models/feature-importance` | Feature importance |

Additional endpoints are documented in the FastAPI Swagger interface.

---

## 🧪 Testing

### Backend Tests

From the project root:

```powershell
.venv\Scripts\pytest.exe backend\tests -v
```

### Frontend Tests

```powershell
cd frontend
```

```powershell
npm test
```

### Frontend Production Build

```powershell
npm run build
```

### ML Notebook Execution

From the project root:

```powershell
python scripts\generate_notebook.py
```

```powershell
jupyter nbconvert --to notebook --execute notebooks\final_ml_project.ipynb --inplace --ExecutePreprocessor.timeout=1200
```

---

## 🔐 Security

ClaimShield incorporates security measures including:

- JWT-based authentication.
- Argon2 password hashing.
- Role-based access control.
- Protected API endpoints.
- Backend-side request validation.
- MongoDB credential isolation.
- Audit logging.
- Environment-based configuration.

Never commit:

- `.env`
- MongoDB passwords.
- JWT secrets.
- Private credentials.
- API keys.

---

## ⚖️ Responsible AI and Limitations

**Important: ClaimShield is an academic and research-oriented fraud-risk assessment project.**

### Synthetic Dataset

The model is trained using a synthetic healthcare insurance claims dataset.

Its evaluation results do not establish real-world insurance fraud detection performance.

### Human Decision-Making

A high-risk prediction does not prove fraud.

All flagged claims should undergo appropriate human investigation.

ClaimShield must not automatically reject healthcare claims based solely on machine learning predictions.

### Further Validation Required

Before real-world deployment, the system requires:

- Validation using representative audited claims.
- External testing.
- Bias and fairness evaluation.
- Privacy and regulatory review.
- Model monitoring.
- Human investigator feedback.

---

## 🔮 Future Enhancements

| Enhancement | Description |
|---|---|
| Real-World Dataset Integration | Train on audited insurance claims |
| Advanced Explainable AI | Improve claim-level explanations |
| Model Monitoring | Track model drift and performance |
| Advanced Fraud Patterns | Detect suspicious provider networks |
| Real-Time Notifications | Improve investigation alerts |
| Advanced Analytics | Expand trend and anomaly analysis |
| Model Versioning | Support controlled model updates |
| Fairness Monitoring | Evaluate performance across groups |
| Deployment | Prepare secure production infrastructure |

---

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Run the relevant tests.
5. Submit a pull request.

```bash
git checkout -b feature/your-feature
git add .
git commit -m "Add your feature"
git push origin feature/your-feature
```

---

## 📄 License

This project is licensed under the **MIT License**.

See the `LICENSE` file for details.

---

<div align="center">

# 🛡️ ClaimShield

### Smarter Claim Analysis. Better Risk Visibility. Human-Led Decisions.

**Machine Learning × Healthcare Analytics × Fraud Investigation**

[GitHub Repository](https://github.com/vishnuk885/ClaimShield)

<br/>

⭐ If you find this project interesting, consider giving it a star!

</div>
