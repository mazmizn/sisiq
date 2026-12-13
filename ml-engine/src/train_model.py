
from pathlib import Path

import joblib
import pandas as pd

from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)


# =========================================================
# SISIQ AI - Random Forest Regression
# Target: Predict Carbon Purity
# =========================================================

project_root = Path(__file__).resolve().parents[1]

data_dir = project_root / "data" / "processed"
model_dir = project_root / "models"

model_dir.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------
# 1. Load prepared datasets
# ---------------------------------------------------------

print("=" * 60)
print("SISIQ AI - MODEL TRAINING")
print("=" * 60)

X_train = pd.read_csv(data_dir / "X_train.csv")
X_test = pd.read_csv(data_dir / "X_test.csv")

y_train = pd.read_csv(data_dir / "y_train.csv").squeeze()
y_test = pd.read_csv(data_dir / "y_test.csv").squeeze()

print("\nDataset loaded")
print("Training samples:", len(X_train))
print("Testing samples :", len(X_test))
print("Features        :", X_train.shape[1])


# ---------------------------------------------------------
# 2. Create Random Forest model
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
# 3. Train model
# ---------------------------------------------------------

print("\nTraining model...")

model.fit(
    X_train,
    y_train
)

print("Training completed!")


# ---------------------------------------------------------
# 4. Predict test data
# ---------------------------------------------------------

y_pred = model.predict(X_test)


# ---------------------------------------------------------
# 5. Evaluate model
# ---------------------------------------------------------

mae = mean_absolute_error(
    y_test,
    y_pred
)

rmse = mean_squared_error(
    y_test,
    y_pred
) ** 0.5

r2 = r2_score(
    y_test,
    y_pred
)


print("\n" + "=" * 60)
print("MODEL EVALUATION")
print("=" * 60)

print(f"MAE  : {mae:.4f}")
print(f"RMSE : {rmse:.4f}")
print(f"R²   : {r2:.4f}")


# ---------------------------------------------------------
# 6. Compare actual and predicted values
# ---------------------------------------------------------

comparison = pd.DataFrame({
    "actual_carbon_purity": y_test.values,
    "predicted_carbon_purity": y_pred,
})

comparison["absolute_error"] = (
    comparison["actual_carbon_purity"]
    - comparison["predicted_carbon_purity"]
).abs()

comparison.to_csv(
    data_dir / "prediction_results.csv",
    index=False
)

print("\nPrediction comparison:")
print(comparison.head(10))


# ---------------------------------------------------------
# 7. Save trained model
# ---------------------------------------------------------

model_path = model_dir / "carbon_purity_rf.joblib"

joblib.dump(
    model,
    model_path
)

print("\nModel saved to:")
print(model_path)


# ---------------------------------------------------------
# 8. Save evaluation metrics
# ---------------------------------------------------------

metrics = {
    "model": "RandomForestRegressor",
    "target": "carbon_purity_pct",
    "training_samples": len(X_train),
    "testing_samples": len(X_test),
    "feature_count": X_train.shape[1],
    "MAE": float(mae),
    "RMSE": float(rmse),
    "R2": float(r2),
    "dataset_type": "synthetic",
}

metrics_path = model_dir / "evaluation_metrics.json"

import json

with open(
    metrics_path,
    "w",
    encoding="utf-8"
) as file:
    json.dump(
        metrics,
        file,
        indent=4
    )


print("\nMetrics saved to:")
print(metrics_path)

print("\nSISIQ AI training pipeline completed!")
