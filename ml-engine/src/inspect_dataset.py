
from pathlib import Path

import pandas as pd


# =========================================================
# SISIQ AI - Dataset Inspection
# Purpose: Memeriksa kualitas dataset sebelum ML
# =========================================================

# Menentukan lokasi project dan dataset
project_root = Path(__file__).resolve().parents[1]

dataset_path = (
    project_root
    / "data"
    / "raw"
    / "dataset.csv"
)

output_dir = (
    project_root
    / "data"
    / "processed"
)

output_dir.mkdir(
    parents=True,
    exist_ok=True
)


# ---------------------------------------------------------
# 1. Load dataset
# ---------------------------------------------------------

print("=" * 60)
print("SISIQ AI - DATASET INSPECTION")
print("=" * 60)

if not dataset_path.exists():
    raise FileNotFoundError(
        f"Dataset tidak ditemukan: {dataset_path}"
    )

df = pd.read_csv(dataset_path)

print("\n[1] DATASET INFORMATION")
print("-" * 60)

print(f"Jumlah baris  : {df.shape[0]}")
print(f"Jumlah kolom  : {df.shape[1]}")
print(f"Total data    : {df.size}")


# ---------------------------------------------------------
# 2. Check data types
# ---------------------------------------------------------

print("\n[2] DATA TYPES")
print("-" * 60)

print(df.dtypes)

df.dtypes.astype(str).to_csv(
    output_dir / "data_types.csv",
    header=["data_type"]
)


# ---------------------------------------------------------
# 3. Check missing values
# ---------------------------------------------------------

print("\n[3] MISSING VALUES")
print("-" * 60)

missing_values = df.isnull().sum()

missing_report = pd.DataFrame({
    "column": missing_values.index,
    "missing_count": missing_values.values,
    "missing_percentage": (
        missing_values.values / len(df) * 100
    )
})

print(missing_report.to_string(index=False))

missing_report.to_csv(
    output_dir / "missing_values_report.csv",
    index=False
)


# ---------------------------------------------------------
# 4. Check duplicate records
# ---------------------------------------------------------

print("\n[4] DUPLICATE RECORDS")
print("-" * 60)

duplicate_rows = df.duplicated().sum()

duplicate_ids = df["record_id"].duplicated().sum()

print(f"Duplikasi seluruh baris : {duplicate_rows}")
print(f"Duplikasi record_id     : {duplicate_ids}")


# ---------------------------------------------------------
# 5. Check numeric statistics
# ---------------------------------------------------------

print("\n[5] NUMERIC STATISTICS")
print("-" * 60)

numeric_df = df.select_dtypes(
    include="number"
)

numeric_stats = numeric_df.describe().T

print(numeric_stats)

numeric_stats.to_csv(
    output_dir / "numeric_statistics.csv"
)


# ---------------------------------------------------------
# 6. Check suspicious numeric values
# ---------------------------------------------------------

print("\n[6] SUSPICIOUS NUMERIC VALUES")
print("-" * 60)

# Batas pemeriksaan sederhana untuk kolom persentase.
# Ini hanya pemeriksaan teknis, bukan validasi ilmiah.

percentage_columns = [
    "precursor_moisture_pct",
    "precursor_ash_pct",
    "precursor_mineral_pct",
    "precursor_organic_pct",
    "carbon_purity_pct",
    "final_ash_pct",
    "residual_iron_pct",
    "production_yield_pct",
]

for column in percentage_columns:
    if column not in df.columns:
        print(f"[WARNING] Kolom tidak ditemukan: {column}")
        continue

    invalid_values = df[
        (df[column] < 0) |
        (df[column] > 100)
    ]

    print(
        f"{column}: "
        f"{len(invalid_values)} nilai di luar 0-100"
    )


# ---------------------------------------------------------
# 7. Check categorical values
# ---------------------------------------------------------

print("\n[7] CATEGORICAL VALUES")
print("-" * 60)

categorical_df = df.select_dtypes(
    include=["object", "str", "category"]
)

for column in categorical_df.columns:
    print(f"\n{column}")
    print(df[column].value_counts(dropna=False))


# ---------------------------------------------------------
# 8. Correlation analysis
# ---------------------------------------------------------

print("\n[8] NUMERIC CORRELATION")
print("-" * 60)

correlation = numeric_df.corr()

print(correlation.round(2))

correlation.to_csv(
    output_dir / "correlation_matrix.csv"
)


# ---------------------------------------------------------
# 9. Synthetic data check
# ---------------------------------------------------------

print("\n[9] DATA SOURCE CHECK")
print("-" * 60)

if "data_source" in df.columns:
    print(df["data_source"].value_counts())

    if (df["data_source"] == "simulated").all():
        print(
            "\nDataset ini sepenuhnya sintetis. "
            "Belum layak digunakan untuk klaim "
            "akurasi ilmiah atau validasi material."
        )


# ---------------------------------------------------------
# 10. Final report
# ---------------------------------------------------------

print("\n[10] FINAL REPORT")
print("-" * 60)

print(f"Missing values total : {df.isnull().sum().sum()}")
print(f"Duplicate rows       : {duplicate_rows}")
print(f"Duplicate record IDs : {duplicate_ids}")

if missing_values.sum() == 0 and duplicate_rows == 0 and duplicate_ids == 0:
    print("\nStatus: Pemeriksaan dasar berhasil.")
else:
    print("\nStatus: Ada temuan yang perlu ditinjau.")

print("\nLaporan disimpan di:")
print(output_dir)

print("\nInspection selesai!")
