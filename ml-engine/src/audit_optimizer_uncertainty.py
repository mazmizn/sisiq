
from pathlib import Path
import json

import numpy as np
import pandas as pd

from src.optimize_graphitization import (
    model,
    prepare_input,
    target_names,
)


# =========================================================
# SISIQ AI - AUDIT 5
# MODEL UNCERTAINTY & RECOMMENDATION CONFIDENCE
# =========================================================

BASE_DIR = Path(__file__).resolve().parent.parent

OUTPUT_DIR = BASE_DIR / "reports"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

OUTPUT_CSV = OUTPUT_DIR / "audit_uncertainty_results.csv"
OUTPUT_JSON = OUTPUT_DIR / "audit_uncertainty_summary.json"


# ---------------------------------------------------------
# 1. BASE INPUT
# ---------------------------------------------------------

BASE_INPUT = {
    "precursor_moisture_pct": 8.0,
    "precursor_ash_pct": 10.0,
    "precursor_mineral_pct": 15.0,
    "precursor_organic_pct": 67.0,
    "precarbonization_temp_C": 500,
    "precarbonization_time_min": 60,
    "graphitization_temp_C": 900,
    "graphitization_time_min": 120,
    "heating_rate_C_min": 5,
    "iron_catalyst_ratio_pct": 10,
    "atmosphere": "argon",
    "demineralization_method": "acid",
    "purification_method": "acid",
}


# ---------------------------------------------------------
# 2. TARGETS
# ---------------------------------------------------------

TARGET_DIRECTIONS = {
    "carbon_purity_pct": "maximize",
    "production_yield_pct": "maximize",
    "energy_consumption_kWh_kg": "minimize",
    "residual_iron_pct": "minimize",
}

OBJECTIVE_WEIGHTS = {
    "carbon_purity_pct": 0.35,
    "production_yield_pct": 0.25,
    "energy_consumption_kWh_kg": 0.20,
    "residual_iron_pct": 0.20,
}


# ---------------------------------------------------------
# 3. FINE SEARCH PARAMETER GRID
# ---------------------------------------------------------

TEMPERATURE_OPTIONS = [
    800, 825, 850, 875, 900
]

TIME_OPTIONS = [
    90, 105, 120, 135, 150
]

HEATING_RATE_OPTIONS = [
    5, 6.25, 7.5, 8.75, 10, 11.25, 12.5
]

CATALYST_OPTIONS = [
    2.5, 3.125, 3.75, 4.375, 5
]


# ---------------------------------------------------------
# 4. CHECK RANDOM FOREST STRUCTURE
# ---------------------------------------------------------

if not hasattr(model, "estimators_"):
    raise TypeError(
        "Model tidak memiliki estimators_. "
        "Pastikan model adalah RandomForestRegressor "
        "yang sudah dilatih."
    )

trees = model.estimators_

if len(trees) == 0:
    raise ValueError("Random Forest tidak memiliki tree.")

print("=" * 60)
print("SISIQ AI - AUDIT 5")
print("MODEL UNCERTAINTY & RECOMMENDATION CONFIDENCE")
print("=" * 60)

print(f"Jumlah tree: {len(trees)}")
print(f"Target model: {target_names}")


# ---------------------------------------------------------
# 5. TREE-LEVEL PREDICTION
# ---------------------------------------------------------


def predict_with_tree_dispersion(input_data):

    processed_input = prepare_input(input_data)

    # Convert DataFrame to NumPy to avoid feature-name warnings
    X = processed_input.to_numpy(dtype=float)

    # Predict all trees in one batch-like loop
    tree_predictions = np.array([
        tree.predict(X)[0]
        for tree in trees
    ])

    # Random Forest prediction = average of tree predictions
    forest_prediction = tree_predictions.mean(axis=0)

    tree_std = tree_predictions.std(
        axis=0,
        ddof=1
    )

    tree_min = tree_predictions.min(axis=0)
    tree_max = tree_predictions.max(axis=0)

    result = {}

    for i, target in enumerate(target_names):

        result[target] = {
            "prediction": float(forest_prediction[i]),
            "tree_mean": float(forest_prediction[i]),
            "tree_std": float(tree_std[i]),
            "tree_min": float(tree_min[i]),
            "tree_max": float(tree_max[i]),
            "tree_range": float(tree_max[i] - tree_min[i]),
        }

    return result


