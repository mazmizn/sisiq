from pathlib import Path
from itertools import product
import json

import joblib
import pandas as pd
from src.final_model_adapter import (
    predict_final_model,
    predict_final_model_batch,
)


# =========================================================
# SISIQ AI - MULTI-OBJECTIVE OPTIMIZATION ENGINE
# Version: 2.0
# Dataset: Synthetic Prototype
# =========================================================

BASE_DIR = Path(__file__).resolve().parent.parent

ENCODER_PATH = (
    BASE_DIR / "data" / "processed" / "categorical_encoder.joblib"
)

FEATURE_NAMES_PATH = (
    BASE_DIR / "data" / "processed" / "feature_names.json"
)

TARGET_NAMES_PATH = (
    BASE_DIR / "data" / "processed" / "target_names.json"
)


# ---------------------------------------------------------
# 1. LOAD MODEL AND PREPROCESSING COMPONENTS
# ---------------------------------------------------------

encoder = joblib.load(ENCODER_PATH)

with open(FEATURE_NAMES_PATH, "r", encoding="utf-8") as file:
    feature_names = json.load(file)

with open(TARGET_NAMES_PATH, "r", encoding="utf-8") as file:
    target_names = json.load(file)


# ---------------------------------------------------------
# 2. DEFINE FEATURES AND TARGETS
# ---------------------------------------------------------

numeric_features = [
    "precursor_moisture_pct",
    "precursor_ash_pct",
    "precursor_mineral_pct",
    "precursor_organic_pct",
    "precarbonization_temp_C",
    "precarbonization_time_min",
    "graphitization_temp_C",
    "graphitization_time_min",
    "heating_rate_C_min",
    "iron_catalyst_ratio_pct",
]

categorical_features = [
    "atmosphere",
    "demineralization_method",
    "purification_method",
]

target_columns = [
    "carbon_purity_pct",
    "production_yield_pct",
    "energy_consumption_kWh_kg",
    "residual_iron_pct",
]

if target_names != target_columns:
    raise ValueError(
        "Target names model tidak sesuai konfigurasi optimizer."
    )


# ---------------------------------------------------------
# 3. DEFINE OBJECTIVE WEIGHTS
# ---------------------------------------------------------
# Higher purity and yield are preferred.
# Lower energy and residual iron are preferred.
#
# Weights are configurable and sum to 1.
# This score is a prototype decision-support metric,
# not a validated industrial optimization objective.

OBJECTIVE_WEIGHTS = {
    "carbon_purity_pct": 0.35,
    "production_yield_pct": 0.25,
    "energy_consumption_kWh_kg": 0.20,
    "residual_iron_pct": 0.20,
}

if abs(sum(OBJECTIVE_WEIGHTS.values()) - 1.0) > 1e-9:
    raise ValueError(
        "Objective weights harus berjumlah 1."
    )


# ---------------------------------------------------------
# 4. PREPROCESS INPUT
# ---------------------------------------------------------

def prepare_input(input_data):

    missing_numeric = [
        feature
        for feature in numeric_features
        if feature not in input_data
    ]

    missing_categorical = [
        feature
        for feature in categorical_features
        if feature not in input_data
    ]

    if missing_numeric or missing_categorical:
        raise ValueError(
            "Input tidak lengkap. Missing numeric: "
            f"{missing_numeric}; missing categorical: "
            f"{missing_categorical}"
        )

    df = pd.DataFrame([input_data])

    numeric_data = df[numeric_features].copy()

    categorical_data = encoder.transform(
        df[categorical_features]
    )

    categorical_names = encoder.get_feature_names_out(
        categorical_features
    )

    categorical_df = pd.DataFrame(
        categorical_data,
        columns=categorical_names,
    )

    processed_data = pd.concat(
        [
            numeric_data.reset_index(drop=True),
            categorical_df.reset_index(drop=True),
        ],
        axis=1,
    )

    processed_data = processed_data.reindex(
        columns=feature_names,
        fill_value=0,
    )

    return processed_data


