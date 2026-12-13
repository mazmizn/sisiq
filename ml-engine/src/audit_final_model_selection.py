
from pathlib import Path
import json
import joblib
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

from sklearn.multioutput import MultiOutputRegressor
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
        f"{filename} tidak ditemukan."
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
assert len(X_train) == len(y_train)
assert len(X_test) == len(y_test)

CV = KFold(
    n_splits=5,
    shuffle=True,
    random_state=42
)


# =========================================================
# MODEL CANDIDATES
# =========================================================

def create_models():

    return {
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


def create_pipeline(model):
    return Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("model", model)
    ])


# =========================================================
# INDIVIDUAL MODEL CV
# =========================================================

results = []
cv_best_models = {}

for target in TARGETS:

    print(f"\nEvaluating target: {target}")

    ytr = y_train[target]
    candidates = create_models()

    target_results = []

    for model_name, model in candidates.items():

        pipeline = create_pipeline(model)

        scores = cross_validate(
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

        row = {
            "target": target,
            "model": model_name,
            "cv_mae": -scores["test_mae"].mean(),
            "cv_rmse": -scores["test_rmse"].mean(),
            "cv_r2": scores["test_r2"].mean(),
            "cv_r2_std": scores["test_r2"].std(),
            "cv_train_r2": scores["train_r2"].mean(),
            "cv_gap": (
                scores["train_r2"].mean()
                - scores["test_r2"].mean()
            )
        }

        results.append(row)
        target_results.append(row)

    # Select by CV R2, then smaller CV gap
    target_results.sort(
        key=lambda r: (r["cv_r2"], -r["cv_gap"]),
        reverse=True
    )

    best = target_results[0]

    cv_best_models[target] = {
        "model_name": best["model"],
        "cv_r2": best["cv_r2"],
        "cv_mae": best["cv_mae"],
        "cv_rmse": best["cv_rmse"],
        "cv_gap": best["cv_gap"]
    }

    print("CV Best:", best["model"])
    print("CV R2:", round(best["cv_r2"], 4))


# =========================================================
# HOLDOUT EVALUATION OF CV-SELECTED MODELS
# =========================================================

selected_models = {}
holdout_results = []

for target in TARGETS:

    model_name = cv_best_models[target]["model_name"]

    model = create_models()[model_name]
    pipeline = create_pipeline(model)

    pipeline.fit(X_train, y_train[target])

    train_pred = pipeline.predict(X_train)
    test_pred = pipeline.predict(X_test)

    holdout_results.append({
        "target": target,
        "selected_model": model_name,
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

    selected_models[target] = pipeline

    print(
        f"{target}: {model_name} | "
        f"Test R2={holdout_results[-1]['test_r2']:.4f}"
    )


# =========================================================
# MULTI-OUTPUT RANDOM FOREST BASELINE
# =========================================================

multi_model = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("model", RandomForestRegressor(
        n_estimators=200,
        max_depth=10,
        min_samples_leaf=1,
        min_samples_split=2,
        random_state=42,
        n_jobs=-1
    ))
])

multi_model.fit(X_train, y_train)

multi_train_pred = multi_model.predict(X_train)
multi_test_pred = multi_model.predict(X_test)

multi_results = []

for i, target in enumerate(TARGETS):

    multi_results.append({
        "target": target,
        "model": "MultiOutputRandomForest",
        "train_r2": r2_score(
            y_train.iloc[:, i],
            multi_train_pred[:, i]
        ),
        "test_r2": r2_score(
            y_test.iloc[:, i],
            multi_test_pred[:, i]
        ),
        "test_mae": mean_absolute_error(
            y_test.iloc[:, i],
            multi_test_pred[:, i]
        ),
        "test_rmse": np.sqrt(
            mean_squared_error(
                y_test.iloc[:, i],
                multi_test_pred[:, i]
            )
        )
    })


# =========================================================
# SAVE MODELS
# =========================================================

for target, pipeline in selected_models.items():

    filename = target + "_model.joblib"

    joblib.dump(
        pipeline,
        MODEL_DIR / filename
    )

joblib.dump(
    multi_model,
    MODEL_DIR / "multioutput_random_forest.joblib"
)


# =========================================================
# SAVE REPORTS
# =========================================================

cv_df = pd.DataFrame(results)
holdout_df = pd.DataFrame(holdout_results)
multi_df = pd.DataFrame(multi_results)

cv_df.to_csv(
    REPORT_DIR / "audit_final_model_cv.csv",
    index=False
)

holdout_df.to_csv(
    REPORT_DIR / "audit_final_model_holdout.csv",
    index=False
)

multi_df.to_csv(
    REPORT_DIR / "audit_final_model_multioutput.csv",
    index=False
)

summary = {
    "audit": "SISIQ Audit 6D",
    "selected_models": cv_best_models,
    "holdout_results": holdout_results,
    "multioutput_results": multi_results,
    "model_directory": str(MODEL_DIR),
    "warning": (
        "Models were evaluated on synthetic data only. "
        "No experimental material validation has been performed."
    )
}

with open(
    REPORT_DIR / "audit_final_model_summary.json",
    "w",
    encoding="utf-8"
) as f:
    json.dump(summary, f, indent=4, default=str)


# =========================================================
# PRINT FINAL REPORT
# =========================================================

print("\n" + "=" * 70)
print("AUDIT 6D - FINAL MODEL SELECTION")
print("=" * 70)

print("\nCV MODEL SELECTION")
print(cv_df.to_string(index=False))

print("\nSELECTED MODELS - HOLDOUT")
print(holdout_df.to_string(index=False))

print("\nMULTIOUTPUT RANDOM FOREST")
print(multi_df.to_string(index=False))

print("\nSaved reports in:", REPORT_DIR)
print("Saved models in:", MODEL_DIR)

print("\nWARNING: Synthetic data only.")