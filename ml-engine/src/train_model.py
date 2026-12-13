
from pathlib import Path
import json

import joblib
import pandas as pd

from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)
from sklearn.model_selection import cross_validate


# =========================================================
# SISIQ AI - RANDOM FOREST MULTI-OUTPUT REGRESSION
# Version: 2.0
# Dataset: Synthetic Prototype
# =========================================================

project_root = Path(__file__).resolve().parents[1]

data_dir = project_root / "data" / "processed"
model_dir = project_root / "models"

model_dir.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------
# 1. DEFINE TARGETS
# ---------------------------------------------------------

target_columns = [
    "carbon_purity_pct",
    "production_yield_pct",
    "energy_consumption_kWh_kg",
    "residual_iron_pct",
]


# ---------------------------------------------------------
# 2. LOAD PREPARED DATASETS
# ---------------------------------------------------------

print("=" * 60)
print("SISIQ AI - MULTI-OUTPUT MODEL TRAINING V2")
print("=" * 60)

required_files = [
    "X_train.csv",
    "X_test.csv",
    "y_train.csv",
    "y_test.csv",
    "feature_names.json",
    "target_names.json",
]

for filename in required_files:
    file_path = data_dir / filename

    if not file_path.exists():
        raise FileNotFoundError(
            f"File preprocessing tidak ditemukan: {file_path}"
        )

X_train = pd.read_csv(data_dir / "X_train.csv")
X_test = pd.read_csv(data_dir / "X_test.csv")

Y_train = pd.read_csv(data_dir / "y_train.csv")
Y_test = pd.read_csv(data_dir / "y_test.csv")

with open(
    data_dir / "target_names.json",
    "r",
    encoding="utf-8",
) as file:
    saved_target_names = json.load(file)

with open(
    data_dir / "feature_names.json",
    "r",
    encoding="utf-8",
) as file:
    saved_feature_names = json.load(file)


print("\nDataset loaded")
print("Training samples:", len(X_train))
print("Testing samples :", len(X_test))
print("Features        :", X_train.shape[1])
print("Targets         :", Y_train.shape[1])


# ---------------------------------------------------------
# 3. VALIDATE DATASET CONSISTENCY
# ---------------------------------------------------------

if list(X_train.columns) != list(X_test.columns):
    raise ValueError(
        "Training dan testing feature columns tidak cocok."
    )

if list(X_train.columns) != saved_feature_names:
    raise ValueError(
        "Feature names tidak sesuai dengan preprocessing."
    )

if list(Y_train.columns) != target_columns:
    raise ValueError(
        "Training target columns tidak sesuai."
    )

if list(Y_test.columns) != target_columns:
    raise ValueError(
        "Testing target columns tidak sesuai."
    )

if saved_target_names != target_columns:
    raise ValueError(
        "Target names tidak sesuai dengan konfigurasi model."
    )

if len(X_train) != len(Y_train):
    raise ValueError(
        "Jumlah training features dan targets tidak cocok."
    )

if len(X_test) != len(Y_test):
    raise ValueError(
        "Jumlah testing features dan targets tidak cocok."
    )

if X_train.isnull().any().any():
    raise ValueError(
        "Training features mengandung missing values."
    )

if X_test.isnull().any().any():
    raise ValueError(
        "Testing features mengandung missing values."
    )

if Y_train.isnull().any().any():
    raise ValueError(
        "Training targets mengandung missing values."
    )

if Y_test.isnull().any().any():
    raise ValueError(
        "Testing targets mengandung missing values."
    )

if len(X_train) < 5:
    raise ValueError(
        "Training samples tidak cukup untuk 5-fold CV."
    )

print("\nDataset validation passed.")


# ---------------------------------------------------------
# 4. CREATE RANDOM FOREST MODEL
# ---------------------------------------------------------

model = RandomForestRegressor(
    n_estimators=200,
    max_depth=10,
    min_samples_split=2,
    min_samples_leaf=1,
    random_state=42,
    n_jobs=-1,
)


# ---------------------------------------------------------
# 5. CROSS-VALIDATION PER TARGET
# ---------------------------------------------------------

print("\nRunning 5-fold cross-validation per target...")

cv_metrics = {}

for target in target_columns:

    print(f"\nEvaluating target: {target}")

    cv_results = cross_validate(
        model,
        X_train,
        Y_train[target],
        cv=5,
        scoring={
            "mae": "neg_mean_absolute_error",
            "rmse": "neg_root_mean_squared_error",
            "r2": "r2",
        },
        n_jobs=-1,
    )

    target_cv_mae = -cv_results["test_mae"].mean()
    target_cv_rmse = -cv_results["test_rmse"].mean()
    target_cv_r2 = cv_results["test_r2"].mean()

    cv_metrics[target] = {
        "MAE": float(target_cv_mae),
        "RMSE": float(target_cv_rmse),
        "R2": float(target_cv_r2),
    }

    print(f"CV MAE  : {target_cv_mae:.4f}")
    print(f"CV RMSE : {target_cv_rmse:.4f}")
    print(f"CV R2   : {target_cv_r2:.4f}")


