
"""
SISIQ AI - Optimizer Decision Consistency Audit

Membandingkan:
1. Original Grid: 108 kandidat
2. Fine Search Grid: 875 kandidat
3. Kandidat terbaik masing-masing grid
4. Prediksi material dan parameter proses
5. Kandidat terdekat dari grid awal terhadap fine-search best
6. Top candidate dan score gap

DISCLAIMER:
Seluruh prediksi menggunakan synthetic dataset.
Hasil belum tervalidasi secara eksperimen.
"""

import json
from itertools import product
from pathlib import Path

import numpy as np
import pandas as pd

from src import optimize_graphitization as opt


# =========================================================
# 1. CONFIGURATION
# =========================================================

REPORT_DIR = Path("reports")
REPORT_DIR.mkdir(exist_ok=True)

PARAMETER_COLUMNS = [
    "graphitization_temp_C",
    "graphitization_time_min",
    "heating_rate_C_min",
    "iron_catalyst_ratio_pct",
]

OBJECTIVE_COLUMNS = [
    "carbon_purity_pct",
    "production_yield_pct",
    "energy_consumption_kWh_kg",
    "residual_iron_pct",
]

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


# =========================================================
# 2. DEFINE GRID
# =========================================================

ORIGINAL_GRID = {
    "graphitization_temp_C": [800, 900, 1000, 1100],
    "graphitization_time_min": [60, 120, 180],
    "heating_rate_C_min": [2, 5, 10],
    "iron_catalyst_ratio_pct": [5, 10, 15],
}

FINE_GRID = {
    "graphitization_temp_C": [800, 825, 850, 875, 900],
    "graphitization_time_min": [90, 105, 120, 135, 150],
    "heating_rate_C_min": [
        5, 6.25, 7.5, 8.75, 10, 11.25, 12.5
    ],
    "iron_catalyst_ratio_pct": [
        2.5, 3.125, 3.75, 4.375, 5
    ],
}


# =========================================================
# 3. GENERATE CANDIDATES
# =========================================================

def generate_candidates(grid, grid_name):
    candidates = []

    combinations = product(
        grid["graphitization_temp_C"],
        grid["graphitization_time_min"],
        grid["heating_rate_C_min"],
        grid["iron_catalyst_ratio_pct"],
    )

    for temp, time, rate, catalyst in combinations:

        input_data = BASE_INPUT.copy()

        input_data["graphitization_temp_C"] = temp
        input_data["graphitization_time_min"] = time
        input_data["heating_rate_C_min"] = rate
        input_data["iron_catalyst_ratio_pct"] = catalyst

        predictions = opt.predict_material(input_data)

        candidate = {
            "grid_name": grid_name,
            "graphitization_temp_C": temp,
            "graphitization_time_min": time,
            "heating_rate_C_min": rate,
            "iron_catalyst_ratio_pct": catalyst,
        }

        for objective in OBJECTIVE_COLUMNS:
            candidate[objective] = predictions[objective]

        candidates.append(candidate)

    return pd.DataFrame(candidates)


# =========================================================
# 4. SCORE AND PARETO RANKING
# =========================================================

def rank_candidates(df):
    results = df.copy()

    objective_scores = opt.normalize_objectives(results)

    results["weighted_score"] = (
        opt.calculate_weighted_score(objective_scores)
    )

    results["is_pareto_optimal"] = (
        opt.identify_pareto_candidates(results)
    )

    ranked = results.sort_values(
        by=["is_pareto_optimal", "weighted_score"],
        ascending=[False, False],
    ).reset_index(drop=True)

    ranked["rank"] = np.arange(1, len(ranked) + 1)

    return ranked


# =========================================================
# 5. CANDIDATE UTILITIES
# =========================================================

def candidate_to_dict(row):
    return {
        "rank": int(row["rank"]),
        "parameters": {
            col: float(row[col])
            for col in PARAMETER_COLUMNS
        },
        "predictions": {
            col: float(row[col])
            for col in OBJECTIVE_COLUMNS
        },
        "weighted_score": float(row["weighted_score"]),
        "is_pareto_optimal": bool(row["is_pareto_optimal"]),
    }


def parameter_difference(candidate_a, candidate_b):
    return {
        col: float(candidate_b[col] - candidate_a[col])
        for col in PARAMETER_COLUMNS
    }


def prediction_difference(candidate_a, candidate_b):
    return {
        col: float(candidate_b[col] - candidate_a[col])
        for col in OBJECTIVE_COLUMNS
    }



def nearest_candidate(source_candidate, target_df):
    """
    Mencari kandidat dengan jarak parameter terkecil.
    Setiap parameter dinormalisasi berdasarkan rentang fine grid.
    """

    target_df = target_df.copy()
    distances = []

    for _, row in target_df.iterrows():

        distance = 0.0

        for col in PARAMETER_COLUMNS:

            parameter_range = (
                max(FINE_GRID[col]) - min(FINE_GRID[col])
            )

            if parameter_range == 0:
                parameter_range = 1

            difference = (
                float(row[col]) - float(source_candidate[col])
            ) / parameter_range

            distance += difference ** 2

        distances.append(np.sqrt(distance))

    target_df["parameter_distance"] = distances

    return target_df.sort_values(
        "parameter_distance"
    ).iloc[0]



# =========================================================
# 6. RUN AUDIT
# =========================================================

