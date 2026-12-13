
"""
SISIQ AI - OPTIMIZER EXPLAINABILITY AUDIT
Audit 3: Weighted Score Contribution, Top Candidate Trade-offs,
Ranking Consistency, and Recommendation Explanation.

Dataset/model: Synthetic prototype.
This script does not modify the model or optimizer.
"""

from pathlib import Path
from itertools import product
import json

import pandas as pd

import optimize_graphitization as opt


# =========================================================
# 1. CONFIGURATION
# =========================================================

BASE_DIR = Path(__file__).resolve().parent.parent

OUTPUT_DIR = BASE_DIR / "reports"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

OUTPUT_JSON = OUTPUT_DIR / "optimizer_explainability.json"
OUTPUT_CSV = OUTPUT_DIR / "optimizer_explainability_top5.csv"

TOP_N = 5

OBJECTIVE_COLUMNS = [
    "carbon_purity_pct",
    "production_yield_pct",
    "energy_consumption_kWh_kg",
    "residual_iron_pct",
]

PARAMETER_COLUMNS = [
    "graphitization_temp_C",
    "graphitization_time_min",
    "heating_rate_C_min",
    "iron_catalyst_ratio_pct",
]

OBJECTIVE_LABELS = {
    "carbon_purity_pct": "Carbon Purity",
    "production_yield_pct": "Production Yield",
    "energy_consumption_kWh_kg": "Energy Consumption",
    "residual_iron_pct": "Residual Iron",
}

OBJECTIVE_DIRECTIONS = {
    "carbon_purity_pct": "maximize",
    "production_yield_pct": "maximize",
    "energy_consumption_kWh_kg": "minimize",
    "residual_iron_pct": "minimize",
}

BASE_INPUT = {
    "precursor_moisture_pct": 8.5,
    "precursor_ash_pct": 12.0,
    "precursor_mineral_pct": 10.0,
    "precursor_organic_pct": 65.0,
    "precarbonization_temp_C": 450,
    "precarbonization_time_min": 60,
    "graphitization_temp_C": 900,
    "graphitization_time_min": 120,
    "heating_rate_C_min": 5,
    "iron_catalyst_ratio_pct": 10,
    "demineralization_method": "Acid Washing",
    "purification_method": "Acid Washing",
    "atmosphere": "Nitrogen",
}


# =========================================================
# 2. GENERATE CANDIDATES
# =========================================================

def generate_candidates(base_input):

    temperature_options = [800, 900, 1000, 1100]
    time_options = [60, 120, 180]
    heating_rate_options = [2, 5, 10]
    catalyst_options = [5, 10, 15]

    candidates = []

    combinations = product(
        temperature_options,
        time_options,
        heating_rate_options,
        catalyst_options,
    )

    for temp, time, rate, catalyst in combinations:

        candidate_input = base_input.copy()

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


# =========================================================
# 3. CALCULATE OBJECTIVE CONTRIBUTIONS
# =========================================================

def calculate_contributions(df):

    normalized_scores = opt.normalize_objectives(df)

    contribution_df = pd.DataFrame(index=df.index)

    weights = opt.OBJECTIVE_WEIGHTS

    for objective in OBJECTIVE_COLUMNS:

        contribution_df[f"{objective}_normalized"] = (
            normalized_scores[objective]
        )

        contribution_df[f"{objective}_weight"] = (
            weights[objective]
        )

        contribution_df[f"{objective}_contribution"] = (
            normalized_scores[objective]
            * weights[objective]
        )

    contribution_df["recalculated_weighted_score"] = (
        contribution_df[
            [
                f"{objective}_contribution"
                for objective in OBJECTIVE_COLUMNS
            ]
        ].sum(axis=1)
    )

    return contribution_df


# =========================================================
# 4. RANK CANDIDATES
# =========================================================

