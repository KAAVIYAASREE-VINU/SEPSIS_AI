# SEPSIS-AI — Clinical Risk & Trajectory Monitor

**An Explainable Machine Learning-Based Clinical Deterioration Monitoring Prototype**

> **Research Prototype Only — Not for Clinical Use**
>
> SEPSIS-AI is an experimental software prototype. It does not diagnose sepsis, prescribe treatment, or replace professional clinical judgement. All patient data is synthetic and intended solely for demonstration and evaluation.

## Overview

SEPSIS-AI is a full-stack clinical deterioration and sepsis risk monitoring system that combines machine learning, explainable AI, and longitudinal patient monitoring.

The platform analyzes patient vital signs and laboratory parameters to estimate risk, explain contributing features, track changes in patient condition over time, and highlight potential deterioration through persistent alerts.

It integrates a FastAPI backend, an ML inference and explainability pipeline, and a React-based dashboard.

**LIVE DEMO** [(https://img.shields.io/badge/Live_Demo-Launch_App-0d9488?style=for-the-badge&logo=vercel&logoColor=white)](https://sepsis-peach.vercel.app)

## Key Features

- **ML-Based Risk Estimation:** Uses LightGBM / HistGradientBoostingClassifier for machine-learning-based risk estimation.
- **Explainable AI:** Integrates SHAP feature attributions to identify the factors contributing to individual risk assessments.
- **Patient Trajectory Monitoring:** Tracks multiple assessments over time to identify changes and deteriorating risk trends.
- **Patient Management:** Supports patient registration, discharge, and reactivation.
- **Alert Management:** Generates persistent alerts for high risk and rapid deterioration, with acknowledgment functionality.
- **Interactive Dashboard:** Visualizes risk distribution, patient profiles, historical trends, and escalation alerts.
- **Data Persistence:** Stores patient records, assessments, and alerts using SQLite and SQLAlchemy.

## System Architecture

The application follows a modular full-stack architecture:

| Layer | Technologies | Responsibility |
|---|---|---|
| Frontend | React, Vite, TypeScript | Dashboard and patient monitoring interface |
| Backend | Python, FastAPI | REST API and application logic |
| Database | SQLite, SQLAlchemy | Patient, assessment, and alert persistence |
| ML Pipeline | LightGBM, HistGradientBoostingClassifier | Risk estimation |
| Explainability | SHAP | Feature attribution and model interpretability |

## ML & Explainability Pipeline

1. Patient vital signs and laboratory parameters are entered.
2. The backend prepares clinical features through the feature engineering module.
3. The ML service generates a model-based risk probability.
4. SHAP calculates feature attributions to help interpret the assessment.
5. The risk engine determines the corresponding risk band.
6. Trajectory analysis evaluates changes across multiple assessments.
7. The alert engine generates alerts when high-risk or rapid deterioration conditions are met.
8. Results are persisted and displayed through the dashboard.

## API Capabilities

| Endpoint | Functionality |
|---|---|
| `POST /api/patients` | Register a new patient |
| `PATCH /api/patients/{id}/status` | Discharge or reactivate a patient |
| `PATCH /api/alerts/{id}/acknowledge` | Acknowledge an alert |

The application also supports entering manual diastolic blood pressure and recording longitudinal patient assessments.

## Project Structure

```text
SEPSIS_AI/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── ml_service.py
│   ├── risk_engine.py
│   ├── alerts.py
│   ├── trend_analysis.py
│   ├── feature_engineering.py
│   ├── seed_data.py
│   ├── ml/
│   ├── explainer/
│   ├── splits/
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── ...
│
└── data/
```

## Technology Stack

**Machine Learning:** Python, LightGBM, Scikit-learn, SHAP

**Backend:** FastAPI, SQLAlchemy, Pydantic

**Frontend:** React, Vite, TypeScript

**Database:** SQLite

## Limitations & Future Scope

- Currently operates using synthetic patient data.
- Requires validation using appropriate real-world clinical datasets before any clinical application.
- Authentication, regulatory compliance, and production-grade security hardening are outside the current prototype scope.
- Future improvements can include broader model evaluation, additional clinical indicators, and enhanced monitoring capabilities.

---

**Disclaimer:** This project is developed for educational and research prototyping purposes only. It is not a validated medical device or a substitute for clinical assessment.
