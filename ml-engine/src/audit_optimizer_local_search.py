
import json
from itertools import product

import pandas as pd

from src import optimize_graphitization as opt


# =========================================================
# SISIQ AI - AUDIT 2D GRID EXPANSION & LOCAL SEARCH
# Synthetic Prototype - NOT EXPERIMENTALLY VALIDATED
# =========================================================

BASE_INPUT = {
    "precursor_moisture_pct": 8.5,
    "precursor_ash_pct": 12.0,
    "precursor_mineral_pct": 10.0,
    "precursor_organic_pct": 65.0,
    "precarbonization_temp_C": 450.0,
    "precarbonization_time_min": 60.0,
    "graphitization_temp_C": 900.0,
    "graphitization_time_min": 120.0,
    "heating_rate_C_min": 5.0,
    "iron_catalyst_ratio_pct": 10.0,
    "atmosphere": "Nitrogen",
    "demineralization_method": "Acid Washing",
    "purification_method": "Acid Washing",
}

# Original grid
ORIGINAL_GRID = {
    "graphitization_temp_C": [800, 900, 1000, 1100],
    "graphitization_time_min": [60, 120, 180],
    "heating_rate_C_min": [2, 5, 10],
    "iron_catalyst_ratio_pct": [5, 10, 15],
}

# Exploratory expanded grid
# Values outside original grid are mathematical exploration only.
EXPANDED_GRID = {
    "graphitization_temp_C": [700, 750, 800, 850, 900],
    "graphitization_time_min": [60, 90, 120, 150, 180],
    "heating_rate_C_min": [5, 7.5, 10, 12.5],
    "iron_catalyst_ratio_pct": [2.5, 5, 7.5, 10],
}

OBJECTIVE_WEIGHTS = {
    "carbon_purity_pct": 0.35,
    "production_yield_pct": 0.25,
    "energy_consumption_kWh_kg": 0.20,
    "residual_iron_pct": 0.20,
}

PARAMETERS = list(EXPANDED_GRID.keys())

TARGETS = [
    "carbon_purity_pct",
    "production_yield_pct",
    "energy_consumption_kWh_kg",
    "residual_iron_pct",
]


def generate_grid(grid, grid_name):
    rows = []

    combinations = product(
        grid["graphitization_temp_C"],
        grid["graphitization_time_min"],
        grid["heating_rate_C_min"],
        grid["iron_catalyst_ratio_pct"],
    )

    for temp, time, rate, catalyst in combinations:
        data = BASE_INPUT.copy()

        data["graphitization_temp_C"] = temp
        data["graphitization_time_min"] = time
        data["heating_rate_C_min"] = rate
        data["iron_catalyst_ratio_pct"] = catalyst

        predictions = opt.predict_material(data)

        row = {
            "graphitization_temp_C": temp,
            "graphitization_time_min": time,
            "heating_rate_C_min": rate,
            "iron_catalyst_ratio_pct": catalyst,
            "grid_source": grid_name,
        }

        row.update(predictions)
        rows.append(row)

    return pd.DataFrame(rows)


def calculate_scores(df):
    scores = opt.normalize_objectives(df)

    weighted_score = pd.Series(0.0, index=df.index)

    for target, weight in OBJECTIVE_WEIGHTS.items():
        weighted_score += scores[target] * weight

    return weighted_score


def rank_candidates(df):
    ranked = df.copy()

    ranked["weighted_score"] = calculate_scores(ranked)

    ranked["is_pareto_optimal"] = (
        opt.identify_pareto_candidates(ranked)
    )

    ranked = ranked.sort_values(
        by=["is_pareto_optimal", "weighted_score"],
        ascending=[False, False],
    ).reset_index(drop=True)

    return ranked


def get_parameters(row):
    return {
        parameter: row[parameter]
        for parameter in PARAMETERS
    }


def get_predictions(row):
    return {
        target: round(float(row[target]), 6)
        for target in TARGETS
    }


def run_audit():
    original = generate_grid(
        ORIGINAL_GRID,
        "original",
    )

    expanded = generate_grid(
        EXPANDED_GRID,
        "expanded",
    )

    # Combine both grids for fair shared normalization.
    combined = pd.concat(
        [original, expanded],
        ignore_index=True,
    )

    # Remove duplicate parameter combinations.
    combined = combined.drop_duplicates(
        subset=PARAMETERS
    ).reset_index(drop=True)

    # Mark original-grid candidates.
    original_keys = set(
        tuple(row[p] for p in PARAMETERS)
        for _, row in original.iterrows()
    )

    combined["is_original_grid"] = combined.apply(
        lambda row: tuple(
            row[p] for p in PARAMETERS
        ) in original_keys,
        axis=1,
    )

    ranked = rank_candidates(combined)

    original_ranked = ranked[
        ranked["is_original_grid"]
    ].copy()

    expanded_ranked = ranked[
        ~ranked["is_original_grid"]
    ].copy()

    best_original = original_ranked.iloc[0]
    best_expanded = ranked.iloc[0]

    # Check if expanded grid finds a better score
    score_improvement = (
        float(best_expanded["weighted_score"])
        - float(best_original["weighted_score"])
    )

    # Local one-factor sensitivity around original optimum
    local_results = []

    best_params = get_parameters(best_original)

    for parameter in PARAMETERS:
        unique_values = sorted(
            combined[parameter].unique()
        )

        current_value = best_params[parameter]

        for value in unique_values:
            if value == current_value:
                continue

            # Change one parameter while keeping others fixed.
            candidate = BASE_INPUT.copy()
            candidate.update(best_params)
            candidate[parameter] = value

            prediction = opt.predict_material(candidate)

            local_results.append({
                "changed_parameter": parameter,
                "original_value": current_value,
                "tested_value": value,
                "predictions": prediction,
            })

    report = {
        "audit_name": "2D Grid Expansion & Local Search",
        "original_candidate_count": len(original),
        "expanded_candidate_count": len(expanded),
        "unique_combined_candidate_count": len(combined),
        "objective_weights": OBJECTIVE_WEIGHTS,

        "original_grid_best": {
            "parameters": get_parameters(best_original),
            "predictions": get_predictions(best_original),
            "weighted_score": round(
                float(best_original["weighted_score"]), 6
            ),
            "is_pareto_optimal": bool(
                best_original["is_pareto_optimal"]
            ),
        },

        "combined_grid_best": {
            "parameters": get_parameters(best_expanded),
            "predictions": get_predictions(best_expanded),
            "weighted_score": round(
                float(best_expanded["weighted_score"]), 6
            ),
            "is_pareto_optimal": bool(
                best_expanded["is_pareto_optimal"]
            ),
        },

        "score_improvement": round(
            score_improvement, 6
        ),

        "best_candidate_is_new": bool(
            not best_expanded["is_original_grid"]
        ),

        "top_10_candidates": [
            {
                "parameters": get_parameters(row),
                "predictions": get_predictions(row),
                "weighted_score": round(
                    float(row["weighted_score"]), 6
                ),
                "is_pareto_optimal": bool(
                    row["is_pareto_optimal"]
                ),
                "is_original_grid": bool(
                    row["is_original_grid"]
                ),
            }
            for _, row in ranked.head(10).iterrows()
        ],

        "local_sensitivity": local_results,

        "warning": (
            "All predictions are based on synthetic data. "
            "Expanded grid values are exploratory and may not "
            "be chemically feasible or experimentally safe. "
            "This audit does not establish a real material optimum."
        ),
    }

    print(json.dumps(report, indent=4, default=lambda x: x.item()))


if __name__ == "__main__":
    run_audit()