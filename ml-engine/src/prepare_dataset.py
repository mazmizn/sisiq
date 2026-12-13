
from pathlib import Path
import json
import joblib

import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder


# =========================================================
# SISIQ AI - DATASET PREPARATION
# Version: 2.0
# Target: Multi-Output Regression
# =========================================================

project_root = Path(__file__).resolve().parents[1]

dataset_path = project_root / "data" / "raw" / "dataset.csv"
output_dir = project_root / "data" / "processed"

output_dir.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------
# 1. LOAD DATASET
# ---------------------------------------------------------

print("=" * 60)
print("SISIQ AI - DATA PREPROCESSING V2")
print("=" * 60)

if not dataset_path.exists():
    raise FileNotFoundError(
        f"Dataset tidak ditemukan: {dataset_path}"
    )

df = pd.read_csv(dataset_path)

print(
    f"\nDataset loaded: {df.shape[0]} rows, "
    f"{df.shape[1]} columns"
)


# ---------------------------------------------------------
# 2. DEFINE FEATURES AND MULTIPLE TARGETS
# ---------------------------------------------------------

target_columns = [
    "carbon_purity_pct",
    "production_yield_pct",
    "energy_consumption_kWh_kg",
    "residual_iron_pct",
]

numeric_features = [
    "precursor_moisture_pct",
    "precursor_ash_pct",
    "precursor_mineral_pct",
    "precursor_organic_pct",
    "precarbonization_temp_C",
    "precarbonization_time_min",
    "graphitization_temp_C",
    "graphitization_time_min",
    "heating_rate_C_min",
    "iron_catalyst_ratio_pct",
]

categorical_features = [
    "atmosphere",
    "demineralization_method",
    "purification_method",
]

feature_columns = (
    numeric_features + categorical_features
)


# ---------------------------------------------------------
# 3. VALIDATE REQUIRED COLUMNS
# ---------------------------------------------------------

required_columns = (
    feature_columns + target_columns
)

missing_columns = [
    column
    for column in required_columns
    if column not in df.columns
]

if missing_columns:
    raise ValueError(
        f"Kolom dataset tidak lengkap: {missing_columns}"
    )

print("\nInput features:", len(feature_columns))
print("Target outputs:", len(target_columns))

print("\nTarget variables:")
for target in target_columns:
    print(f"- {target}")


# ---------------------------------------------------------
# 4. PREPARE X AND Y
# ---------------------------------------------------------

X = df[feature_columns].copy()
Y = df[target_columns].copy()


# ---------------------------------------------------------
# 5. HANDLE CATEGORICAL MISSING VALUES
# ---------------------------------------------------------

X[categorical_features] = (
    X[categorical_features].fillna("Unknown")
)


# ---------------------------------------------------------
# 6. VALIDATE TARGET VALUES
# ---------------------------------------------------------

Y = Y.apply(
    pd.to_numeric,
    errors="coerce",
)

if Y.isnull().any().any():
    raise ValueError(
        "Target dataset mengandung missing atau "
        "nilai non-numerik. Periksa dataset."
    )

print("\nTarget validation passed.")


# ---------------------------------------------------------
# 7. SPLIT TRAINING AND TESTING DATA
# ---------------------------------------------------------

X_train, X_test, Y_train, Y_test = train_test_split(
    X,
    Y,
    test_size=0.2,
    random_state=42,
)

print("\nData split:")
print("Training:", X_train.shape[0], "rows")
print("Testing :", X_test.shape[0], "rows")


# ---------------------------------------------------------
# 8. HANDLE NUMERIC MISSING VALUES
# Fit median using training data only
# ---------------------------------------------------------

numeric_medians = X_train[numeric_features].median()

X_train[numeric_features] = (
    X_train[numeric_features].fillna(
        numeric_medians
    )
)

X_test[numeric_features] = (
    X_test[numeric_features].fillna(
        numeric_medians
    )
)

print("\nMissing values after handling:")
print("Training:", X_train.isnull().sum().sum())
print("Testing :", X_test.isnull().sum().sum())


# ---------------------------------------------------------
# 9. ENCODE CATEGORICAL FEATURES
# ---------------------------------------------------------