def run_audit():

    print("\nStarting SISIQ Decision Consistency Audit...\n")

    # -----------------------------------------------------
    # Generate grids
    # -----------------------------------------------------

    original_df = generate_candidates(
        ORIGINAL_GRID,
        "original_grid",
    )

    fine_df = generate_candidates(
        FINE_GRID,
        "fine_search_grid",
    )

    print("Original candidate count:", len(original_df))
    print("Fine-search candidate count:", len(fine_df))

    # -----------------------------------------------------
    # Rank independently
    # -----------------------------------------------------

    original_ranked = rank_candidates(original_df)
    fine_ranked = rank_candidates(fine_df)

    original_best = original_ranked.iloc[0]
    fine_best = fine_ranked.iloc[0]

    # -----------------------------------------------------
    # Nearest original candidate to fine best
    # -----------------------------------------------------

    nearest_original = nearest_candidate(
        fine_best,
        original_ranked,
    )

    # -----------------------------------------------------
    # Compare best candidates
    # -----------------------------------------------------

    parameter_changes = parameter_difference(
        original_best,
        fine_best,
    )

    prediction_changes = prediction_difference(
        original_best,
        fine_best,
    )

    score_difference = (
        float(fine_best["weighted_score"])
        - float(original_best["weighted_score"])
    )

    # -----------------------------------------------------
    # Check exact grid overlap
    # -----------------------------------------------------

    original_keys = set(
        tuple(row[col] for col in PARAMETER_COLUMNS)
        for _, row in original_df.iterrows()
    )

    fine_best_key = tuple(
        fine_best[col] for col in PARAMETER_COLUMNS
    )

    fine_best_exists_in_original = (
        fine_best_key in original_keys
    )

    # -----------------------------------------------------
    # Fine search top 10
    # -----------------------------------------------------

    fine_top_10 = [
        candidate_to_dict(row)
        for _, row in fine_ranked.head(10).iterrows()
    ]

    # -----------------------------------------------------
    # Score gap
    # -----------------------------------------------------

    fine_top_1_score = float(
        fine_ranked.iloc[0]["weighted_score"]
    )

    fine_top_2_score = float(
        fine_ranked.iloc[1]["weighted_score"]
    )

    fine_top_5_score = float(
        fine_ranked.iloc[4]["weighted_score"]
    )

    gap_top_1_top_2 = (
        fine_top_1_score - fine_top_2_score
    )

    gap_top_1_top_5 = (
        fine_top_1_score - fine_top_5_score
    )

    # -----------------------------------------------------
    # Result
    # -----------------------------------------------------

    result = {
        "audit_name": (
            "Optimizer Decision Consistency Audit"
        ),

        "data_status": "synthetic_prototype",

        "warning": (
            "Predictions are generated from synthetic data. "
            "They are not experimentally validated material "
            "performance estimates or guaranteed optima."
        ),

        "candidate_counts": {
            "original_grid": len(original_df),
            "fine_search_grid": len(fine_df),
        },

        "original_grid_best": candidate_to_dict(
            original_best
        ),

        "fine_search_best": candidate_to_dict(
            fine_best
        ),

        "best_candidate_comparison": {
            "parameter_changes_fine_minus_original": (
                parameter_changes
            ),

            "prediction_changes_fine_minus_original": (
                prediction_changes
            ),

            "score_difference": score_difference,

            "fine_best_exists_in_original_grid": (
                fine_best_exists_in_original
            ),
        },

        "nearest_original_candidate_to_fine_best": {
            **candidate_to_dict(nearest_original),
            "parameter_distance": float(
                nearest_original["parameter_distance"]
            ),
        },

        "fine_search_score_gap": {
            "top_1_score": fine_top_1_score,
            "top_2_score": fine_top_2_score,
            "top_5_score": fine_top_5_score,
            "gap_top_1_to_top_2": gap_top_1_top_2,
            "gap_top_1_to_top_5": gap_top_1_top_5,
        },

        "fine_search_top_10": fine_top_10,

        "interpretation": {
            "score_comparison_note": (
                "Scores from independently normalized grids "
                "are not directly comparable as absolute "
                "performance metrics."
            ),

            "scientific_note": (
                "This audit checks consistency of model-based "
                "optimizer decisions, not real-world chemical "
                "validity or experimental material quality."
            ),
        },
    }

    # -----------------------------------------------------
    # Save JSON
    # -----------------------------------------------------

    json_path = REPORT_DIR / (
        "optimizer_decision_consistency.json"
    )

    with open(json_path, "w", encoding="utf-8") as file:
        json.dump(
            result,
            file,
            indent=4,
            ensure_ascii=False,
        )

    # -----------------------------------------------------
    # Save CSV
    # -----------------------------------------------------

    original_ranked.to_csv(
        REPORT_DIR / "original_grid_ranked.csv",
        index=False,
    )

    fine_ranked.to_csv(
        REPORT_DIR / "fine_search_ranked.csv",
        index=False,
    )

    # -----------------------------------------------------
    # Print summary
    # -----------------------------------------------------

    print("\nAUDIT COMPLETED\n")

    print("Original Grid Best:")
    print(json.dumps(
        result["original_grid_best"],
        indent=4,
    ))

    print("\nFine Search Best:")
    print(json.dumps(
        result["fine_search_best"],
        indent=4,
    ))

    print("\nBest Candidate Comparison:")
    print(json.dumps(
        result["best_candidate_comparison"],
        indent=4,
    ))

    print("\nNearest Original Candidate:")
    print(json.dumps(
        result["nearest_original_candidate_to_fine_best"],
        indent=4,
    ))

    print("\nFine Search Score Gap:")
    print(json.dumps(
        result["fine_search_score_gap"],
        indent=4,
    ))

    print("\nReports saved:")
    print(json_path)
    print(REPORT_DIR / "original_grid_ranked.csv")
    print(REPORT_DIR / "fine_search_ranked.csv")

    print("\nDISCLAIMER:")
    print(result["warning"])


# =========================================================
# 7. ENTRY POINT
# =========================================================

if __name__ == "__main__":
    run_audit()