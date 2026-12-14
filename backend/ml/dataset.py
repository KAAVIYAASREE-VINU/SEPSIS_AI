import numpy as np
import pandas as pd

CONSCIOUSNESS_MAP = {
    "Alert": 0,
    "Voice": 1,
    "Pain": 2,
    "Unresponsive": 3,
}

FEATURE_COLUMNS = [
    "age",
    "temperature",
    "heart_rate",
    "respiratory_rate",
    "systolic_bp",
    "diastolic_bp",
    "spo2",
    "consciousness_num",
    "wbc",
    "hemoglobin",
    "lactate",
    "creatinine",
    "shock_index",
    "pulse_pressure",
    "hr_delta_prev",
    "sbp_delta_prev",
    "lactate_delta_prev",
    "lab_missing_count",
]


def build_features_from_rows(rows: list[dict], age: float = 55.0) -> pd.DataFrame:
    """
    Convert an ordered list of patient assessment dicts (oldest -> newest)
    into a model-ready feature DataFrame aligned to FEATURE_COLUMNS.
    """
    if not rows:
        raise ValueError("At least one assessment row is required to build features.")

    df = pd.DataFrame(rows).copy()
    df["age"] = float(age)
    df["consciousness_num"] = (
        df["consciousness"].map(CONSCIOUSNESS_MAP).fillna(0.0).astype(float)
    )

    for col in [
        "temperature",
        "heart_rate",
        "respiratory_rate",
        "systolic_bp",
        "diastolic_bp",
        "spo2",
        "wbc",
        "hemoglobin",
        "lactate",
        "creatinine",
    ]:
        if col not in df.columns:
            df[col] = np.nan
        df[col] = pd.to_numeric(df[col], errors="coerce")

    # Fill missing diastolic BP cleanly if needed
    df["diastolic_bp"] = df["diastolic_bp"].fillna(df["systolic_bp"] * 0.65)

    # Clinical ratios
    safe_sbp = df["systolic_bp"].replace(0, np.nan)
    df["shock_index"] = (df["heart_rate"] / safe_sbp).fillna(0.7)
    df["pulse_pressure"] = (df["systolic_bp"] - df["diastolic_bp"]).fillna(40.0)

    # Deltas from previous observation (0.0 on first assessment)
    df["hr_delta_prev"] = df["heart_rate"].diff().fillna(0.0)
    df["sbp_delta_prev"] = df["systolic_bp"].diff().fillna(0.0)
    df["lactate_delta_prev"] = df["lactate"].diff().fillna(0.0)

    # Informative lab missingness count
    lab_cols = ["wbc", "hemoglobin", "lactate", "creatinine"]
    df["lab_missing_count"] = df[lab_cols].isna().sum(axis=1).astype(float)

    # Impute remaining NaNs with physiological baselines for tree inference
    defaults = {
        "temperature": 37.0,
        "heart_rate": 80.0,
        "respiratory_rate": 16.0,
        "systolic_bp": 120.0,
        "diastolic_bp": 78.0,
        "spo2": 98.0,
        "wbc": 7.5,
        "hemoglobin": 13.5,
        "lactate": 1.2,
        "creatinine": 1.0,
        "shock_index": 0.67,
        "pulse_pressure": 42.0,
        "hr_delta_prev": 0.0,
        "sbp_delta_prev": 0.0,
        "lactate_delta_prev": 0.0,
        "lab_missing_count": 0.0,
    }
    for col, val in defaults.items():
        df[col] = df[col].fillna(val)

    return df[FEATURE_COLUMNS]


