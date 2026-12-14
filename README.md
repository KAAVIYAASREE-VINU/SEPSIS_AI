# SEPSIS-AI Trajectory Monitor

> **Research Prototype Only — Not for Clinical Use.** This tool does not diagnose sepsis, prescribe treatment, or replace clinical judgement. All patient data is synthetic and used solely for demonstration and evaluation.

## Project Overview

SEPSIS-AI is a full-stack clinical deterioration and sepsis risk monitoring prototype combining a **FastAPI + SQLAlchemy/SQLite** backend, a **LightGBM / `HistGradientBoostingClassifier` + SHAP** scoring and explainability pipeline, and a **React + Vite + TypeScript** dashboard.

### What It Does
- Persists patient records, longitudinal vital/lab assessments, and escalation alerts in SQLite (`sepsis_ai.db`)
- Computes risk scores and model probability alongside **SHAP** feature attributions for each assessment
- Tracks multi-step patient risk trajectories and highlights deteriorating trends
- Supports registering new patients (`POST /api/patients`), discharging/re-activating patients (`PATCH /api/patients/{id}/status`), and entering manual diastolic BP
- Persists alerts for high risk or rapid deterioration and supports acknowledging alerts (`PATCH /api/alerts/{id}/acknowledge`)
- Displays live risk distribution, patient profiles, historical trends, and alert queues in a React + Vite TypeScript UI

### What It Does Not Do
- Diagnose sepsis or any other medical condition
- Prescribe treatment or replace qualified clinical judgement
- Run as a validated medical device or production clinical system without hardening (auth, compliance, real clinical validation)

## Architecture

```text
SEPSIS_AI/
├── backend/                  ← FastAPI + SQLite + ML/SHAP
│   ├── main.py                     API routes & application entry point
│   ├── database.py                 SQLAlchemy engine & session setup
│   ├── models.py                   ORM models (Patient, Assessment, Alert)
│   ├── schemas.py                  Pydantic request/response schemas
│   ├── ml_service.py               Inference & SHAP explainability service
│   ├── alerts.py                   Alert creation & acknowledgment logic
│   ├── risk_engine.py              Risk scoring & risk-band logic
│   ├── trend_analysis.py           Multi-assessment trajectory analysis
│   ├── feature_engineering.py      Clinical feature preparation
│   ├── seed_data.py                Synthetic patient & assessment seeder
│   ├── ml/                         Dataset generation & model training scripts
│   ├── explainer/                  Saved model & SHAP explainer artifacts
│   ├── splits/                     Train/validation/test split artifacts
│   ├── requirements.txt
│   └── .env.example
├── frontend/                 ← React + Vite + TypeScript
│   ├── src/
│   │   ├── services/api.ts         Backend REST API client
│   │   ├── services/mappers.ts     Backend-to-UI data mappers
│   │   ├── hooks/usePatients.ts    Patient state & fetch hook
│   │   ├── components/             Tables, charts, forms, ErrorBoundary
│   │   ├── pages/                  Dashboard, Patients, PatientProfile, MonitorPatient, PatientHistory, Alerts
│   │   ├── App.tsx                 Navigation & top-level state
│   │   └── main.tsx                App entry point
│   └── .env
└── data/                     ← Exported data files
