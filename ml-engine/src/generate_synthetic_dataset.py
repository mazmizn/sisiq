
from pathlib import Path

import numpy as np
import pandas as pd


# =========================================================
# SISIQ AI - Synthetic Dataset Generator
# Version: 2.0
# Purpose: Multi-objective ML prototype testing
# =========================================================

SEED = 42
N_RECORDS = 100

rng = np.random.default_rng(SEED)


# ---------------------------------------------------------
# 1. GENERATE INPUT VARIABLES
# ---------------------------------------------------------

fish_species = rng.choice(
    ["Nila", "Lele", "Gurame", "Patin"],
    size=N_RECORDS,
)

precursor_moisture = rng.uniform(3, 15, N_RECORDS)

precursor_ash = rng.uniform(5, 25, N_RECORDS)

# Pastikan komposisi mineral tidak membuat organic negatif.
precursor_mineral = np.array([
    rng.uniform(5, min(25, 95 - ash))
    for ash in precursor_ash
])

precursor_organic = (
    100 - precursor_ash - precursor_mineral
)

precarbonization_temp = rng.uniform(
    300, 600, N_RECORDS
)

precarbonization_time = rng.uniform(
    30, 120, N_RECORDS
)

graphitization_temp = rng.uniform(
    700, 1100, N_RECORDS
)

graphitization_time = rng.uniform(
    30, 180, N_RECORDS
)

heating_rate = rng.uniform(
    2, 10, N_RECORDS
)

iron_catalyst_ratio = rng.uniform(
    1, 15, N_RECORDS
)

atmosphere = rng.choice(
    ["Nitrogen", "Argon"],
    size=N_RECORDS,
)

demineralization_method = rng.choice(
    ["Acid", "Water", "None"],
    size=N_RECORDS,
)

purification_method = rng.choice(
    ["Acid_Washing", "Water_Washing", "None"],
    size=N_RECORDS,
)


# ---------------------------------------------------------
# 2. NORMALIZED PROCESS FACTORS
# ---------------------------------------------------------

temp_factor = (
    graphitization_temp - 700
) / 400

time_factor = (
    graphitization_time - 30
) / 150

catalyst_factor = (
    iron_catalyst_ratio - 1
) / 14

heating_factor = (
    heating_rate - 2
) / 8

moisture_factor = (
    precursor_moisture - 3
) / 12

ash_factor = (
    precursor_ash - 5
) / 20


# ---------------------------------------------------------
# 3. SIMULATED CARBON PURITY
# ---------------------------------------------------------
# Asumsi simulasi:
# - Suhu dan waktu meningkatkan purity.
# - Efek waktu memiliki diminishing returns.
# - Katalis meningkatkan purity dalam rentang simulasi.
# - Ash precursor memberikan penalti.
# - Bukan model kimia tervalidasi.

purity_score = (
    72
    + 12 * temp_factor
    + 5 * (1 - np.exp(-2 * time_factor))
    + 4 * catalyst_factor
    - 4 * ash_factor
    - 1.5 * moisture_factor
    + rng.normal(0, 2.5, N_RECORDS)
)

carbon_purity = np.clip(
    purity_score,
    50,
    99,
)


# ---------------------------------------------------------
# 4. SIMULATED PRODUCTION YIELD
# ---------------------------------------------------------
# Asumsi simulasi trade-off proses.
# Suhu, waktu, dan katalis tinggi dapat menurunkan yield.

yield_score = (
    58
    - 12 * temp_factor
    - 8 * time_factor
    - 10 * catalyst_factor
    - 4 * moisture_factor
    + 3 * (demineralization_method == "Acid")
    + rng.normal(0, 3, N_RECORDS)
)

production_yield = np.clip(
    yield_score,
    5,
    60,
)


# ---------------------------------------------------------
# 5. SIMULATED ENERGY CONSUMPTION
# ---------------------------------------------------------
# Asumsi simulasi:
# Energi meningkat dengan suhu, waktu, dan kebutuhan heating.

energy_score = (
    0.8
    + 1.8 * temp_factor
    + 1.2 * time_factor
    + 0.5 * heating_factor
    + rng.normal(0, 0.15, N_RECORDS)
)

energy_consumption = np.clip(
    energy_score,
    0.1,
    5,
)


# ---------------------------------------------------------
# 6. SIMULATED RESIDUAL IRON
# ---------------------------------------------------------
# Asumsi simulasi:
# Katalis meningkatkan potensi residu iron.
# Purification mengurangi residu.

residual_iron_score = (
    1
    + 5 * catalyst_factor
    - 2.5 * (purification_method == "Acid_Washing")
    - 1.2 * (purification_method == "Water_Washing")
    + rng.normal(0, 0.8, N_RECORDS)
)

residual_iron = np.clip(
    residual_iron_score,
    0.1,
    20,
)


