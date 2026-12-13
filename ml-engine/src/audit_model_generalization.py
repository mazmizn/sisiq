
from pathlib import Path
import json
import warnings

import numpy as np
import pandas as pd

from sklearn.ensemble import RandomForestRegressor
from sklearn.dummy import DummyRegressor
from sklearn.model_selection import KFold, cross_validate
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


# ============================================================
# SISIQ AI - AUDIT 6
# MODEL GENERALIZATION & VALIDATION
# ============================================================

BASE_DIR = Path(__file__).resolve().parents[1]

DATA_DIR = BASE_DIR / "data" / "processed"
REPORT_DIR = BASE_DIR / "reports"

REPORT_DIR.mkdir(exist_ok=True)

X_TRAIN_PATH = DATA_DIR / "X_train.csv"
X_TEST_PATH = DATA_DIR / "X_test.csv"
Y_TRAIN_PATH = DATA_DIR / "y_train.csv"
Y_TEST_PATH = DATA_DIR / "y_test.csv"

RANDOM_STATE = 42
N_SPLITS = 5
N_ESTIMATORS = 200

TARGET_NAMES = [
    "carbon_purity_pct",
    "production_yield_pct",
    "energy_consumption_kWh_kg",
    "residual_iron_pct",
]


# ============================================================
# HELPER
# ============================================================

def load_csv(path):
    if not path.exists():
        raise FileNotFoundError(f"File tidak ditemukan: {path}")

    df = pd.read_csv(path)

    # Hapus kolom index CSV jika ikut tersimpan
    unnamed_cols = [
        col for col in df.columns
        if str(col).startswith("Unnamed:")
    ]

    if unnamed_cols:
        df = df.drop(columns=unnamed_cols)

    return df


def calculate_metrics(y_true, y_pred):
    return {
        "MAE": float(mean_absolute_error(y_true, y_pred)),
        "RMSE": float(np.sqrt(mean_squared_error(y_true, y_pred))),
        "R2": float(r2_score(y_true, y_pred)),
    }


def build_random_forest():
    return RandomForestRegressor(
        n_estimators=N_ESTIMATORS,
        max_depth=10,
        random_state=RANDOM_STATE,
        n_jobs=-1,
    )


def print_metric_table(df):
    print(
        df.to_string(
            index=False,
            float_format=lambda x: f"{x:.4f}"
        )
    )


# ============================================================
# MAIN
# ============================================================

