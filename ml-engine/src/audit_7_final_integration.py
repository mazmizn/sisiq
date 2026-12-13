
import numpy as np

from src.optimize_graphitization import (
    prepare_input,
    predict_material,
    optimize_material,
)


BASE_INPUT = {
    "precursor_moisture_pct": 8,
    "precursor_ash_pct": 10,
    "precursor_mineral_pct": 15,
    "precursor_organic_pct": 67,
    "precarbonization_temp_C": 500,
    "precarbonization_time_min": 60,
    "graphitization_temp_C": 900,
    "graphitization_time_min": 120,
    "heating_rate_C_min": 5,
    "iron_catalyst_ratio_pct": 10,
    "atmosphere": "Argon",
    "demineralization_method": "Acid",
    "purification_method": "Acid_Washing",
}


def audit_prediction():

    print("\n=== AUDIT 7A: FINAL MODEL PREDICTION ===")

    processed_input = prepare_input(BASE_INPUT)

    print("Input shape:", processed_input.shape)

    predictions = predict_material(BASE_INPUT)

    for target, value in predictions.items():

        print(f"{target}: {value:.6f}")

        if not np.isfinite(value):
            raise ValueError(
                f"Output tidak valid: {target}"
            )

    print("Prediction validation: PASSED")


def audit_optimizer():

    print("\n=== AUDIT 7B: OPTIMIZER INTEGRATION ===")

    result = optimize_material(
        BASE_INPUT,
        top_n=10,
    )

    best = result["best_candidate"]

    print("Model:", result["model"])
    print("Candidates:", result["total_candidates"])
    print("Pareto candidates:", result["pareto_candidate_count"])

    print("\nBest Candidate:")

    for key, value in best.items():
        print(f"{key}: {value}")

    required_keys = [
        "graphitization_temp_C",
        "graphitization_time_min",
        "heating_rate_C_min",
        "iron_catalyst_ratio_pct",
        "carbon_purity_pct",
        "production_yield_pct",
        "energy_consumption_kWh_kg",
        "residual_iron_pct",
        "weighted_score",
        "is_pareto_optimal",
    ]

    for key in required_keys:

        if key not in best:
            raise KeyError(
                f"Missing optimizer result: {key}"
            )

    print("\nOptimizer validation: PASSED")


def main():

    audit_prediction()
    audit_optimizer()

    print("\n=== AUDIT 7 COMPLETE ===")


if __name__ == "__main__":
    main()