# ---------------------------------------------------------
# 7. SIMULATED GRAPHITIC ORDERING
# ---------------------------------------------------------
# Indeks simulasi untuk pipeline.
# Tidak mewakili pengukuran struktur kristal nyata.

graphitic_ordering = (
    0.4
    + 0.7 * temp_factor
    + 0.3 * (1 - np.exp(-2 * time_factor))
    + 0.2 * catalyst_factor
    + rng.normal(0, 0.08, N_RECORDS)
)

graphitic_ordering = np.clip(
    graphitic_ordering,
    0.3,
    2.0,
)


# ---------------------------------------------------------
# 8. SIMULATED FINAL ASH
# ---------------------------------------------------------

final_ash_score = (
    precursor_ash * 0.45
    - 5 * (demineralization_method == "Acid")
    - 3 * (purification_method == "Acid_Washing")
    + rng.normal(0, 1.5, N_RECORDS)
)

final_ash = np.clip(
    final_ash_score,
    1,
    40,
)


# ---------------------------------------------------------
# 9. SIMULATED BET SURFACE AREA
# ---------------------------------------------------------

bet_surface_score = (
    80
    + 45 * temp_factor
    + 25 * (1 - np.exp(-2 * time_factor))
    - 0.5 * precursor_ash
    + rng.normal(0, 12, N_RECORDS)
)

bet_surface_area = np.clip(
    bet_surface_score,
    10,
    300,
)


# ---------------------------------------------------------
# 10. ASSEMBLE DATASET
# ---------------------------------------------------------

df = pd.DataFrame({

    "record_id": [
        f"SISIQ-SIM-{i:03d}"
        for i in range(1, N_RECORDS + 1)
    ],

    "data_source": "simulated",
    "source_reference": "synthetic_generator_v2",
    "material_type": "fish_scale_bio_carbon",

    "fish_species": fish_species,

    "precursor_moisture_pct": precursor_moisture,
    "precursor_ash_pct": precursor_ash,
    "precursor_mineral_pct": precursor_mineral,
    "precursor_organic_pct": precursor_organic,

    "precarbonization_temp_C": precarbonization_temp,
    "precarbonization_time_min": precarbonization_time,

    "graphitization_temp_C": graphitization_temp,
    "graphitization_time_min": graphitization_time,
    "heating_rate_C_min": heating_rate,
    "iron_catalyst_ratio_pct": iron_catalyst_ratio,

    "atmosphere": atmosphere,
    "demineralization_method": demineralization_method,
    "purification_method": purification_method,

    "graphitic_ordering_metric": "simulated_index",
    "graphitic_ordering_value": graphitic_ordering,

    "carbon_purity_pct": carbon_purity,
    "final_ash_pct": final_ash,
    "BET_surface_area_m2_g": bet_surface_area,
    "residual_iron_pct": residual_iron,
    "production_yield_pct": production_yield,
    "energy_consumption_kWh_kg": energy_consumption,

    "measurement_method": "synthetic",
    "measurement_uncertainty": np.nan,
    "notes": (
        "Synthetic data for ML pipeline and multi-objective "
        "prototype testing only. Not experimentally validated."
    ),
})


# ---------------------------------------------------------
# 11. VALIDATE DATASET
# ---------------------------------------------------------

composition_total = (
    df["precursor_ash_pct"]
    + df["precursor_mineral_pct"]
    + df["precursor_organic_pct"]
)

assert np.allclose(
    composition_total,
    100,
    atol=1e-6,
), "Komposisi precursor tidak berjumlah 100%."

assert (
    df["precursor_organic_pct"] >= 0
).all(), "Komposisi organic tidak boleh negatif."

target_columns = [
    "carbon_purity_pct",
    "production_yield_pct",
    "energy_consumption_kWh_kg",
    "residual_iron_pct",
]

assert not df[target_columns].isnull().any().any(), (
    "Target dataset mengandung missing value."
)


# ---------------------------------------------------------
# 12. EXPORT DATASET
# ---------------------------------------------------------

project_root = Path(__file__).resolve().parents[1]

output_path = (
    project_root
    / "data"
    / "raw"
    / "dataset.csv"
)

output_path.parent.mkdir(
    parents=True,
    exist_ok=True,
)

df.to_csv(
    output_path,
    index=False,
)


# ---------------------------------------------------------
# 13. SHOW RESULT
# ---------------------------------------------------------

print("=" * 50)
print("SISIQ AI - SYNTHETIC DATASET GENERATOR V2")
print("=" * 50)

print(f"Dataset berhasil dibuat: {len(df)} records")
print(f"Jumlah kolom: {len(df.columns)}")
print(f"Lokasi file: {output_path}")

print("\nKomposisi precursor:")
print(composition_total.describe())

print("\nStatistik target:")
print(df[target_columns].describe())

print("\nStatus sumber data:")
print(df["data_source"].value_counts())

print("\nDataset berhasil divalidasi.")