# ---------------------------------------------------------
# 6. TRAIN FINAL MULTI-OUTPUT MODEL
# ---------------------------------------------------------

print("\nTraining final multi-output model...")

model.fit(
    X_train,
    Y_train,
)

print("Training completed!")


# ---------------------------------------------------------
# 7. PREDICT TRAINING AND TESTING DATA
# ---------------------------------------------------------

Y_train_pred = pd.DataFrame(
    model.predict(X_train),
    columns=target_columns,
    index=Y_train.index,
)

Y_test_pred = pd.DataFrame(
    model.predict(X_test),
    columns=target_columns,
    index=Y_test.index,
)


# ---------------------------------------------------------
# 8. EVALUATE MODEL PER TARGET
# ---------------------------------------------------------

training_metrics = {}
testing_metrics = {}

print("\n" + "=" * 60)
print("MODEL EVALUATION PER TARGET")
print("=" * 60)

for target in target_columns:

    # Training evaluation
    train_mae = mean_absolute_error(
        Y_train[target],
        Y_train_pred[target],
    )

    train_rmse = mean_squared_error(
        Y_train[target],
        Y_train_pred[target],
    ) ** 0.5

    train_r2 = r2_score(
        Y_train[target],
        Y_train_pred[target],
    )

    training_metrics[target] = {
        "MAE": float(train_mae),
        "RMSE": float(train_rmse),
        "R2": float(train_r2),
    }

    # Testing evaluation
    test_mae = mean_absolute_error(
        Y_test[target],
        Y_test_pred[target],
    )

    test_rmse = mean_squared_error(
        Y_test[target],
        Y_test_pred[target],
    ) ** 0.5

    test_r2 = r2_score(
        Y_test[target],
        Y_test_pred[target],
    )

    testing_metrics[target] = {
        "MAE": float(test_mae),
        "RMSE": float(test_rmse),
        "R2": float(test_r2),
    }

    print(f"\nTARGET: {target}")

    print("\nTraining:")
    print(f"MAE  : {train_mae:.4f}")
    print(f"RMSE : {train_rmse:.4f}")
    print(f"R2   : {train_r2:.4f}")

    print("\nTesting:")
    print(f"MAE  : {test_mae:.4f}")
    print(f"RMSE : {test_rmse:.4f}")
    print(f"R2   : {test_r2:.4f}")

    print("\nCross-validation:")
    print(f"MAE  : {cv_metrics[target]['MAE']:.4f}")
    print(f"RMSE : {cv_metrics[target]['RMSE']:.4f}")
    print(f"R2   : {cv_metrics[target]['R2']:.4f}")


# ---------------------------------------------------------
# 9. SAVE ACTUAL VS PREDICTED RESULTS
# ---------------------------------------------------------

comparison = pd.DataFrame(index=Y_test.index)

for target in target_columns:

    comparison[f"actual_{target}"] = Y_test[target]

    comparison[f"predicted_{target}"] = (
        Y_test_pred[target]
    )

    comparison[f"absolute_error_{target}"] = (
        Y_test[target] - Y_test_pred[target]
    ).abs()

comparison.to_csv(
    data_dir / "prediction_results.csv",
    index=False,
)

print("\nPrediction comparison:")
print(comparison.head(10))


# ---------------------------------------------------------
# 10. SAVE FINAL MODEL
# ---------------------------------------------------------

model_path = (
    model_dir / "carbon_purity_rf.joblib"
)

joblib.dump(
    model,
    model_path,
)

print("\nMulti-output model saved to:")
print(model_path)


# ---------------------------------------------------------
# 11. SAVE EVALUATION METRICS
# ---------------------------------------------------------

metrics = {
    "model": "RandomForestRegressor",
    "model_type": "multi_output_regression",
    "targets": target_columns,
    "training_samples": len(X_train),
    "testing_samples": len(X_test),
    "feature_count": X_train.shape[1],
    "target_count": len(target_columns),

    "training_metrics": training_metrics,
    "testing_metrics": testing_metrics,

    "cross_validation_metrics": {
        "folds": 5,
        "per_target": cv_metrics,
    },

    "dataset_type": "synthetic",
    "data_status": "synthetic_prototype",
    "scientific_validation": False,
}

metrics_path = (
    model_dir / "evaluation_metrics.json"
)

with open(
    metrics_path,
    "w",
    encoding="utf-8",
) as file:
    json.dump(
        metrics,
        file,
        indent=4,
    )


print("\nMetrics saved to:")
print(metrics_path)


# ---------------------------------------------------------
# 12. FINAL REPORT
# ---------------------------------------------------------

print("\n" + "=" * 60)
print("SISIQ AI MULTI-OUTPUT TRAINING COMPLETED")
print("=" * 60)

print("Model type: Multi-Output Random Forest")
print("Features  :", X_train.shape[1])
print("Targets   :", len(target_columns))

for target in target_columns:
    print(f"- {target}")

print("\nSaved files:")
print("- models/carbon_purity_rf.joblib")
print("- models/evaluation_metrics.json")
print("- data/processed/prediction_results.csv")

print("\nDataset status: Synthetic prototype")
print("Scientific validation: Not validated experimentally")