def prepare_input_batch(input_data_list):

    # Create DataFrame from all candidate inputs
    df = pd.DataFrame(input_data_list)

    missing_numeric = [
        feature
        for feature in numeric_features
        if feature not in df.columns
    ]

    missing_categorical = [
        feature
        for feature in categorical_features
        if feature not in df.columns
    ]

    if missing_numeric or missing_categorical:
        raise ValueError(
            "Input tidak lengkap. Missing numeric: "
            f"{missing_numeric}; missing categorical: "
            f"{missing_categorical}"
        )

    numeric_data = df[numeric_features].copy()

    # Encode categorical columns in one operation
    categorical_data = encoder.transform(
        df[categorical_features]
    )

    categorical_names = encoder.get_feature_names_out(
        categorical_features
    )

    categorical_df = pd.DataFrame(
        categorical_data,
        columns=categorical_names,
        index=df.index,
    )

    processed_data = pd.concat(
        [
            numeric_data,
            categorical_df,
        ],
        axis=1,
    )

    processed_data = processed_data.reindex(
        columns=feature_names,
        fill_value=0,
    )

    if processed_data.isnull().any().any():
        raise ValueError(
            "Processed batch contains missing values."
        )

    return processed_data


# ---------------------------------------------------------
# 5. PREDICT MULTIPLE MATERIAL OUTPUTS
# ---------------------------------------------------------

def predict_material(input_data):

    processed_input = prepare_input(input_data)

    predictions = predict_final_model(
        processed_input
    )

    return predictions


# ---------------------------------------------------------
# 6. NORMALIZE OBJECTIVE SCORES
# ---------------------------------------------------------

def normalize_objectives(df):

    scores = pd.DataFrame(index=df.index)

    # Higher is better
    scores["carbon_purity_pct"] = (
        df["carbon_purity_pct"]
    )

    scores["production_yield_pct"] = (
        df["production_yield_pct"]
    )

    # Lower is better, so reverse direction
    scores["energy_consumption_kWh_kg"] = (
        -df["energy_consumption_kWh_kg"]
    )

    scores["residual_iron_pct"] = (
        -df["residual_iron_pct"]
    )

    # Min-max normalization for comparable scales
    for column in scores.columns:

        minimum = scores[column].min()
        maximum = scores[column].max()

        if maximum == minimum:
            scores[column] = 1.0
        else:
            scores[column] = (
                scores[column] - minimum
            ) / (
                maximum - minimum
            )

    return scores


# ---------------------------------------------------------
# 7. CALCULATE WEIGHTED SCORE
# ---------------------------------------------------------

def calculate_weighted_score(scores):

    weighted_score = 0.0

    for target, weight in OBJECTIVE_WEIGHTS.items():

        weighted_score += (
            scores[target] * weight
        )

    return weighted_score


# ---------------------------------------------------------
# 8. IDENTIFY PARETO OPTIMAL CANDIDATES
# ---------------------------------------------------------

def identify_pareto_candidates(df):

    # Convert all objectives to maximization:
    # purity, yield, negative energy, negative residual iron

    objectives = df[
        [
            "carbon_purity_pct",
            "production_yield_pct",
            "energy_consumption_kWh_kg",
            "residual_iron_pct",
        ]
    ].copy()

    objectives["energy_consumption_kWh_kg"] *= -1
    objectives["residual_iron_pct"] *= -1

    values = objectives.to_numpy()

    pareto_mask = []

    for i in range(len(values)):

        dominated = False

        for j in range(len(values)):

            if i == j:
                continue

            # Candidate j dominates i if:
            # j is no worse in every objective
            # and strictly better in at least one.

            no_worse = (
                values[j] >= values[i]
            ).all()

            strictly_better = (
                values[j] > values[i]
            ).any()

            if no_worse and strictly_better:
                dominated = True
                break

        pareto_mask.append(not dominated)

    return pareto_mask



# ---------------------------------------------------------
# 8B. VALIDATE PARETO RESULTS
# ---------------------------------------------------------