encoder = OneHotEncoder(
    handle_unknown="ignore",
    sparse_output=False,
)

X_train_encoded = encoder.fit_transform(
    X_train[categorical_features]
)

X_test_encoded = encoder.transform(
    X_test[categorical_features]
)

encoded_feature_names = (
    encoder.get_feature_names_out(
        categorical_features
    )
)


# ---------------------------------------------------------
# 10. COMBINE NUMERIC AND ENCODED FEATURES
# ---------------------------------------------------------

X_train_numeric_df = pd.DataFrame(
    X_train[numeric_features].to_numpy(),
    columns=numeric_features,
    index=X_train.index,
)

X_test_numeric_df = pd.DataFrame(
    X_test[numeric_features].to_numpy(),
    columns=numeric_features,
    index=X_test.index,
)

X_train_encoded_df = pd.DataFrame(
    X_train_encoded,
    columns=encoded_feature_names,
    index=X_train.index,
)

X_test_encoded_df = pd.DataFrame(
    X_test_encoded,
    columns=encoded_feature_names,
    index=X_test.index,
)

X_train_final = pd.concat(
    [
        X_train_numeric_df,
        X_train_encoded_df,
    ],
    axis=1,
)

X_test_final = pd.concat(
    [
        X_test_numeric_df,
        X_test_encoded_df,
    ],
    axis=1,
)


# ---------------------------------------------------------
# 11. VALIDATE FEATURE CONSISTENCY
# ---------------------------------------------------------

if list(X_train_final.columns) != list(
    X_test_final.columns
):
    raise ValueError(
        "Training dan testing feature columns tidak cocok."
    )

if X_train_final.isnull().any().any():
    raise ValueError(
        "Training features masih mengandung missing values."
    )

if X_test_final.isnull().any().any():
    raise ValueError(
        "Testing features masih mengandung missing values."
    )

if Y_train.isnull().any().any():
    raise ValueError(
        "Training targets masih mengandung missing values."
    )

if Y_test.isnull().any().any():
    raise ValueError(
        "Testing targets masih mengandung missing values."
    )

print("\nFeature validation passed.")
print("Target validation passed.")


# ---------------------------------------------------------
# 12. SAVE PREPARED DATASETS
# ---------------------------------------------------------

X_train_final.to_csv(
    output_dir / "X_train.csv",
    index=False,
)

X_test_final.to_csv(
    output_dir / "X_test.csv",
    index=False,
)

Y_train.to_csv(
    output_dir / "y_train.csv",
    index=False,
)

Y_test.to_csv(
    output_dir / "y_test.csv",
    index=False,
)


# ---------------------------------------------------------
# 13. SAVE FEATURE AND TARGET NAMES
# ---------------------------------------------------------

with open(
    output_dir / "feature_names.json",
    "w",
    encoding="utf-8",
) as file:
    json.dump(
        list(X_train_final.columns),
        file,
        indent=4,
    )

with open(
    output_dir / "target_names.json",
    "w",
    encoding="utf-8",
) as file:
    json.dump(
        target_columns,
        file,
        indent=4,
    )


# ---------------------------------------------------------
# 14. SAVE ENCODER
# ---------------------------------------------------------

encoder_path = (
    output_dir / "categorical_encoder.joblib"
)

joblib.dump(
    encoder,
    encoder_path,
)

print("\nEncoder saved to:")
print(encoder_path)


# ---------------------------------------------------------
# 15. FINAL REPORT
# ---------------------------------------------------------

print("\n" + "=" * 60)
print("PREPROCESSING V2 COMPLETED")
print("=" * 60)

print("Training features:", X_train_final.shape)
print("Testing features :", X_test_final.shape)

print("\nTraining targets:", Y_train.shape)
print("Testing targets :", Y_test.shape)

print("\nOutput files:")
print("- X_train.csv")
print("- X_test.csv")
print("- y_train.csv")
print("- y_test.csv")
print("- feature_names.json")
print("- target_names.json")
print("- categorical_encoder.joblib")

print("\nAll files saved to:")
print(output_dir)