
import json
from itertools import product

import pandas as pd

from src import optimize_graphitization as opt


# =========================================================
# SISIQ AI - AUDIT 2B: WEIGHT SENSITIVITY ANALYSIS
# Dataset: Synthetic Prototype
# =========================================================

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


PARAMETER_COLUMNS = [
    "graphitization_temp_C",
    "graphitization_time_min",
    "heating_rate_C_min",
    "iron_catalyst_ratio_pct",
]


def generate_candidates():
    candidates = []

    temperature_options = [800, 900, 1000, 1100]
    time_options = [60, 120, 180]
    heating_rate_options = [2, 5, 10]
    catalyst_options = [5, 10, 15]

    combinations = product(
        temperature_options,
        time_options,
        heating_rate_options,
        catalyst_options,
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

    weighted_score = pd.Series(
        0.0,
        index=df.index,
    )

    for target, weight in weights.items():
        weighted_score += scores[target] * weight

    ranked = df.copy()

    ranked["weighted_score"] = weighted_score

    ranked["is_pareto_optimal"] = (
        opt.identify_pareto_candidates(ranked)
    )

    ranked = ranked.sort_values(
        by=[
            "is_pareto_optimal",
            "weighted_score",
        ],
        ascending=[
            False,
            False,
        ],
    ).reset_index(drop=True)

    return ranked


def run_weight_audit():
    candidates = generate_candidates()

    results = []

    for scenario_name, weights in WEIGHT_SCENARIOS.items():

        if abs(sum(weights.values()) - 1.0) > 1e-9:
            raise ValueError(
                f"Bobot skenario {scenario_name} tidak berjumlah 1."
            )

        ranked = rank_candidates(candidates, weights)

        best = ranked.iloc[0].to_dict()

        results.append({
            "scenario": scenario_name,
            "weights": weights,
            "best_parameters": {
                key: best[key]
                for key in PARAMETER_COLUMNS
            },
            "predictions": {
                "carbon_purity_pct": best["carbon_purity_pct"],
                "production_yield_pct": best["production_yield_pct"],
                "energy_consumption_kWh_kg":
                    best["energy_consumption_kWh_kg"],
                "residual_iron_pct": best["residual_iron_pct"],
            },
            "weighted_score": float(best["weighted_score"]),
            "is_pareto_optimal": bool(
                best["is_pareto_optimal"]
            ),
        })

    baseline = results[0]["best_parameters"]

    for result in results:
        result["same_parameters_as_original"] = (
            result["best_parameters"] == baseline
        )

    stable_count = sum(
        result["same_parameters_as_original"]
        for result in results
    )

    report = {
        "audit_name": "Optimizer Weight Sensitivity Audit",
        "scenario_count": len(results),
        "stable_scenarios": stable_count,
        "stability_percentage": round(
            stable_count / len(results) * 100,
            2,
        ),
        "candidate_count": len(candidates),
        "results": results,
        "warning": (
            "All data are synthetic. Weight sensitivity results "
            "do not validate real material chemistry or "
            "experimental optima."
        ),
    }

    print(json.dumps(report, indent=4))


if __name__ == "__main__":
    run_weight_audit()