def validate_pareto_results(df):

    parameter_columns = [
        "graphitization_temp_C",
        "graphitization_time_min",
        "heating_rate_C_min",
        "iron_catalyst_ratio_pct",
    ]

    # Check duplicate parameter combinations
    duplicate_count = int(
        df.duplicated(subset=parameter_columns).sum()
    )

    if duplicate_count > 0:
        raise ValueError(
            f"Ditemukan {duplicate_count} kandidat duplikat."
        )

    # Recalculate Pareto front independently
    expected_pareto_mask = (
        identify_pareto_candidates(df)
    )

    actual_pareto_mask = (
        df["is_pareto_optimal"].astype(bool).tolist()
    )

    # Check consistency of Pareto labels
    if actual_pareto_mask != expected_pareto_mask:
        raise ValueError(
            "Validasi Pareto gagal: label kandidat "
            "tidak sesuai hasil perhitungan ulang."
        )

    # Count candidates
    total_candidates = len(df)

    pareto_count = sum(expected_pareto_mask)

    non_pareto_count = (
        total_candidates - pareto_count
    )

    return {
        "status": "passed",
        "total_candidates": total_candidates,
        "unique_candidates": (
            total_candidates - duplicate_count
        ),
        "duplicate_count": duplicate_count,
        "pareto_count": pareto_count,
        "non_pareto_count": non_pareto_count,
        "pareto_labels_consistent": True,
    }



# ---------------------------------------------------------
# 8C. INDEPENDENT PARETO DOMINANCE AUDIT
# ---------------------------------------------------------

def audit_pareto_dominance(df):

    objective_columns = [
        "carbon_purity_pct",
        "production_yield_pct",
        "energy_consumption_kWh_kg",
        "residual_iron_pct",
    ]

    values = df[objective_columns].to_numpy(
        dtype=float,
        copy=True
    )

    # Convert all objectives to maximization.
    # Higher purity and yield are better.
    # Lower energy and residual iron are better.
    values[:, 2] *= -1
    values[:, 3] *= -1

    labels = df["is_pareto_optimal"].astype(bool).to_numpy()

    dominated_candidates = []
    incorrect_pareto_labels = []

    for i in range(len(values)):

        has_dominator = False

        # Independently search for another candidate
        # that dominates candidate i.

        for j in range(len(values)):

            if i == j:
                continue

            all_equal_or_better = True
            at_least_one_better = False

            for k in range(values.shape[1]):

                if values[j, k] < values[i, k]:
                    all_equal_or_better = False
                    break

                if values[j, k] > values[i, k]:
                    at_least_one_better = True

            if all_equal_or_better and at_least_one_better:

                has_dominator = True
                break

        # A Pareto candidate must not have a dominator.
        # A non-Pareto candidate must have a dominator.

        if labels[i] and has_dominator:

            incorrect_pareto_labels.append(i)

        elif not labels[i] and not has_dominator:

            dominated_candidates.append(i)

    status = (
        len(incorrect_pareto_labels) == 0
        and len(dominated_candidates) == 0
    )

    return {
        "status": "passed" if status else "failed",
        "audit_method": "independent_pairwise_dominance_check",
        "incorrect_pareto_labels": incorrect_pareto_labels,
        "undetected_pareto_candidates": dominated_candidates,
        "pareto_label_audit_passed": status,
    }



# ---------------------------------------------------------
# 9. OPTIMIZATION ENGINE
# ---------------------------------------------------------

