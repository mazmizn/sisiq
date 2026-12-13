from pathlib import Path

import numpy as np
import pandas as pd


# =========================================================
# SISIQ AI - Synthetic Dataset Generator
# Version: 1.0
# Purpose: Testing ML pipeline only
# =========================================================

SEED = 42
N_RECORDS = 100

# Seed membuat hasil simulasi konsisten setiap kali script dijalankan.
rng = np.random.default_rng(SEED)


# ---------------------------------------------------------
# 1. Generate input variables
# ---------------------------------------------------------

fish_species = rng.choice(
    ["Nila", "Lele", "Gurame", "Patin"],
    size=N_RECORDS
)

precursor_moisture = rng.uniform(3, 15, N_RECORDS)
precursor_ash = rng.uniform(5, 30, N_RECORDS)
precursor_mineral = rng.uniform(5, 25, N_RECORDS)

# Komponen organik dihitung sebagai sisa komposisi.
precursor_organic = 100 - precursor_ash - precursor_mineral

precarbonization_temp = rng.uniform(300, 600, N_RECORDS)
precarbonization_time = rng.uniform(30, 120, N_RECORDS)

graphitization_temp = rng.uniform(700, 1100, N_RECORDS)
graphitization_time = rng.uniform(30, 180, N_RECORDS)

heating_rate = rng.uniform(2, 10, N_RECORDS)
iron_catalyst_ratio = rng.uniform(1, 15, N_RECORDS)

atmosphere = rng.choice(
    ["Nitrogen", "Argon"],
    size=N_RECORDS
)

demineralization_method = rng.choice(
    ["Acid", "Water", "None"],
    size=N_RECORDS
)

purification_method = rng.choice(
    ["Acid_Washing", "Water_Washing", "None"],
    size=N_RECORDS
)


# ---------------------------------------------------------
# 2. Generate illustrative simulated target variables
# ---------------------------------------------------------
# Formula di bawah hanya membuat pola data buatan untuk demo.
# Ini BUKAN model kimia tervalidasi atau hasil eksperimen.


temp_factor = (graphitization_temp - 700) / 400
time_factor = (graphitization_time - 30) / 150
catalyst_factor = iron_catalyst_ratio / 15


# Simulated graphitic ordering index
graphitic_ordering = (
    0.5
    + 0.5 * temp_factor
    + 0.2 * time_factor
    + 0.2 * catalyst_factor
    + rng.normal(0, 0.08, N_RECORDS)
)

graphitic_ordering = np.clip(
    graphitic_ordering, 0.3, 2.0
)


# Simulated carbon purity (%)
carbon_purity = (
    75
    + 15 * temp_factor
    + 5 * catalyst_factor
    - 0.15 * precursor_ash
    + rng.normal(0, 3, N_RECORDS)
)

carbon_purity = np.clip(
    carbon_purity, 50, 99
)


# Simulated final ash content (%)
final_ash = (
    precursor_ash * 0.5
    - 5 * (demineralization_method == "Acid")
    - 3 * (purification_method == "Acid_Washing")
    + rng.normal(0, 2, N_RECORDS)
)

final_ash = np.clip(
    final_ash, 1, 40
)


# Simulated BET surface area (m²/g)
bet_surface_area = (
    80
    + 50 * temp_factor
    + 20 * time_factor
    - 0.5 * precursor_ash
    + rng.normal(0, 15, N_RECORDS)
)

bet_surface_area = np.clip(
    bet_surface_area, 10, 300
)


# Simulated residual iron (%)
residual_iron = (
    iron_catalyst_ratio * 0.4
    - 3 * (purification_method == "Acid_Washing")
    + rng.normal(0, 1.5, N_RECORDS)
)

residual_iron = np.clip(
    residual_iron, 0.1, 20
)


# Simulated production yield (%)
production_yield = (
    35
    - 0.025 * graphitization_temp
    + 0.08 * graphitization_time
    - 0.3 * iron_catalyst_ratio
    - 0.2 * precursor_moisture
    + rng.normal(0, 3, N_RECORDS)
)

production_yield = np.clip(
    production_yield, 5, 60
)


# Simulated energy consumption (kWh/kg)
energy_consumption = (
    0.4
    + 0.002 * graphitization_temp
    + 0.001 * graphitization_time
    + 0.02 * heating_rate
    + rng.normal(0, 0.1, N_RECORDS)
)

energy_consumption = np.clip(
    energy_consumption, 0.1, 5
)


# ---------------------------------------------------------
# 3. Assemble dataset
# ---------------------------------------------------------

df = pd.DataFrame({
    "record_id": [
        f"SISIQ-SIM-{i:03d}"
        for i in range(1, N_RECORDS + 1)
    ],

    "data_source": "simulated",
    "source_reference": "synthetic_generator_v1",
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
    "notes": "Synthetic data for pipeline testing only"
})


# ---------------------------------------------------------
# 4. Export dataset to CSV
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
    exist_ok=True
)

df.to_csv(
    output_path,
    index=False
)


# ---------------------------------------------------------
# 5. Show result
# ---------------------------------------------------------

print("Dataset berhasil dibuat!")
print(f"Jumlah records: {len(df)}")
print(f"Jumlah kolom: {len(df.columns)}")
print(f"Lokasi file: {output_path}")

print("\nPreview dataset:")
print(df.head())

print("\nStatus sumber data:")
print(df["data_source"].value_counts())