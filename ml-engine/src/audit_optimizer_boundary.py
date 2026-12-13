
import json
from itertools import product

import pandas as pd

from src import optimize_graphitization as opt


# =========================================================
# SISIQ AI - AUDIT 2C: GRID BOUNDARY ANALYSIS
# Dataset: Synthetic Prototype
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


GRID = {
    "graphitization_temp_C": [800, 900, 1000, 1100],
    "graphitization_time_min": [60, 120, 180],
    "heating_rate_C_min": [2, 5, 10],
    "iron_catalyst_ratio_pct": [5, 10, 15],
}


WEIGHT_SCENARIOS = {
    "original_sisiq": {
        "carbon_purity_pct": 0.35,
        "production_yield_pct": 0.25,
        "energy_consumption_kWh_kg": 0.20,
        "residual_iron_pct": 0.20,
    },
    "balanced": {
        "carbon_purity_pct": 0.25,
        "production_yield_pct": 0.25,
        "energy_consumption_kWh_kg": 0.25,
        "residual_iron_pct": 0.25,
    },
    "purity_oriented": {
        "carbon_purity_pct": 0.55,
        "production_yield_pct": 0.20,
        "energy_consumption_kWh_kg": 0.15,
        "residual_iron_pct": 0.10,
    },
    "yield_oriented": {
        "carbon_purity_pct": 0.20,
        "production_yield_pct": 0.55,
        "energy_consumption_kWh_kg": 0.15,
        "residual_iron_pct": 0.10,
    },
    "energy_oriented": {
        "carbon_purity_pct": 0.15,
        "production_yield_pct": 0.15,
        "energy_consumption_kWh_kg": 0.55,
        "residual_iron_pct": 0.15,
    },
    "low_residual_iron": {
        "carbon_purity_pct": 0.15,
        "production_yield_pct": 0.15,
        "energy_consumption_kWh_kg": 0.15,
        "residual_iron_pct": 0.55,
    },
}


PARAMETER_COLUMNS = list(GRID.keys())


def generate_candidates():
    candidates = []

    combinations = product(
        GRID["graphitization_temp_C"],
        GRID["graphitization_time_min"],
        GRID["heating_rate_C_min"],
        GRID["iron_catalyst_ratio_pct"],
    )

    for temp, time, rate, catalyst in combinations:
        candidate_input = BASE_INPUT.copy()

        candidate_input["graphitization_temp_C"] = temp
        candidate_input["graphitization_time_min"] = time
        candidate_input["heating_rate_C_min"] = rate
        candidate_input["iron_catalyst_ratio_pct"] = catalyst

        predictions = opt.predict_material(candidate_input)

        row = {
            "graphitization_temp_C": temp,
            "graphitization_time_min": time,
            "heating_rate_C_min": rate,
            "iron_catalyst_ratio_pct": catalyst,
        }

        row.update(predictions)
        candidates.append(row)

    return pd.DataFrame(candidates)


def rank_candidates(df, weights):
    scores = opt.normalize_objectives(df)

    weighted_score = pd.Series(0.0, index=df.index)

    for target, weight in weights.items():
        weighted_score += scores[target] * weight

    ranked = df.copy()
    ranked["weighted_score"] = weighted_score

    ranked["is_pareto_optimal"] = (
        opt.identify_pareto_candidates(ranked)
    )

    ranked = ranked.sort_values(
        by=["is_pareto_optimal", "weighted_score"],
        ascending=[False, False],
    ).reset_index(drop=True)

    return ranked


def check_boundary(parameter, value):
    options = GRID[parameter]

    if value == min(options):
        return "lower_boundary"

    if value == max(options):
        return "upper_boundary"

    return "interior"


def run_boundary_audit():
    candidates = generate_candidates()

    scenario_results = []
    boundary_frequency = {
        parameter: {
            "lower_boundary": 0,
            "upper_boundary": 0,
            "interior": 0,
        }
        for parameter in PARAMETER_COLUMNS
    }

    total_boundary_selections = 0
    total_parameter_selections = (
        len(WEIGHT_SCENARIOS) * len(PARAMETER_COLUMNS)
    )

    for scenario_name, weights in WEIGHT_SCENARIOS.items():
        if abs(sum(weights.values()) - 1.0) > 1e-9:
            raise ValueError(
                f"Bobot skenario {scenario_name} tidak berjumlah 1."
            )

        ranked = rank_candidates(candidates, weights)
        best = ranked.iloc[0].to_dict()

        best_parameters = {
            parameter: best[parameter]
            for parameter in PARAMETER_COLUMNS
        }

        boundary_status = {}

        for parameter, value in best_parameters.items():
            status = check_boundary(parameter, value)
            boundary_status[parameter] = status
            boundary_frequency[parameter][status] += 1

            if status != "interior":
                total_boundary_selections += 1

        scenario_results.append({
            "scenario": scenario_name,
            "best_parameters": best_parameters,
            "boundary_status": boundary_status,
            "boundary_parameter_count": sum(
                status != "interior"
                for status in boundary_status.values()
            ),
            "weighted_score": float(best["weighted_score"]),
            "is_pareto_optimal": bool(
                best["is_pareto_optimal"]
            ),
        })

    boundary_percentage = round(
        total_boundary_selections
        / total_parameter_selections
        * 100,
        2,
    )

    report = {
        "audit_name": "Optimizer Grid Boundary Analysis",
        "candidate_count": len(candidates),
        "scenario_count": len(WEIGHT_SCENARIOS),
        "total_parameter_selections": total_parameter_selections,
        "boundary_parameter_selections": total_boundary_selections,
        "boundary_percentage": boundary_percentage,
        "boundary_frequency": boundary_frequency,
        "scenario_results": scenario_results,
        "interpretation": (
            "Boundary selection indicates the best candidate "
            "is located at a grid endpoint. This may suggest "
            "the search range should be investigated further, "
            "but does not prove a better solution exists outside."
        ),
        "warning": (
            "All data are synthetic. Boundary analysis does "
            "not validate real material chemistry or experimental "
            "optima. Grid expansion requires scientific and "
            "process feasibility justification."
        ),
    }

    print(json.dumps(report, indent=4))


if __name__ == "__main__":
    run_boundary_audit()