
from pathlib import Path
import json
import joblib
import pandas as pd
import numpy as np

from sklearn.model_selection import RepeatedKFold, cross_validate
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer

from sklearn.ensemble import (
    RandomForestRegressor,
    ExtraTreesRegressor,
    GradientBoostingRegressor
)

from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score
)


# =========================================================
# CONFIGURATION
# =========================================================

BASE_DIR = Path(__file__).resolve().parents[1]
REPORT_DIR = BASE_DIR / "reports"
MODEL_DIR = BASE_DIR / "models" / "final"

REPORT_DIR.mkdir(exist_ok=True)
MODEL_DIR.mkdir(parents=True, exist_ok=True)

SEARCH_DIRS = [
    BASE_DIR / "data" / "processed",
    BASE_DIR / "data",
    BASE_DIR / "artifacts",
    BASE_DIR / "reports",
]


def find_file(filename):
    for folder in SEARCH_DIRS:
        path = folder / filename

        if path.exists():
            return path

    for folder in SEARCH_DIRS:
        if folder.exists():
            matches = list(folder.rglob(filename))

            if matches:
                return matches[0]

    raise FileNotFoundError(
        f"File {filename} tidak ditemukan."
    )


X_train = pd.read_csv(find_file("X_train.csv"))
X_test = pd.read_csv(find_file("X_test.csv"))

y_train = pd.read_csv(find_file("y_train.csv"))
y_test = pd.read_csv(find_file("y_test.csv"))

for df in [X_train, X_test, y_train, y_test]:
    if "Unnamed: 0" in df.columns:
        df.drop(columns=["Unnamed: 0"], inplace=True)

TARGETS = list(y_train.columns)

assert list(y_test.columns) == TARGETS
assert list(X_train.columns) == list(X_test.columns)

print("=" * 70)
print("SISIQ AUDIT 6E - ROBUSTNESS & DEPLOYMENT VALIDATION")
print("=" * 70)

print("Train samples:", len(X_train))
print("Test samples :", len(X_test))
print("Features     :", X_train.shape[1])
print("Targets      :", TARGETS)


# =========================================================
# MODEL FACTORY
# =========================================================

def create_model(name):

    if name == "RandomForest":
        return RandomForestRegressor(
            n_estimators=200,
            max_depth=10,
            min_samples_leaf=1,
            min_samples_split=2,
            random_state=42,
            n_jobs=-1
        )

    if name == "ExtraTrees":
        return ExtraTreesRegressor(
            n_estimators=200,
            max_depth=10,
            min_samples_leaf=2,
            min_samples_split=5,
            random_state=42,
            n_jobs=-1
        )

    if name == "GradientBoosting":
        return GradientBoostingRegressor(
            n_estimators=100,
            learning_rate=0.05,
            max_depth=3,
            min_samples_leaf=2,
            random_state=42
        )

    raise ValueError(f"Unknown model: {name}")


def create_pipeline(name):

    return Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("model", create_model(name))
    ])


# =========================================================
# HYBRID MODEL CONFIGURATION
# =========================================================

HYBRID_CONFIG = {
    "carbon_purity_pct": "ExtraTrees",
    "production_yield_pct": "ExtraTrees",
    "energy_consumption_kWh_kg": "GradientBoosting",
    "residual_iron_pct": "ExtraTrees",
}


# =========================================================
# 1. REPEATED CROSS VALIDATION
# =========================================================

CV = RepeatedKFold(
    n_splits=5,
    n_repeats=3,
    random_state=42
)

cv_results = []

for target in TARGETS:

    print(f"\nRepeated CV: {target}")

    candidates = {
        "RandomForest": create_pipeline("RandomForest"),
        "HybridSelected": create_pipeline(
            HYBRID_CONFIG[target]
        )
    }

    for model_name, model in candidates.items():

        scores = cross_validate(
            model,
            X_train,
            y_train[target],
            cv=CV,
            scoring={
                "mae": "neg_mean_absolute_error",
                "rmse": "neg_root_mean_squared_error",
                "r2": "r2"
            },
            return_train_score=True,
            n_jobs=1
        )

        cv_results.append({
            "target": target,
            "model": model_name,
            "cv_mae_mean": -scores["test_mae"].mean(),
            "cv_mae_std": scores["test_mae"].std(),
            "cv_rmse_mean": -scores["test_rmse"].mean(),
            "cv_rmse_std": scores["test_rmse"].std(),
            "cv_r2_mean": scores["test_r2"].mean(),
            "cv_r2_std": scores["test_r2"].std(),
            "cv_train_r2_mean": scores["train_r2"].mean(),
            "cv_gap": (
                scores["train_r2"].mean()
                - scores["test_r2"].mean()
            )
        })


cv_df = pd.DataFrame(cv_results)

cv_df.to_csv(
    REPORT_DIR / "audit_6e_repeated_cv.csv",
    index=False
)


# =========================================================
# 2. HOLDOUT COMPARISON
# =========================================================

holdout_results = []

hybrid_models = {}

for target in TARGETS:

    # Fit selected hybrid model
    model = create_pipeline(
        HYBRID_CONFIG[target]
    )

    model.fit(X_train, y_train[target])

    hybrid_models[target] = model

    train_pred = model.predict(X_train)
    test_pred = model.predict(X_test)

    holdout_results.append({
        "target": target,
        "model": HYBRID_CONFIG[target],
        "train_r2": r2_score(
            y_train[target], train_pred
        ),
        "test_r2": r2_score(
            y_test[target], test_pred
        ),
        "train_mae": mean_absolute_error(
            y_train[target], train_pred
        ),
        "test_mae": mean_absolute_error(
            y_test[target], test_pred
        ),
        "test_rmse": np.sqrt(
            mean_squared_error(
                y_test[target], test_pred
            )
        ),
        "holdout_gap": (
            r2_score(y_train[target], train_pred)
            - r2_score(y_test[target], test_pred)
        )
    })