def rank_candidates(df):

    results = df.copy()

    contribution_df = calculate_contributions(results)

    results = pd.concat(
        [
            results.reset_index(drop=True),
            contribution_df.reset_index(drop=True),
        ],
        axis=1,
    )

    results["weighted_score"] = (
        results["recalculated_weighted_score"]
    )

    results["is_pareto_optimal"] = (
        opt.identify_pareto_candidates(results)
    )

    results = results.sort_values(
        by=[
            "is_pareto_optimal",
            "weighted_score",
        ],
        ascending=[
            False,
            False,
        ],
    ).reset_index(drop=True)

    results.insert(
        0,
        "rank",
        range(1, len(results) + 1),
    )

    return results


# =========================================================
# 5. CHECK SCORE CONSISTENCY
# =========================================================

def validate_weighted_scores(df):

    errors = (
        df["weighted_score"]
        - df["recalculated_weighted_score"]
    ).abs()

    max_error = float(errors.max())

    return {
        "status": "passed" if max_error < 1e-10 else "failed",
        "max_absolute_score_error": max_error,
        "all_scores_consistent": max_error < 1e-10,
    }


# =========================================================
# 6. EXPLAIN BEST CANDIDATE
# =========================================================

def explain_candidate(candidate):

    explanations = []

    for objective in OBJECTIVE_COLUMNS:

        normalized_score = candidate[
            f"{objective}_normalized"
        ]

        weight = candidate[
            f"{objective}_weight"
        ]

        contribution = candidate[
            f"{objective}_contribution"
        ]

        direction = OBJECTIVE_DIRECTIONS[objective]

        explanations.append({
            "objective": OBJECTIVE_LABELS[objective],
            "raw_prediction": float(candidate[objective]),
            "optimization_direction": direction,
            "normalized_score": float(normalized_score),
            "weight": float(weight),
            "weighted_contribution": float(contribution),
            "contribution_percentage": float(
                contribution * 100
            ),
        })

    explanations.sort(
        key=lambda x: x["weighted_contribution"],
        reverse=True,
    )

    highest_contribution = explanations[0]
    lowest_contribution = explanations[-1]

    summary = (
        "Kandidat ini memperoleh ranking terbaik berdasarkan "
        "urutan Pareto-first dan weighted score. Objective "
        f"dengan kontribusi terbesar adalah "
        f"{highest_contribution['objective']}, sedangkan "
        f"kontribusi terkecil adalah "
        f"{lowest_contribution['objective']}. "
        "Interpretasi ini berlaku pada kandidat dan skala "
        "normalisasi yang digunakan dalam audit."
    )

    return {
        "objective_contributions": explanations,
        "highest_contribution_objective": (
            highest_contribution["objective"]
        ),
        "lowest_contribution_objective": (
            lowest_contribution["objective"]
        ),
        "summary": summary,
    }


# =========================================================
# 7. COMPARE TOP CANDIDATES
# =========================================================

def compare_top_candidates(top_df):

    comparison = []

    for _, candidate in top_df.iterrows():

        contribution_summary = {}

        for objective in OBJECTIVE_COLUMNS:

            contribution_summary[objective] = {
                "raw_prediction": float(candidate[objective]),
                "normalized_score": float(
                    candidate[f"{objective}_normalized"]
                ),
                "weighted_contribution": float(
                    candidate[f"{objective}_contribution"]
                ),
            }

        comparison.append({
            "rank": int(candidate["rank"]),
            "parameters": {
                column: float(candidate[column])
                for column in PARAMETER_COLUMNS
            },
            "predictions": {
                column: float(candidate[column])
                for column in OBJECTIVE_COLUMNS
            },
            "weighted_score": float(
                candidate["weighted_score"]
            ),
            "is_pareto_optimal": bool(
                candidate["is_pareto_optimal"]
            ),
            "objective_contributions": contribution_summary,
        })

    return comparison


# =========================================================
# 8. TRADE-OFF ANALYSIS
# =========================================================

