
import json
from copy import deepcopy

from src.optimize_graphitization import optimize_material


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
    "iron_catalyst_pct": 10.0,

    "demineralization_method": "Acid Washing",
    "purification_method": "Acid Washing",
    "atmosphere": "Nitrogen",
}


SCENARIOS = {
    "baseline": {},

    "moisture_low": {
        "precursor_moisture_pct": 6.5
    },
    "moisture_high": {
        "precursor_moisture_pct": 10.5
    },

    "ash_low": {
        "precursor_ash_pct": 8.0
    },
    "ash_high": {
        "precursor_ash_pct": 16.0
    },

    "precarbonization_low": {
        "precarbonization_temp_C": 400.0
    },
    "precarbonization_high": {
        "precarbonization_temp_C": 500.0
    },
}


def run_stability_audit():
    results = []

    for scenario_name, changes in SCENARIOS.items():
        test_input = deepcopy(BASE_INPUT)
        test_input.update(changes)

        output = optimize_material(test_input)
        best = output["best_candidate"]
        print("BEST CANDIDATE KEYS:", list(best.keys()))

        result = {
            "scenario": scenario_name,
            "input_changes": changes,
            "best_parameters": {
                "graphitization_temp_C":
                    best["graphitization_temp_C"],
                "graphitization_time_min":
                    best["graphitization_time_min"],
                "heating_rate_C_min":
                    best["heating_rate_C_min"],
                "iron_catalyst_ratio_pct":
                    best["iron_catalyst_ratio_pct"],
            },
            "predictions": {
                "carbon_purity_pct":
                    best["carbon_purity_pct"],
                "production_yield_pct":
                    best["production_yield_pct"],
                "energy_consumption_kWh_kg":
                    best["energy_consumption_kWh_kg"],
                "residual_iron_pct":
                    best["residual_iron_pct"],
            },
            "weighted_score": best["weighted_score"],
            "is_pareto_optimal": best["is_pareto_optimal"],
        }

        results.append(result)

    baseline = results[0]["best_parameters"]

    for result in results:
        result["same_best_parameters_as_baseline"] = (
            result["best_parameters"] == baseline
        )

    stable_count = sum(
        r["same_best_parameters_as_baseline"]
        for r in results
    )

    report = {
        "audit_name": "Optimizer Input Stability Audit",
        "scenario_count": len(results),
        "stable_scenarios": stable_count,
        "stability_percentage": round(
            stable_count / len(results) * 100, 2
        ),
        "results": results,
        "warning": (
            "All data are synthetic. Stability results do not "
            "validate real material chemistry or experimental optima."
        ),
    }

    print(json.dumps(report, indent=4))


if __name__ == "__main__":
    run_stability_audit()