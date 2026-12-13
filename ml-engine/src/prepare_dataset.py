
from pathlib import Path
import json

import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder


# =========================================================
# SISIQ AI - Dataset Preparation
# Target: Predict Carbon Purity
# =========================================================

project_root = Path(__file__).resolve().parents[1]

dataset_path = project_root / "data" / "raw" / "dataset.csv"
output_dir = project_root / "data" / "processed"

output_dir.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------
# 1. Load dataset
# ---------------------------------------------------------

print("=" * 60)
print("SISIQ AI - DATA PREPROCESSING")
print("=" * 60)

df = pd.read_csv(dataset_path)

print(f"\nDataset loaded: {df.shape[0]} rows, {df.shape[1]} columns")


# ---------------------------------------------------------
# 2. Define input features and target
# ---------------------------------------------------------

target_column = "carbon_purity_pct"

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
    "fish_species",
    "atmosphere",
    "demineralization_method",
    "purification_method",
]

feature_columns = numeric_features + categorical_features

X = df[feature_columns].copy()
y = df[target_column].copy()

print("\nInput features:", len(feature_columns))
print("Target:", target_column)


# ---------------------------------------------------------
# 3. Handle missing values
# ---------------------------------------------------------

# Kategori kosong diberi label Unknown.
# Ini menjaga informasi bahwa metode belum tercatat.

X[categorical_features] = (
    X[categorical_features].fillna("Unknown")
)

# Fitur numerik yang kosong diisi median.
# Dataset simulasi saat ini tidak memiliki missing
# numerik pada input, tetapi ini membuat pipeline
# lebih siap untuk dataset berikutnya.

for column in numeric_features:
    X[column] = X[column].fillna(X[column].median())


print("\nMissing values after handling:")
print(X.isnull().sum().sum())


# ---------------------------------------------------------
# 4. Split training and testing data
# ---------------------------------------------------------

# Training data: 80%
# Testing data : 20%

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    random_state=42
)

print("\nData split:")
print("Training:", X_train.shape[0], "rows")
print("Testing :", X_test.shape[0], "rows")


# ---------------------------------------------------------
# 5. Encode categorical features
# ---------------------------------------------------------

# One-Hot Encoding mengubah kategori teks menjadi
# kolom numerik. Encoder hanya belajar dari data train.

encoder = OneHotEncoder(
    handle_unknown="ignore",
    sparse_output=False
)

X_train_encoded = encoder.fit_transform(
    X_train[categorical_features]
)

X_test_encoded = encoder.transform(
    X_test[categorical_features]
)

encoded_feature_names = encoder.get_feature_names_out(
    categorical_features
)


# ---------------------------------------------------------
# 6. Combine numeric and encoded categorical features
# ---------------------------------------------------------

X_train_numeric = X_train[numeric_features].to_numpy()
X_test_numeric = X_test[numeric_features].to_numpy()

X_train_final = pd.DataFrame(
    data=[
        list(numeric_row) + list(encoded_row)
        for numeric_row, encoded_row in zip(
            X_train_numeric,
            X_train_encoded
        )
    ],
    columns=numeric_features + list(encoded_feature_names)
)

X_test_final = pd.DataFrame(
    data=[
        list(numeric_row) + list(encoded_row)
        for numeric_row, encoded_row in zip(
            X_test_numeric,
            X_test_encoded
        )
    ],
    columns=numeric_features + list(encoded_feature_names)
)


# ---------------------------------------------------------
# 7. Save prepared datasets
# ---------------------------------------------------------

X_train_final.to_csv(
    output_dir / "X_train.csv",
    index=False
)

X_test_final.to_csv(
    output_dir / "X_test.csv",
    index=False
)

y_train.to_csv(
    output_dir / "y_train.csv",
    index=False
)

y_test.to_csv(
    output_dir / "y_test.csv",
    index=False
)

# Simpan daftar fitur supaya model mengetahui
# urutan kolom input ketika digunakan kembali.

with open(
    output_dir / "feature_names.json",
    "w",
    encoding="utf-8"
) as file:
    json.dump(
        list(X_train_final.columns),
        file,
        indent=4
    )


# ---------------------------------------------------------
# 8. Final report
# ---------------------------------------------------------

print("\n" + "=" * 60)
print("PREPROCESSING COMPLETED")
print("=" * 60)

print("Training features:", X_train_final.shape)
print("Testing features :", X_test_final.shape)

print("\nOutput files:")
print("- X_train.csv")
print("- X_test.csv")
print("- y_train.csv")
print("- y_test.csv")
print("- feature_names.json")

print("\nAll files saved to:")
print(output_dir)