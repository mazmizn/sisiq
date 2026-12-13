
from pathlib import Path
import json
import pandas as pd
import numpy as np

from sklearn.model_selection import KFold, cross_validate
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
# CONFIG
# =========================================================

BASE_DIR = Path(__file__).resolve().parents[1]
REPORT_DIR = BASE_DIR / "reports"
REPORT_DIR.mkdir(exist_ok=True)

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

    raise FileNotFoundError(f"{filename} tidak ditemukan.")


X_train = pd.read_csv(find_file("X_train.csv"))
X_test = pd.read_csv(find_file("X_test.csv"))

y_train = pd.read_csv(find_file("y_train.csv"))
y_test = pd.read_csv(find_file("y_test.csv"))


# Remove exported dataframe index if present
for df in [X_train, X_test, y_train, y_test]:
    if "Unnamed: 0" in df.columns:
        df.drop(columns=["Unnamed: 0"], inplace=True)


# Align target columns
TARGETS = list(y_train.columns)

assert list(y_test.columns) == TARGETS
assert len(X_train) == len(y_train)
assert len(X_test) == len(y_test)

print("=" * 70)
print("SISIQ AUDIT 6C - ROBUST MODEL VALIDATION")
print("=" * 70)

print("Train samples:", len(X_train))
print("Test samples :", len(X_test))
print("Features     :", X_train.shape[1])
print("Targets      :", TARGETS)


# =========================================================
# CROSS VALIDATION
# =========================================================

CV = KFold(
    n_splits=5,
    shuffle=True,
    random_state=42
)

MODELS = {
    "RandomForest": RandomForestRegressor(
        n_estimators=200,
        max_depth=10,
        min_samples_leaf=1,
        min_samples_split=2,
        random_state=42,
        n_jobs=-1
    ),

    "ExtraTrees": ExtraTreesRegressor(
        n_estimators=200,
        max_depth=10,
        min_samples_leaf=2,
        min_samples_split=5,
        random_state=42,
        n_jobs=-1
    ),

    "GradientBoosting": GradientBoostingRegressor(
        n_estimators=100,
        learning_rate=0.05,
        max_depth=3,
        min_samples_leaf=2,
        loss="squared_error",
        random_state=42
    )
}


results = []
holdout_predictions = {}

for model_name, base_model in MODELS.items():

    print(f"\nEvaluating model: {model_name}")

    for target in TARGETS:

        ytr = y_train[target]
        yte = y_test[target]

        pipeline = Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("model", base_model)
        ])

        cv_result = cross_validate(
            pipeline,
            X_train,
            ytr,
            cv=CV,
            scoring={
                "mae": "neg_mean_absolute_error",
                "rmse": "neg_root_mean_squared_error",
                "r2": "r2"
            },
            return_train_score=True,
            n_jobs=1
        )

        pipeline.fit(X_train, ytr)

        train_pred = pipeline.predict(X_train)
        test_pred = pipeline.predict(X_test)

        row = {
            "model": model_name,
            "target": target,

            "cv_mae_mean": -cv_result["test_mae"].mean(),
            "cv_mae_std": cv_result["test_mae"].std(),

            "cv_rmse_mean": -cv_result["test_rmse"].mean(),
            "cv_rmse_std": cv_result["test_rmse"].std(),

            "cv_r2_mean": cv_result["test_r2"].mean(),
            "cv_r2_std": cv_result["test_r2"].std(),

            "cv_train_r2_mean": cv_result["train_r2"].mean(),

            "cv_gap": (
                cv_result["train_r2"].mean()
                - cv_result["test_r2"].mean()
            ),

            "holdout_train_mae": mean_absolute_error(
                ytr, train_pred
            ),

            "holdout_test_mae": mean_absolute_error(
                yte, test_pred
            ),

            "holdout_train_r2": r2_score(
                ytr, train_pred
            ),

            "holdout_test_r2": r2_score(
                yte, test_pred
            ),

            "holdout_gap": (
                r2_score(ytr, train_pred)
                - r2_score(yte, test_pred)
            )
        }

        results.append(row)

        holdout_predictions[
            f"{model_name}_{target}"
        ] = test_pred

        print(
            f"{target}: "
            f"CV R2={row['cv_r2_mean']:.4f}, "
            f"CV MAE={row['cv_mae_mean']:.4f}, "
            f"Test R2={row['holdout_test_r2']:.4f}"
        )


# =========================================================
# SAVE RESULTS
# =========================================================

df = pd.DataFrame(results)

# Rank models per target using CV R2
df["rank_per_target"] = (
    df.groupby("target")["cv_r2_mean"]
    .rank(ascending=False, method="min")
)

df = df.sort_values(
    ["target", "rank_per_target"]
).reset_index(drop=True)

csv_path = REPORT_DIR / "audit_robust_model_validation.csv"
df.to_csv(csv_path, index=False)


# =========================================================
# BEST MODEL PER TARGET
# =========================================================

best_per_target = {}

for target in TARGETS:

    target_df = df[df["target"] == target].sort_values(
        ["cv_r2_mean", "cv_gap"],
        ascending=[False, True]
    )

    best = target_df.iloc[0]

    best_per_target[target] = {
        "model": best["model"],
        "cv_r2": float(best["cv_r2_mean"]),
        "cv_mae": float(best["cv_mae_mean"]),
        "cv_rmse": float(best["cv_rmse_mean"]),
        "cv_gap": float(best["cv_gap"]),
        "test_r2": float(best["holdout_test_r2"]),
        "test_mae": float(best["holdout_test_mae"]),
        "holdout_gap": float(best["holdout_gap"])
    }


# =========================================================
# SAVE SUMMARY
# =========================================================

summary = {
    "audit": "SISIQ Audit 6C",
    "models_tested": list(MODELS.keys()),
    "targets": TARGETS,
    "cv_method": "5-Fold KFold",
    "selection_criteria": (
        "Highest per-target CV R2, "
        "then lower CV gap"
    ),
    "best_model_per_target": best_per_target,
    "data_warning": (
        "Dataset is synthetic. "
        "This audit is not experimental material validation."
    )
}

json_path = (
    REPORT_DIR
    / "audit_robust_model_validation_summary.json"
)

with open(json_path, "w", encoding="utf-8") as file:
    json.dump(summary, file, indent=4)


# =========================================================
# PRINT REPORT
# =========================================================

print("\n" + "=" * 70)
print("MODEL COMPARISON")
print("=" * 70)

print(
    df[
        [
            "target",
            "model",
            "cv_r2_mean",
            "cv_r2_std",
            "cv_mae_mean",
            "cv_rmse_mean",
            "cv_gap",
            "holdout_test_r2",
            "holdout_test_mae",
            "holdout_gap",
            "rank_per_target"
        ]
    ].to_string(index=False)
)

print("\n" + "=" * 70)
print("BEST MODEL PER TARGET")
print("=" * 70)

print(json.dumps(best_per_target, indent=4))

print("\nSaved:")
print(csv_path)
print(json_path)

print("\nWARNING: Synthetic dataset only.")