# ---------------------------------------------------------
# 6. GENERATE CANDIDATES
# ---------------------------------------------------------

from itertools import product

candidates = []

combinations = product(
    TEMPERATURE_OPTIONS,
    TIME_OPTIONS,
    HEATING_RATE_OPTIONS,
    CATALYST_OPTIONS,
)

for temp, time, rate, catalyst in combinations:

    candidate_input = BASE_INPUT.copy()

    candidate_input[
        "graphitization_temp_C"
    ] = temp

    candidate_input[
        "graphitization_time_min"
    ] = time

    candidate_input[
        "heating_rate_C_min"
    ] = rate

    candidate_input[
        "iron_catalyst_ratio_pct"
    ] = catalyst

    uncertainty = predict_with_tree_dispersion(
        candidate_input
    )

    row = {
        "graphitization_temp_C": temp,
        "graphitization_time_min": time,
        "heating_rate_C_min": rate,
        "iron_catalyst_ratio_pct": catalyst,
    }

    for target in target_names:

        row[target] = uncertainty[
            target
        ]["prediction"]

        row[f"{target}_tree_std"] = uncertainty[
            target
        ]["tree_std"]

        row[f"{target}_tree_range"] = uncertainty[
            target
        ]["tree_range"]

    candidates.append(row)


df = pd.DataFrame(candidates)

print(f"\nTotal candidates: {len(df)}")


# ---------------------------------------------------------
# 7. NORMALIZE OBJECTIVES
# ---------------------------------------------------------

normalized = pd.DataFrame(index=df.index)

for target, direction in TARGET_DIRECTIONS.items():

    minimum = df[target].min()
    maximum = df[target].max()

    if maximum == minimum:

        normalized[target] = 1.0

    elif direction == "maximize":

        normalized[target] = (
            df[target] - minimum
        ) / (
            maximum - minimum
        )

    else:

        normalized[target] = (
            maximum - df[target]
        ) / (
            maximum - minimum
        )


# ---------------------------------------------------------
# 8. CALCULATE WEIGHTED SCORE
# ---------------------------------------------------------

df["weighted_score"] = 0.0

for target, weight in OBJECTIVE_WEIGHTS.items():

    df["weighted_score"] += (
        normalized[target] * weight
    )


# ---------------------------------------------------------
# 9. CALCULATE MODEL DISPERSION
# ---------------------------------------------------------

std_columns = [
    f"{target}_tree_std"
    for target in target_names
]

range_columns = [
    f"{target}_tree_range"
    for target in target_names
]

# Equal-weight average of target-specific tree std.
# Note: targets have different units and scales.
# This is only a descriptive aggregate.

df["mean_tree_std_raw"] = df[
    std_columns
].mean(axis=1)

df["mean_tree_range_raw"] = df[
    range_columns
].mean(axis=1)


# ---------------------------------------------------------
# 10. RANK CANDIDATES
# ---------------------------------------------------------

df = df.sort_values(
    by="weighted_score",
    ascending=False
).reset_index(drop=True)

df["score_rank"] = (
    np.arange(1, len(df) + 1)
)


# ---------------------------------------------------------
# 11. IDENTIFY TOP SCORE AND LOW DISPERSION
# ---------------------------------------------------------

best_score_candidate = df.iloc[0]

low_dispersion_candidates = df.sort_values(
    by="mean_tree_std_raw",
    ascending=True
).head(10)


# Top score candidates
top_score_candidates = df.head(10)


# ---------------------------------------------------------
# 12. UNCERTAINTY PROFILE
# ---------------------------------------------------------

uncertainty_profile = {}

for target in target_names:

    std_column = f"{target}_tree_std"

    uncertainty_profile[target] = {

        "mean_tree_std": float(
            df[std_column].mean()
        ),

        "median_tree_std": float(
            df[std_column].median()
        ),

        "max_tree_std": float(
            df[std_column].max()
        ),

        "min_tree_std": float(
            df[std_column].min()
        ),
    }


# ---------------------------------------------------------
# 13. COMPARE TOP CANDIDATES
# ---------------------------------------------------------