def optimize_material(base_input, top_n=5):

    if top_n < 1:
        raise ValueError(
            "top_n harus minimal 1."
        )

    # Prototype parameter grid.
    # These ranges are simulation boundaries,
    # not experimentally validated recommendations.

    temperature_options = [800, 900, 1000, 1100]

    time_options = [60, 120, 180]

    heating_rate_options = [2, 5, 10]

    catalyst_options = [5, 10, 15]

    # -----------------------------------------------------
    # 9A. GENERATE CANDIDATES AND BATCH PREDICT OUTPUTS
    # -----------------------------------------------------

    candidate_inputs = []
    candidate_parameters = []

    combinations = product(
        temperature_options,
        time_options,
        heating_rate_options,
        catalyst_options,
    )

    for temp, time, heating_rate, catalyst in combinations:
        candidate = base_input.copy()
        candidate["graphitization_temp_C"] = temp
        candidate["graphitization_time_min"] = time
        candidate["heating_rate_C_min"] = heating_rate
        candidate["iron_catalyst_ratio_pct"] = catalyst

        candidate_inputs.append(candidate)
        candidate_parameters.append({
            "graphitization_temp_C": temp,
            "graphitization_time_min": time,
            "heating_rate_C_min": heating_rate,
            "iron_catalyst_ratio_pct": catalyst,
        })

    # Preprocess all 108 candidates in one batch
    processed_batch = prepare_input_batch(candidate_inputs)

    # Run model predictions for all candidates at once
    batch_predictions = predict_final_model_batch(processed_batch)

    if len(batch_predictions) != len(candidate_parameters):
        raise ValueError(
            "Jumlah hasil prediksi tidak sesuai jumlah kandidat: "
            f"{len(batch_predictions)} predictions, "
            f"{len(candidate_parameters)} candidates."
        )

    candidates = []

    for parameters, predictions in zip(
        candidate_parameters,
        batch_predictions,
    ):
        candidates.append({
            **parameters,
            "carbon_purity_pct": predictions["carbon_purity_pct"],
            "production_yield_pct": predictions["production_yield_pct"],
            "energy_consumption_kWh_kg": predictions[
                "energy_consumption_kWh_kg"
            ],
            "residual_iron_pct": predictions["residual_iron_pct"],
        })

    if len(candidates) != 108:
        raise ValueError(
            f"Expected 108 candidates, got {len(candidates)}."
        )

    results_df = pd.DataFrame(candidates)

    # -----------------------------------------------------
    # 9B. NORMALIZE OBJECTIVES
    # -----------------------------------------------------

    objective_scores = normalize_objectives(
        results_df
    )

    results_df["weighted_score"] = (
        calculate_weighted_score(
            objective_scores
        )
    )


    # -----------------------------------------------------
    # 9C. IDENTIFY PARETO FRONT
    # -----------------------------------------------------

    
    results_df["is_pareto_optimal"] = (
        identify_pareto_candidates(
            results_df
        )
    )

    pareto_validation = validate_pareto_results(
        results_df
    )

    pareto_audit = audit_pareto_dominance(
        results_df
    )

    if pareto_audit["status"] != "passed":
        raise ValueError(
            f"Independent Pareto audit failed: {pareto_audit}"
        )


    # -----------------------------------------------------
    # 9D. RANK CANDIDATES
    # -----------------------------------------------------

    ranked_candidates = results_df.sort_values(
        by=[
            "is_pareto_optimal",
            "weighted_score",
        ],
        ascending=[
            False,
            False,
        ],
    ).reset_index(drop=True)

    best_candidate = (
        ranked_candidates.iloc[0].to_dict()
    )

    top_candidates = (
        ranked_candidates.head(top_n).to_dict(
            orient="records"
        )
    )

    pareto_candidates = (
        ranked_candidates[
            ranked_candidates["is_pareto_optimal"]
        ].to_dict(
            orient="records"
        )
    )

    # -----------------------------------------------------
    # 9E. RETURN RESULTS
    # -----------------------------------------------------

    return {
        "project": "SISIQ AI",
        "model": "Hybrid Final Model",
        "model_type": "multi_target_ensemble",
        "optimization_method": (
            "Pareto ranking + weighted score"
        ),

        "optimization_targets": target_columns,

        "objective_weights": OBJECTIVE_WEIGHTS,

        "total_candidates": len(candidates),

        "pareto_candidate_count": len(
            pareto_candidates
        ),

        "pareto_validation": pareto_validation,

        "pareto_audit": pareto_audit,

        "data_status": "synthetic_prototype",

        "warning": (
            "Optimization is based on synthetic data "
            "and model predictions. Results are not "
            "experimentally validated. Weighted scores "
            "are prototype decision-support metrics."
        ),

        "best_candidate": best_candidate,

        "top_candidates": top_candidates,

        "pareto_candidates": pareto_candidates,
    }



# ---------------------------------------------------------
# 10. RUN OPTIMIZER DIRECTLY
# ---------------------------------------------------------

if __name__ == "__main__":

    print("Starting SISIQ AI Optimization Engine...")

    # Example prototype input
    sample_input = {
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

    result = optimize_material(sample_input)

    print("\nOptimization completed!")
    print(json.dumps(result, indent=4))