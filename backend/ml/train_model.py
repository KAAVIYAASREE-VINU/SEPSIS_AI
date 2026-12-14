from pathlib import Path
import joblib
import numpy as np
import pandas as pd
import shap
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.model_selection import GroupShuffleSplit

from ml.dataset import FEATURE_COLUMNS, generate_training_dataframe

ARTIFACTS_DIR = Path(__file__).resolve().parent / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "sepsis_lgb.joblib"
BACKGROUND_PATH = ARTIFACTS_DIR / "shap_background.joblib"


def predict_pos_proba(data) -> np.ndarray:
    df = pd.DataFrame(data, columns=FEATURE_COLUMNS)
    model = joblib.load(MODEL_PATH)
    return model.predict_proba(df)[:, 1]


def main():
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    X, y, groups = generate_training_dataframe(n_patients=400, steps_per_patient=8, seed=42)

    splitter = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
    train_idx, val_idx = next(splitter.split(X, y, groups=groups))

    X_train, y_train = X.iloc[train_idx], y[train_idx]
    X_val, y_val = X.iloc[val_idx], y[val_idx]

    pos_count = max(1, int((y_train == 1).sum()))
    neg_count = max(1, int((y_train == 0).sum()))
    pos_weight = neg_count / pos_count
    sample_weight = np.where(y_train == 1, pos_weight, 1.0)

    model = HistGradientBoostingClassifier(
        max_iter=200,
        learning_rate=0.05,
        max_leaf_nodes=31,
        random_state=42,
    )
    model.fit(X_train, y_train, sample_weight=sample_weight)

    val_probs = model.predict_proba(X_val)[:, 1]
    auroc = roc_auc_score(y_val, val_probs)
    auprc = average_precision_score(y_val, val_probs)

    background = shap.sample(X_train, min(50, len(X_train)), random_state=42)

    joblib.dump(model, MODEL_PATH)
    joblib.dump(background, BACKGROUND_PATH)

    print(f"Saved model to:      {MODEL_PATH}")
    print(f"Saved background to: {BACKGROUND_PATH}")
    print(f"Validation AUROC:    {auroc:.4f}")
    print(f"Validation AUPRC:    {auprc:.4f}")


if __name__ == "__main__":
    main()
