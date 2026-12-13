
from pathlib import Path

import joblib
import pandas as pd
import matplotlib.pyplot as plt

from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)


# =========================================================
# SISIQ AI - Model Analysis
# Purpose: Visualisasi dan analisis hasil prediksi
# =========================================================

project_root = Path(__file__).resolve().parents[1]

data_dir = project_root / "data" / "processed"
model_dir = project_root / "models"

model_path = model_dir / "carbon_purity_rf.joblib"

output_dir = data_dir / "model_analysis"
output_dir.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------
# 1. Load model and testing data
# ---------------------------------------------------------

print("=" * 60)
print("SISIQ AI - MODEL ANALYSIS")
print("=" * 60)

model = joblib.load(model_path)

X_test = pd.read_csv(data_dir / "X_test.csv")
y_test = pd.read_csv(data_dir / "y_test.csv").squeeze()

print("\nModel and testing data loaded")


# ---------------------------------------------------------
# 2. Generate predictions
# ---------------------------------------------------------

y_pred = model.predict(X_test)

mae = mean_absolute_error(y_test, y_pred)
rmse = mean_squared_error(y_test, y_pred) ** 0.5
r2 = r2_score(y_test, y_pred)

print("\nEvaluation metrics:")
print(f"MAE  : {mae:.4f}")
print(f"RMSE : {rmse:.4f}")
print(f"R2   : {r2:.4f}")


# ---------------------------------------------------------
# 3. Actual vs Predicted Plot
# ---------------------------------------------------------

plt.figure(figsize=(8, 6))

plt.scatter(
    y_test,
    y_pred,
    alpha=0.8
)

min_value = min(y_test.min(), y_pred.min())
max_value = max(y_test.max(), y_pred.max())

plt.plot(
    [min_value, max_value],
    [min_value, max_value],
    linestyle="--"
)

plt.xlabel("Actual Carbon Purity (%)")
plt.ylabel("Predicted Carbon Purity (%)")
plt.title("SISIQ AI - Actual vs Predicted")

plt.tight_layout()

plt.savefig(
    output_dir / "actual_vs_predicted.png",
    dpi=300
)

plt.close()


# ---------------------------------------------------------
# 4. Residual Plot
# ---------------------------------------------------------

residuals = y_test - y_pred

plt.figure(figsize=(8, 6))

plt.scatter(
    y_pred,
    residuals,
    alpha=0.8
)

plt.axhline(
    y=0,
    linestyle="--"
)

plt.xlabel("Predicted Carbon Purity (%)")
plt.ylabel("Residual (Actual - Predicted)")
plt.title("SISIQ AI - Residual Plot")

plt.tight_layout()

plt.savefig(
    output_dir / "residual_plot.png",
    dpi=300
)

plt.close()


# ---------------------------------------------------------
# 5. Feature Importance
# ---------------------------------------------------------

importance = pd.DataFrame({
    "feature": X_test.columns,
    "importance": model.feature_importances_
})

importance = importance.sort_values(
    by="importance",
    ascending=False
)

importance.to_csv(
    output_dir / "feature_importance.csv",
    index=False
)

top_features = importance.head(15)

plt.figure(figsize=(10, 7))

plt.barh(
    top_features["feature"],
    top_features["importance"]
)

plt.gca().invert_yaxis()

plt.xlabel("Importance Score")
plt.ylabel("Input Features")
plt.title("SISIQ AI - Top 15 Feature Importance")

plt.tight_layout()

plt.savefig(
    output_dir / "feature_importance.png",
    dpi=300
)

plt.close()


# ---------------------------------------------------------
# 6. Save prediction analysis
# ---------------------------------------------------------

results = pd.DataFrame({
    "actual": y_test,
    "predicted": y_pred,
    "residual": residuals,
    "absolute_error": abs(residuals)
})

results.to_csv(
    output_dir / "prediction_analysis.csv",
    index=False
)


# ---------------------------------------------------------
# 7. Final report
# ---------------------------------------------------------

print("\nTop 10 features:")

print(
    importance.head(10).to_string(index=False)
)

print("\nAnalysis completed!")

print("\nOutput directory:")
print(output_dir)

print("\nGenerated files:")
print("- actual_vs_predicted.png")
print("- residual_plot.png")
print("- feature_importance.png")
print("- feature_importance.csv")
print("- prediction_analysis.csv")