
import json
from itertools import product

import pandas as pd

from src import optimize_graphitization as opt


# =========================================================
# SISIQ AI - AUDIT 2D-2
# FINE SEARCH & BOUNDARY REFINEMENT
# Synthetic Prototype - Not Experimentally Validated
# =========================================================

BASE_INPUT = {
    "precursor_moisture_pct": 8.5,
    "precursor_ash_pct": 12.0,
    "precursor_mineral_pct": 10.0,
    "precursor_organic_pct": 65.0,
    "precarbonization_temp_C": 450.0,
    "precarbonization_time_min": 60.0,
    "graphitization_temp_C": 850.0,
    "graphitization_time_min": 120.0,
    "heating_rate_C_min": 7.5,
    "iron_catalyst_ratio_pct": 2.5,
    "atmosphere": "Nitrogen",
    "demineralization_method": "Acid Washing",
    "purification_method": "Acid Washing",
}

# Fine grid around the previous candidate
FINE_GRID = {
    "graphitization_temp_C": [
        800, 825, 850, 875, 900
    ],
    "graphitization_time_min": [
        90, 105, 120, 135, 150
    ],
    "heating_rate_C_min": [
        5, 6.25, 7.5, 8.75, 10, 11.25, 12.5
    ],
    "iron_catalyst_ratio_pct": [
        2.5, 3.125, 3.75, 4.375, 5
    ],
}

OBJECTIVE_WEIGHTS = {
    "carbon_purity_pct": 0.35,
    "production_yield_pct": 0.25,
    "energy_consumption_kWh_kg": 0.20,
    "residual_iron_pct": 0.20,
}

PARAMETERS = list(FINE_GRID.keys())

TARGETS = [
    "carbon_purity_pct",
    "production_yield_pct",
    "energy_consumption_kWh_kg",
    "residual_iron_pct",
]

PREVIOUS_BEST = {
    "graphitization_temp_C": 850,
    "graphitization_time_min": 120,
    "heating_rate_C_min": 7.5,
    "iron_catalyst_ratio_pct": 2.5,
}


def generate_candidates():
    rows = []

    combinations = product(
        FINE_GRID["graphitization_temp_C"],
        FINE_GRID["graphitization_time_min"],
        FINE_GRID["heating_rate_C_min"],
        FINE_GRID["iron_catalyst_ratio_pct"],
    )

    for temp, time, rate, catalyst in combinations:
        data = BASE_INPUT.copy()

        data.update({
            "graphitization_temp_C": temp,
            "graphitization_time_min": time,
            "heating_rate_C_min": rate,
            "iron_catalyst_ratio_pct": catalyst,
        })

        predictions = opt.predict_material(data)

        row = {
            **{
                parameter: data[parameter]
                for parameter in PARAMETERS
            },
            **predictions,
        }

        rows.append(row)

    return pd.DataFrame(rows)


def calculate_shared_scores(df):
    # Shared normalization across the entire fine grid.
    normalized = opt.normalize_objectives(df)

    score = pd.Series(0.0, index=df.index)

    for target, weight in OBJECTIVE_WEIGHTS.items():
        score += normalized[target] * weight

    return score


def rank_candidates(df):
    ranked = df.copy()

    ranked["weighted_score"] = calculate_shared_scores(
        ranked
    )

    ranked["is_pareto_optimal"] = (
        opt.identify_pareto_candidates(ranked)
    )

    ranked = ranked.sort_values(
        by=["is_pareto_optimal", "weighted_score"],
        ascending=[False, False],
    ).reset_index(drop=True)

    return ranked


def predict_one_factor_variations(best_params):
    results = []

    for parameter, values in FINE_GRID.items():
        current_value = best_params[parameter]

        nearby_values = sorted(
            values,
            key=lambda value: abs(value - current_value),
        )

        # Take nearest values excluding the current one.
        nearby_values = [
            value for value in nearby_values
            if value != current_value
        ][:2]

        for new_value in nearby_values:
            candidate = BASE_INPUT.copy()
            candidate.update(best_params)
            candidate[parameter] = new_value

            predictions = opt.predict_material(candidate)

            results.append({
                "changed_parameter": parameter,
                "baseline_value": current_value,
                "tested_value": new_value,
                "predictions": predictions,
            })

    return results