def main():

    print("=" * 60)
    print("SISIQ AI - AUDIT 6")
    print("MODEL GENERALIZATION & VALIDATION")
    print("=" * 60)

    # --------------------------------------------------------
    # LOAD DATA
    # --------------------------------------------------------

    X_train = load_csv(X_TRAIN_PATH)
    X_test = load_csv(X_TEST_PATH)

    y_train = load_csv(Y_TRAIN_PATH)
    y_test = load_csv(Y_TEST_PATH)

    # Pastikan urutan target konsisten
    missing_targets = [
        target for target in TARGET_NAMES
        if target not in y_train.columns
    ]

    if missing_targets:
        raise ValueError(
            f"Target tidak ditemukan: {missing_targets}"
        )

    y_train = y_train[TARGET_NAMES]
    y_test = y_test[TARGET_NAMES]

    if X_train.shape[1] != X_test.shape[1]:
        raise ValueError("Jumlah fitur train dan test berbeda.")

    if X_train.shape[0] != y_train.shape[0]:
        raise ValueError("Jumlah baris X_train dan y_train berbeda.")

    if X_test.shape[0] != y_test.shape[0]:
        raise ValueError("Jumlah baris X_test dan y_test berbeda.")

    if not np.isfinite(X_train.to_numpy(dtype=float)).all():
        raise ValueError("X_train mengandung NaN atau infinity.")

    if not np.isfinite(y_train.to_numpy(dtype=float)).all():
        raise ValueError("y_train mengandung NaN atau infinity.")

    print(f"\nTrain samples : {len(X_train)}")
    print(f"Test samples  : {len(X_test)}")
    print(f"Features      : {X_train.shape[1]}")
    print(f"Targets       : {len(TARGET_NAMES)}")

    # --------------------------------------------------------
    # 1. FIVE-FOLD CROSS VALIDATION
    # --------------------------------------------------------

    print("\n" + "=" * 60)
    print("1. FIVE-FOLD CROSS VALIDATION")
    print("=" * 60)

    cv = KFold(
        n_splits=N_SPLITS,
        shuffle=True,
        random_state=RANDOM_STATE,
    )

    scoring = {
        "MAE": "neg_mean_absolute_error",
        "RMSE": "neg_root_mean_squared_error",
        "R2": "r2",
    }

    rf_cv_results = []

    for target in TARGET_NAMES:

        print(f"\nEvaluating target: {target}")

        model = build_random_forest()

        result = cross_validate(
            model,
            X_train,
            y_train[target],
            cv=cv,
            scoring=scoring,
            n_jobs=1,
            return_train_score=False,
        )

        fold_mae = -result["test_MAE"]
        fold_rmse = -result["test_RMSE"]
        fold_r2 = result["test_R2"]

        rf_cv_results.append({
            "target": target,
            "model": "RandomForest",
            "MAE_mean": float(fold_mae.mean()),
            "MAE_std": float(fold_mae.std()),
            "RMSE_mean": float(fold_rmse.mean()),
            "RMSE_std": float(fold_rmse.std()),
            "R2_mean": float(fold_r2.mean()),
            "R2_std": float(fold_r2.std()),
        })

    rf_cv_df = pd.DataFrame(rf_cv_results)

    print("\nRANDOM FOREST - CROSS VALIDATION")
    print_metric_table(rf_cv_df)

    # --------------------------------------------------------
    # 2. DUMMY BASELINE CROSS VALIDATION
    # --------------------------------------------------------

    print("\n" + "=" * 60)
    print("2. DUMMY BASELINE CROSS VALIDATION")
    print("=" * 60)

    baseline_results = []

    for target in TARGET_NAMES:

        baseline = DummyRegressor(strategy="mean")

        result = cross_validate(
            baseline,
            X_train,
            y_train[target],
            cv=cv,
            scoring=scoring,
            n_jobs=1,
            return_train_score=False,
        )

        baseline_results.append({
            "target": target,
            "model": "DummyMean",
            "MAE_mean": float(-result["test_MAE"].mean()),
            "RMSE_mean": float(-result["test_RMSE"].mean()),
            "R2_mean": float(result["test_R2"].mean()),
        })

    baseline_df = pd.DataFrame(baseline_results)

    print("\nDUMMY BASELINE")
    print_metric_table(baseline_df)

    # --------------------------------------------------------
    # 3. FINAL MODEL TRAINING VS TEST
    # --------------------------------------------------------

    print("\n" + "=" * 60)
    print("3. TRAIN VS TEST PERFORMANCE")
    print("=" * 60)

    final_results = []

    for target in TARGET_NAMES:

        model = build_random_forest()

        model.fit(
            X_train,
            y_train[target],
        )

        train_pred = model.predict(X_train)
        test_pred = model.predict(X_test)

        train_metrics = calculate_metrics(
            y_train[target],
            train_pred,
        )

        test_metrics = calculate_metrics(
            y_test[target],
            test_pred,
        )

        final_results.append({
            "target": target,
            "train_MAE": train_metrics["MAE"],
            "test_MAE": test_metrics["MAE"],
            "train_RMSE": train_metrics["RMSE"],
            "test_RMSE": test_metrics["RMSE"],
            "train_R2": train_metrics["R2"],
            "test_R2": test_metrics["R2"],
            "R2_gap": train_metrics["R2"] - test_metrics["R2"],
        })

    final_df = pd.DataFrame(final_results)

    print("\nTRAIN VS TEST")
    print_metric_table(final_df)

    # --------------------------------------------------------
    # 4. BASELINE COMPARISON
    # --------------------------------------------------------

    print("\n" + "=" * 60)
    print("4. RANDOM FOREST VS BASELINE")
    print("=" * 60)

    comparison = rf_cv_df.merge(
        baseline_df,
        on="target",
        suffixes=("_RF", "_Baseline"),
    )

    comparison["MAE_improvement_pct"] = (
        (
            comparison["MAE_mean_Baseline"]
            - comparison["MAE_mean_RF"]
        )
        / comparison["MAE_mean_Baseline"]
    ) * 100

    comparison["RMSE_improvement_pct"] = (
        (
            comparison["RMSE_mean_Baseline"]
            - comparison["RMSE_mean_RF"]
        )
        / comparison["RMSE_mean_Baseline"]
    ) * 100

    print_metric_table(comparison)

    # --------------------------------------------------------
    # 5. SAVE REPORTS
    # --------------------------------------------------------

    rf_cv_df.to_csv(
        REPORT_DIR / "audit6_rf_cross_validation.csv",
        index=False,
    )

    baseline_df.to_csv(
        REPORT_DIR / "audit6_baseline_cross_validation.csv",
        index=False,
    )

    final_df.to_csv(
        REPORT_DIR / "audit6_train_test_comparison.csv",
        index=False,
    )

    comparison.to_csv(
        REPORT_DIR / "audit6_model_vs_baseline.csv",
        index=False,
    )

    summary = {
        "audit": "Audit 6 - Model Generalization",
        "dataset_source": "synthetic",
        "samples_train": int(len(X_train)),
        "samples_test": int(len(X_test)),
        "features": int(X_train.shape[1]),
        "targets": TARGET_NAMES,
        "cross_validation_folds": N_SPLITS,
        "random_forest": rf_cv_df.to_dict(orient="records"),
        "baseline": baseline_df.to_dict(orient="records"),
        "train_test": final_df.to_dict(orient="records"),
        "model_comparison": comparison.to_dict(orient="records"),
        "limitations": [
            "Dataset masih sintetis.",
            "Cross-validation hanya menguji generalisasi pada pola sintetis.",
            "Tidak membuktikan akurasi prediksi pada material nyata.",
            "Hasil model tidak dapat dianggap sebagai confidence eksperimen.",
        ],
    }

    with open(
        REPORT_DIR / "audit6_generalization_summary.json",
        "w",
        encoding="utf-8",
    ) as file:

        json.dump(
            summary,
            file,
            indent=4,
            ensure_ascii=False,
        )

    print("\n" + "=" * 60)
    print("AUDIT 6 COMPLETED")
    print("=" * 60)

    print("\nReports saved:")
    print(REPORT_DIR / "audit6_rf_cross_validation.csv")
    print(REPORT_DIR / "audit6_baseline_cross_validation.csv")
    print(REPORT_DIR / "audit6_train_test_comparison.csv")
    print(REPORT_DIR / "audit6_model_vs_baseline.csv")
    print(REPORT_DIR / "audit6_generalization_summary.json")

    print("\nWARNING:")
    print("Dataset masih sintetis.")
    print("Hasil audit bukan bukti validasi eksperimen material.")


if __name__ == "__main__":
    main()