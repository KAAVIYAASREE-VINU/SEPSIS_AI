from pathlib import Path
from typing import Any
import joblib
import numpy as np
import pandas as pd

from ml.dataset import FEATURE_COLUMNS, build_features_from_rows

ARTIFACTS_DIR = Path(__file__).resolve().parent / "ml" / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "sepsis_lgb.joblib"
BACKGROUND_PATH = ARTIFACTS_DIR / "shap_background.joblib"

_MODEL = None
_BACKGROUND = None


def _load_artifacts():
    global _MODEL, _BACKGROUND
    if _MODEL is None and MODEL_PATH.exists():
        _MODEL = joblib.load(MODEL_PATH)
    if _BACKGROUND is None and BACKGROUND_PATH.exists():
        _BACKGROUND = joblib.load(BACKGROUND_PATH)
    return _MODEL, _BACKGROUND


def score_and_explain(
    current_row: dict[str, Any],
    previous_rows: list[dict[str, Any]] | None = None,
    age: float = 55.0,
    top_k: int = 5,
) -> dict[str, Any]:
    """
    Compute ML sepsis probability/risk score and top feature risk drivers
    for the latest assessment row given prior assessment rows.
    """
    model, background = _load_artifacts()
    if model is None:
        return {
            "ml_probability": None,
            "ml_risk_score": None,
            "shap_drivers": [],
            "ml_model_ready": False,
        }

    history_rows = list(previous_rows or []) + [current_row]
    feat_df = build_features_from_rows(history_rows, age=age)
    latest_x = feat_df.iloc[[-1]][FEATURE_COLUMNS].copy()

    prob = float(model.predict_proba(latest_x)[0, 1])
    ml_risk_score = round(float(np.clip(prob * 100.0, 0.0, 100.0)), 2)

    # Baseline reference from background cohort median (or physiological baseline)
    if background is not None and len(background) > 0:
        bg_df = pd.DataFrame(background, columns=FEATURE_COLUMNS)
        baseline = bg_df.median(numeric_only=True)
    else:
        baseline = latest_x.iloc[0].copy()

    # Marginal probability shift per feature relative to cohort baseline
    contributions: list[dict[str, Any]] = []
    for col in FEATURE_COLUMNS:
        perturbed = latest_x.copy()
        perturbed[col] = baseline.get(col, latest_x.iloc[0][col])
        perturbed_prob = float(model.predict_proba(perturbed)[0, 1])
        delta_prob = round(prob - perturbed_prob, 4)
        contributions.append(
            {
                "feature": col,
                "value": round(float(latest_x.iloc[0][col]), 3),
                "impact": delta_prob,
                "direction": "increases_risk" if delta_prob >= 0 else "decreases_risk",
            }
        )

    contributions.sort(key=lambda item: abs(item["impact"]), reverse=True)
    top_drivers = contributions[:top_k]

    return {
        "ml_probability": round(prob, 4),
        "ml_risk_score": ml_risk_score,
        "shap_drivers": top_drivers,
        "ml_model_ready": True,
    }