def analyze_tradeoffs(top_df):

    best = top_df.iloc[0]

    analysis = []

    for _, candidate in top_df.iloc[1:].iterrows():

        differences = {}

        for objective in OBJECTIVE_COLUMNS:

            best_value = best[objective]
            candidate_value = candidate[objective]

            differences[objective] = float(
                candidate_value - best_value
            )

        analysis.append({
            "candidate_rank": int(candidate["rank"]),
            "weighted_score_difference": float(
                candidate["weighted_score"]
                - best["weighted_score"]
            ),
            "parameter_difference": {
                column: float(
                    candidate[column] - best[column]
                )
                for column in PARAMETER_COLUMNS
            },
            "prediction_difference_vs_best": differences,
        })

    return analysis


# =========================================================
# 9. RUN AUDIT
# =========================================================

def run_audit():

    print("Starting SISIQ Optimizer Explainability Audit...")

    candidates_df = generate_candidates(BASE_INPUT)

    ranked_df = rank_candidates(candidates_df)

    top_df = ranked_df.head(TOP_N).copy()

    score_validation = validate_weighted_scores(ranked_df)

    best_candidate = ranked_df.iloc[0].to_dict()

    explanation = explain_candidate(best_candidate)

    top_comparison = compare_top_candidates(top_df)

    tradeoff_analysis = analyze_tradeoffs(top_df)

    result = {
        "project": "SISIQ AI",
        "audit_name": "Optimizer Explainability Audit",
        "audit_version": "1.0",
        "data_status": "synthetic_prototype",
        "model": "RandomForestRegressor",
        "optimization_method": (
            "Pareto-first ranking + weighted score"
        ),
        "total_candidates": int(len(ranked_df)),
        "top_n": TOP_N,
        "objective_weights": opt.OBJECTIVE_WEIGHTS,
        "objective_directions": OBJECTIVE_DIRECTIONS,
        "score_validation": score_validation,
        "best_candidate": {
            "rank": int(best_candidate["rank"]),
            "parameters": {
                column: float(best_candidate[column])
                for column in PARAMETER_COLUMNS
            },
            "predictions": {
                column: float(best_candidate[column])
                for column in OBJECTIVE_COLUMNS
            },
            "weighted_score": float(
                best_candidate["weighted_score"]
            ),
            "is_pareto_optimal": bool(
                best_candidate["is_pareto_optimal"]
            ),
        },
        "best_candidate_explanation": explanation,
        "top_candidates_comparison": top_comparison,
        "tradeoff_analysis_vs_best": tradeoff_analysis,
        "limitations": [
            "Dataset is synthetic and not experimentally validated.",
            "Objective normalization depends on candidate grid ranges.",
            "Weighted score is a prototype decision-support metric.",
            "Pareto-first ranking means Pareto status takes priority over score.",
            "The audit uses the optimizer's original 108-candidate grid.",
            "Predictions are not validated physical material outcomes.",
        ],
    }

    # Save JSON report
    with open(
        OUTPUT_JSON,
        "w",
        encoding="utf-8",
    ) as file:

        json.dump(
            result,
            file,
            indent=4,
            ensure_ascii=False,
        )

    # Save Top 5 with individual contribution columns
    top_df.to_csv(
        OUTPUT_CSV,
        index=False,
    )

    print("\nAudit completed.")

    print("\nScore validation:")
    print(json.dumps(score_validation, indent=4))

    print("\nBest candidate:")
    print(json.dumps(
        result["best_candidate"],
        indent=4,
    ))

    print("\nBest candidate explanation:")
    print(json.dumps(
        explanation,
        indent=4,
        ensure_ascii=False,
    ))

    print("\nTop candidate comparison:")
    print(json.dumps(
        top_comparison,
        indent=4,
        ensure_ascii=False,
    ))

    print("\nTrade-off analysis:")
    print(json.dumps(
        tradeoff_analysis,
        indent=4,
        ensure_ascii=False,
    ))

    print(f"\nJSON report saved to: {OUTPUT_JSON}")
    print(f"Top 5 CSV saved to: {OUTPUT_CSV}")

    print("\nWARNING:")
    print(
        "All results are based on synthetic data "
        "and are not experimentally validated."
    )


if __name__ == "__main__":
    run_audit()