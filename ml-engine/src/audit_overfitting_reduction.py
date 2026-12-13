
from pathlib import Path
import json
import pandas as pd
import numpy as np

from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import KFold, cross_validate
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


# =========================================================
# CONFIGURATION
# =========================================================

BASE_DIR = Path(__file__).resolve().parents[1]
REPORT_DIR = BASE_DIR / "reports"
REPORT_DIR.mkdir(exist_ok=True)

# Cari otomatis dataset hasil preprocessing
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

    # Pencarian rekursif
    for folder in SEARCH_DIRS:
        if folder.exists():
            matches = list(folder.rglob(filename))
            if matches:
                return matches[0]

    raise FileNotFoundError(
        f"{filename} tidak ditemukan. "
        "Pastikan dataset preprocessing tersedia."
    )


X_train = pd.read_csv(find_file("X_train.csv"))
X_test = pd.read_csv(find_file("X_test.csv"))

y_train = pd.read_csv(find_file("y_train.csv"))
y_test = pd.read_csv(find_file("y_test.csv"))

if "Unnamed: 0" in X_train.columns:
    X_train = X_train.drop(columns=["Unnamed: 0"])

if "Unnamed: 0" in X_test.columns:
    X_test = X_test.drop(columns=["Unnamed: 0"])

if "Unnamed: 0" in y_train.columns:
    y_train = y_train.drop(columns=["Unnamed: 0"])

if "Unnamed: 0" in y_test.columns:
    y_test = y_test.drop(columns=["Unnamed: 0"])

TARGETS = list(y_train.columns)

print("=" * 70)
print("SISIQ AUDIT 6B - OVERFITTING REDUCTION & MODEL SELECTION")
print("=" * 70)

print(f"Train samples : {len(X_train)}")
print(f"Test samples  : {len(X_test)}")
print(f"Features      : {X_train.shape[1]}")
print(f"Targets       : {TARGETS}")


# =========================================================
# MODEL CONFIGURATIONS
# =========================================================

DEPTHS = [3, 5, 7, 10, None]
LEAVES = [1, 2, 4]
SPLITS = [2, 5, 10]

CONFIGS = []

for depth in DEPTHS:
    for leaf in LEAVES:
        for split in SPLITS:
            CONFIGS.append({
                "max_depth": depth,
                "min_samples_leaf": leaf,
                "min_samples_split": split,
            })

CV = KFold(
    n_splits=5,
    shuffle=True,
    random_state=42
)


# =========================================================
# EVALUATION
# =========================================================

results = []

for index, config in enumerate(CONFIGS, start=1):

    print(f"\nEvaluating {index}/{len(CONFIGS)}: {config}")

    model = RandomForestRegressor(
        n_estimators=200,
        max_depth=config["max_depth"],
        min_samples_leaf=config["min_samples_leaf"],
        min_samples_split=config["min_samples_split"],
        random_state=42,
        n_jobs=-1
    )

    # Cross-validation pada training set
    cv_result = cross_validate(
        model,
        X_train,
        y_train,
        cv=CV,
        scoring={
            "mae": "neg_mean_absolute_error",
            "rmse": "neg_root_mean_squared_error",
            "r2": "r2"
        },
        n_jobs=1,
        return_train_score=True
    )

    cv_mae = -cv_result["test_mae"].mean()
    cv_rmse = -cv_result["test_rmse"].mean()
    cv_r2 = cv_result["test_r2"].mean()

    cv_train_r2 = cv_result["train_r2"].mean()
    cv_gap = cv_train_r2 - cv_r2

    # Fit model untuk holdout evaluation
    model.fit(X_train, y_train)

    train_pred = model.predict(X_train)
    test_pred = model.predict(X_test)

    train_r2 = r2_score(y_train, train_pred, multioutput="uniform_average")
    test_r2 = r2_score(y_test, test_pred, multioutput="uniform_average")

    train_mae = mean_absolute_error(y_train, train_pred)
    test_mae = mean_absolute_error(y_test, test_pred)

    row = {
        **config,
        "cv_mae": cv_mae,
        "cv_rmse": cv_rmse,
        "cv_r2": cv_r2,
        "cv_train_r2": cv_train_r2,
        "cv_gap": cv_gap,
        "train_r2": train_r2,
        "test_r2": test_r2,
        "train_mae": train_mae,
        "test_mae": test_mae,
        "holdout_gap": train_r2 - test_r2,
    }

    # Evaluasi masing-masing target
    for i, target in enumerate(TARGETS):
        row[f"{target}_cv_r2"] = cv_result["test_r2"].mean()

        row[f"{target}_train_r2"] = r2_score(
            y_train.iloc[:, i],
            train_pred[:, i]
        )

        row[f"{target}_test_r2"] = r2_score(
            y_test.iloc[:, i],
            test_pred[:, i]
        )

        row[f"{target}_test_mae"] = mean_absolute_error(
            y_test.iloc[:, i],
            test_pred[:, i]
        )

    results.append(row)


# =========================================================
# SAVE & RANK
# =========================================================

df = pd.DataFrame(results)

# Utamakan CV R2, lalu gap CV yang lebih kecil
df = df.sort_values(
    by=["cv_r2", "cv_gap"],
    ascending=[False, True]
).reset_index(drop=True)

df.insert(0, "rank", range(1, len(df) + 1))

output_path = REPORT_DIR / "audit_overfitting_reduction.csv"
df.to_csv(output_path, index=False)

best = df.iloc[0].to_dict()

summary = {
    "audit": "SISIQ Audit 6B",
    "configurations_tested": len(CONFIGS),
    "cv_method": "5-Fold KFold",
    "selection_criteria": "Highest CV R2, then lowest CV gap",
    "best_model": best,
    "synthetic_data_warning": (
        "All evaluations use synthetic data. "
        "Results are not experimental material validation."
    )
}

json_path = REPORT_DIR / "audit_overfitting_reduction_summary.json"

with open(json_path, "w", encoding="utf-8") as file:
    json.dump(summary, file, indent=4, default=str)


# =========================================================
# PRINT SUMMARY
# =========================================================

print("\n" + "=" * 70)
print("TOP 10 CONFIGURATIONS")
print("=" * 70)

print(
    df[
        [
            "rank",
            "max_depth",
            "min_samples_leaf",
            "min_samples_split",
            "cv_mae",
            "cv_rmse",
            "cv_r2",
            "cv_gap",
            "test_r2",
            "holdout_gap"
        ]
    ].head(10).to_string(index=False)
)

print("\n" + "=" * 70)
print("BEST MODEL")
print("=" * 70)

for key, value in best.items():
    print(f"{key}: {value}")

print("\nSaved reports:")
print(output_path)
print(json_path)

print("\nWARNING: Dataset is synthetic.")
print("Model performance is not real-world experimental validation.")