def calculate_prediction_differences(
    baseline_predictions,
    new_predictions,
):
    differences = {}

    for target in TARGETS:
        baseline = float(baseline_predictions[target])
        new_value = float(new_predictions[target])

        differences[target] = {
            "absolute_change": round(
                new_value - baseline, 6
            ),
            "relative_change_pct": round(
                (new_value - baseline)
                / abs(baseline) * 100,
                6,
            ) if baseline != 0 else None,
        }

    return differences


def json_default(value):
    if hasattr(value, "item"):
        return value.item()

    return str(value)


def run_audit():
    candidates = generate_candidates()

    # Ensure unique parameter combinations.
    candidates = candidates.drop_duplicates(
        subset=PARAMETERS
    ).reset_index(drop=True)

    ranked = rank_candidates(candidates)

    best = ranked.iloc[0]

    previous_candidate = ranked[
        ranked.apply(
            lambda row: all(
                row[parameter] == PREVIOUS_BEST[parameter]
                for parameter in PARAMETERS
            ),
            axis=1,
        )
    ]

    if previous_candidate.empty:
        raise ValueError(
            "Previous best candidate not found in fine grid."
        )

    previous = previous_candidate.iloc[0]

    best_params = {
        parameter: best[parameter]
        for parameter in PARAMETERS
    }

    best_predictions = {
        target: float(best[target])
        for target in TARGETS
    }

    previous_predictions = {
        target: float(previous[target])
        for target in TARGETS
    }

    local_variations = predict_one_factor_variations(
        best_params
    )

    for variation in local_variations:
        variation["prediction_changes"] = (
            calculate_prediction_differences(
                best_predictions,
                variation["predictions"],
            )
        )

    score_difference = (
        float(best["weighted_score"])
        - float(previous["weighted_score"])
    )

    report = {
        "audit_name": "Fine Search & Boundary Refinement",

        "candidate_count": len(ranked),

        "fine_grid": FINE_GRID,

        "objective_weights": OBJECTIVE_WEIGHTS,

        "previous_candidate": {
            "parameters": PREVIOUS_BEST,
            "predictions": previous_predictions,
            "weighted_score": round(
                float(previous["weighted_score"]), 6
            ),
            "is_pareto_optimal": bool(
                previous["is_pareto_optimal"]
            ),
        },

        "fine_search_best": {
            "parameters": best_params,
            "predictions": best_predictions,
            "weighted_score": round(
                float(best["weighted_score"]), 6
            ),
            "is_pareto_optimal": bool(
                best["is_pareto_optimal"]
            ),
        },

        "score_difference": round(
            score_difference, 6
        ),

        "best_candidate_changed": bool(
            any(
                best_params[p] != PREVIOUS_BEST[p]
                for p in PARAMETERS
            )
        ),

        "top_10_candidates": [
            {
                "parameters": {
                    parameter: row[parameter]
                    for parameter in PARAMETERS
                },
                "predictions": {
                    target: float(row[target])
                    for target in TARGETS
                },
                "weighted_score": round(
                    float(row["weighted_score"]), 6
                ),
                "is_pareto_optimal": bool(
                    row["is_pareto_optimal"]
                ),
            }
            for _, row in ranked.head(10).iterrows()
        ],

        "local_sensitivity": local_variations,

        "warning": (
            "All predictions are based on synthetic data. "
            "Fine search does not validate actual material "
            "chemistry, process feasibility, or experimental "
            "performance. Scores depend on the tested candidate "
            "range and objective weights."
        ),
    }

    print(
        json.dumps(
            report,
            indent=4,
            default=json_default,
        )
    )


if __name__ == "__main__":
    run_audit()