# Multi-output Random Forest baseline
rf = RandomForestRegressor(
    n_estimators=200,
    max_depth=10,
    min_samples_leaf=1,
    min_samples_split=2,
    random_state=42,
    n_jobs=-1
)

rf_pipeline = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("model", rf)
])

rf_pipeline.fit(X_train, y_train)

rf_test_pred = rf_pipeline.predict(X_test)

hybrid_test_pred = np.column_stack([
    hybrid_models[target].predict(X_test)
    for target in TARGETS
])

comparison_results = []

for i, target in enumerate(TARGETS):

    hybrid_pred = hybrid_test_pred[:, i]
    rf_pred = rf_test_pred[:, i]
    actual = y_test[target].to_numpy()

    comparison_results.append({
        "target": target,
        "hybrid_model": HYBRID_CONFIG[target],
        "hybrid_test_r2": r2_score(
            actual, hybrid_pred
        ),
        "rf_test_r2": r2_score(
            actual, rf_pred
        ),
        "hybrid_test_mae": mean_absolute_error(
            actual, hybrid_pred
        ),
        "rf_test_mae": mean_absolute_error(
            actual, rf_pred
        ),
        "hybrid_test_rmse": np.sqrt(
            mean_squared_error(actual, hybrid_pred)
        ),
        "rf_test_rmse": np.sqrt(
            mean_squared_error(actual, rf_pred)
        ),
    })


holdout_df = pd.DataFrame(holdout_results)
comparison_df = pd.DataFrame(comparison_results)

holdout_df.to_csv(
    REPORT_DIR / "audit_6e_hybrid_holdout.csv",
    index=False
)

comparison_df.to_csv(
    REPORT_DIR / "audit_6e_hybrid_vs_rf.csv",
    index=False
)


# =========================================================
# 3. PREDICTION ROBUSTNESS
# =========================================================

# Test repeated prediction consistency
hybrid_prediction_runs = []

for _ in range(5):

    pred = np.column_stack([
        hybrid_models[target].predict(X_test)
        for target in TARGETS
    ])

    hybrid_prediction_runs.append(pred)


prediction_std = np.std(
    np.array(hybrid_prediction_runs),
    axis=0
)

prediction_mean = np.mean(
    np.array(hybrid_prediction_runs),
    axis=0
)

prediction_consistency = {
    "max_prediction_std": float(
        prediction_std.max()
    ),
    "mean_prediction_std": float(
        prediction_std.mean()
    ),
    "all_predictions_finite": bool(
        np.isfinite(prediction_mean).all()
    ),
    "all_predictions_identical": bool(
        np.allclose(
            hybrid_prediction_runs[0],
            hybrid_prediction_runs[-1]
        )
    )
}


# =========================================================
# 4. MODEL INPUT / OUTPUT COMPATIBILITY
# =========================================================

compatibility_results = {}

for target, model in hybrid_models.items():

    predictions = model.predict(X_test)

    compatibility_results[target] = {
        "input_features": int(X_test.shape[1]),
        "output_shape": list(predictions.shape),
        "output_is_finite": bool(
            np.isfinite(predictions).all()
        ),
        "prediction_count": int(
            len(predictions)
        )
    }


# =========================================================
# 5. SAVE FINAL HYBRID MODEL BUNDLE
# =========================================================

hybrid_bundle = {
    "models": hybrid_models,
    "target_names": TARGETS,
    "feature_names": list(X_train.columns),
    "model_configuration": HYBRID_CONFIG,
    "data_source": "synthetic",
    "warning": (
        "Prototype only. No real experimental "
        "material validation has been performed."
    )
}

joblib.dump(
    hybrid_bundle,
    MODEL_DIR / "hybrid_model_bundle.joblib"
)

# Save RF baseline separately
joblib.dump(
    rf_pipeline,
    MODEL_DIR / "multioutput_random_forest.joblib"
)


# =========================================================
# 6. SUMMARY
# =========================================================

summary = {
    "audit": "SISIQ Audit 6E",
    "hybrid_configuration": HYBRID_CONFIG,
    "repeated_cv": cv_results,
    "holdout_results": holdout_results,
    "hybrid_vs_rf": comparison_results,
    "prediction_consistency": prediction_consistency,
    "compatibility": compatibility_results,
    "synthetic_data_warning": (
        "All models evaluated using synthetic data only."
    )
}

with open(
    REPORT_DIR / "audit_6e_summary.json",
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        summary,
        file,
        indent=4,
        default=str
    )


# =========================================================
# PRINT
# =========================================================

print("\n" + "=" * 70)
print("REPEATED CROSS VALIDATION")
print("=" * 70)

print(cv_df.to_string(index=False))

print("\n" + "=" * 70)
print("HYBRID HOLDOUT RESULTS")
print("=" * 70)

print(holdout_df.to_string(index=False))

print("\n" + "=" * 70)
print("HYBRID VS RANDOM FOREST")
print("=" * 70)

print(comparison_df.to_string(index=False))

print("\n" + "=" * 70)
print("PREDICTION CONSISTENCY")
print("=" * 70)

print(json.dumps(
    prediction_consistency,
    indent=4
))

print("\n" + "=" * 70)
print("COMPATIBILITY")
print("=" * 70)

print(json.dumps(
    compatibility_results,
    indent=4
))

print("\nSaved reports:", REPORT_DIR)
print("Saved model:", MODEL_DIR / "hybrid_model_bundle.joblib")

print("\nWARNING: Synthetic dataset only.")