top_score_mean_dispersion = float(
    top_score_candidates[
        "mean_tree_std_raw"
    ].mean()
)

low_dispersion_mean = float(
    low_dispersion_candidates[
        "mean_tree_std_raw"
    ].mean()
)

best_score_dispersion = float(
    best_score_candidate[
        "mean_tree_std_raw"
    ]
)


# ---------------------------------------------------------
# 14. EXPORT CSV
# ---------------------------------------------------------

df.to_csv(
    OUTPUT_CSV,
    index=False
)


# ---------------------------------------------------------
# 15. EXPORT JSON SUMMARY
# ---------------------------------------------------------

summary = {

    "audit_name": (
        "Model Uncertainty & "
        "Recommendation Confidence"
    ),

    "project": "SISIQ AI",

    "model": "RandomForestRegressor",

    "data_status": "synthetic_prototype",

    "total_candidates": len(df),

    "number_of_trees": len(trees),

    "best_score_candidate": (
        best_score_candidate.to_dict()
    ),

    "top_10_score_candidates": (
        top_score_candidates.to_dict(
            orient="records"
        )
    ),

    "top_10_low_dispersion_candidates": (
        low_dispersion_candidates.to_dict(
            orient="records"
        )
    ),

    "uncertainty_profile": (
        uncertainty_profile
    ),

    "dispersion_comparison": {

        "best_score_candidate_mean_tree_std": (
            best_score_dispersion
        ),

        "top_10_score_candidates_mean_dispersion": (
            top_score_mean_dispersion
        ),

        "top_10_low_dispersion_mean": (
            low_dispersion_mean
        ),
    },

    "interpretation_warning": (
        "Tree-to-tree dispersion is a model-based "
        "uncertainty indicator, not calibrated "
        "predictive confidence or a guarantee "
        "of real-world accuracy."
    ),

    "scientific_warning": (
        "All predictions are based on synthetic "
        "prototype data. No experimental "
        "validation has been performed."
    ),
}


with open(
    OUTPUT_JSON,
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        summary,
        file,
        indent=4,
        ensure_ascii=False
    )


# ---------------------------------------------------------
# 16. PRINT RESULTS
# ---------------------------------------------------------

print("\n" + "=" * 60)
print("BEST SCORE CANDIDATE")
print("=" * 60)

print(
    best_score_candidate[
        [
            "graphitization_temp_C",
            "graphitization_time_min",
            "heating_rate_C_min",
            "iron_catalyst_ratio_pct",
            "weighted_score",
            "mean_tree_std_raw",
        ]
    ].to_string()
)


print("\n" + "=" * 60)
print("TOP 10 SCORE CANDIDATES")
print("=" * 60)

print(
    top_score_candidates[
        [
            "graphitization_temp_C",
            "graphitization_time_min",
            "heating_rate_C_min",
            "iron_catalyst_ratio_pct",
            "weighted_score",
            "mean_tree_std_raw",
        ]
    ].to_string(index=False)
)


print("\n" + "=" * 60)
print("TOP 10 LOW DISPERSION CANDIDATES")
print("=" * 60)

print(
    low_dispersion_candidates[
        [
            "graphitization_temp_C",
            "graphitization_time_min",
            "heating_rate_C_min",
            "iron_catalyst_ratio_pct",
            "weighted_score",
            "mean_tree_std_raw",
        ]
    ].to_string(index=False)
)


print("\n" + "=" * 60)
print("UNCERTAINTY PROFILE")
print("=" * 60)

print(
    json.dumps(
        uncertainty_profile,
        indent=4
    )
)


print("\n" + "=" * 60)
print("DISPERSION COMPARISON")
print("=" * 60)

print(
    "Best score candidate dispersion:",
    best_score_dispersion
)

print(
    "Top 10 score mean dispersion:",
    top_score_mean_dispersion
)

print(
    "Low dispersion group mean:",
    low_dispersion_mean
)


print("\n" + "=" * 60)
print("AUDIT COMPLETED")
print("=" * 60)

print("CSV:", OUTPUT_CSV)
print("JSON:", OUTPUT_JSON)

print(
    "\nWARNING: Synthetic prototype. "
    "Tree dispersion is NOT calibrated confidence. "
    "Experimental validation is still required."
)