def generate_training_dataframe(
    n_patients: int = 400, steps_per_patient: int = 8, seed: int = 42
) -> tuple[pd.DataFrame, np.ndarray, np.ndarray]:
    """
    Generate realistic multi-step ICU patient histories with patient_id groups
    and binary sepsis risk labels for training and evaluation.
    """
    rng = np.random.default_rng(seed)
    all_features = []
    labels = []
    groups = []

    consciousness_choices = ["Alert", "Voice", "Pain", "Unresponsive"]

    for p_idx in range(n_patients):
        patient_id = f"SIM_P{p_idx:04d}"
        age = float(rng.integers(22, 88))
        sepsis_prone = rng.random() < 0.25

        # Baseline vitals & labs
        hr = float(rng.normal(78, 12))
        rr = float(rng.normal(15, 3))
        sbp = float(rng.normal(122, 15))
        dbp = float(hr * 0.62 if rng.random() < 0.2 else rng.normal(76, 10))
        temp = float(rng.normal(36.9, 0.4))
        spo2 = float(rng.normal(98.0, 1.2))
        wbc = float(rng.normal(7.5, 2.2))
        hb = float(rng.normal(13.5, 1.6))
        lactate = float(max(0.4, rng.normal(1.1, 0.4)))
        creatinine = float(max(0.4, rng.normal(0.95, 0.25)))

        onset_step = int(rng.integers(3, steps_per_patient)) if sepsis_prone else 999
        rows = []

        for step in range(steps_per_patient):
            deteriorating = sepsis_prone and (step >= onset_step)

            if deteriorating:
                hr += float(rng.normal(6.5, 4.0))
                rr += float(rng.normal(2.5, 1.5))
                sbp -= float(rng.normal(7.0, 4.5))
                dbp -= float(rng.normal(4.5, 3.0))
                temp += float(rng.choice([-0.5, 0.55]))
                spo2 -= float(rng.normal(1.4, 1.0))
                lactate += float(rng.normal(0.55, 0.35))
                wbc += float(rng.normal(1.8, 1.5))
                creatinine += float(rng.normal(0.18, 0.12))
            else:
                hr += float(rng.normal(0.0, 3.5))
                rr += float(rng.normal(0.0, 1.2))
                sbp += float(rng.normal(0.0, 4.0))
                dbp += float(rng.normal(0.0, 3.0))
                temp += float(rng.normal(0.0, 0.2))
                spo2 += float(rng.normal(0.0, 0.6))
                lactate += float(rng.normal(0.0, 0.15))
                wbc += float(rng.normal(0.0, 0.8))
                creatinine += float(rng.normal(0.0, 0.05))

            hr = float(np.clip(hr, 40, 190))
            rr = float(np.clip(rr, 8, 45))
            sbp = float(np.clip(sbp, 65, 210))
            dbp = float(np.clip(dbp, 35, 130))
            temp = float(np.clip(temp, 34.5, 41.0))
            spo2 = float(np.clip(spo2, 75, 100))
            lactate = float(np.clip(lactate, 0.4, 10.0))
            wbc = float(np.clip(wbc, 1.0, 35.0))
            hb = float(np.clip(hb, 6.0, 19.0))
            creatinine = float(np.clip(creatinine, 0.4, 8.0))

            if deteriorating and rng.random() < 0.35:
                cons = str(rng.choice(consciousness_choices[1:]))
            else:
                cons = "Alert" if rng.random() < 0.92 else str(rng.choice(consciousness_choices[1:]))

            # Randomly drop optional labs to mimic real ICU sparseness
            row = {
                "temperature": temp,
                "heart_rate": hr,
                "respiratory_rate": rr,
                "systolic_bp": sbp,
                "diastolic_bp": dbp,
                "spo2": spo2,
                "consciousness": cons,
                "wbc": np.nan if rng.random() < 0.35 else wbc,
                "hemoglobin": np.nan if rng.random() < 0.35 else hb,
                "lactate": np.nan if rng.random() < 0.45 else lactate,
                "creatinine": np.nan if rng.random() < 0.35 else creatinine,
            }
            rows.append(row)

            # Clinical deterioration label
            risk_signal = (
                (1.0 if lactate >= 2.2 else 0.0)
                + (1.0 if sbp <= 95 else 0.0)
                + (1.0 if hr >= 105 else 0.0)
                + (1.0 if rr >= 22 else 0.0)
                + (1.0 if spo2 <= 92 else 0.0)
                + (1.0 if temp >= 38.3 or temp <= 35.8 else 0.0)
                + (1.0 if cons != "Alert" else 0.0)
            )
            y = 1 if (deteriorating and risk_signal >= 2.0) or risk_signal >= 4.0 else 0
            labels.append(y)
            groups.append(patient_id)

        feat_df = build_features_from_rows(rows, age=age)
        all_features.append(feat_df)

    X = pd.concat(all_features, ignore_index=True)
    return X, np.array(labels, dtype=int), np.array(groups)
