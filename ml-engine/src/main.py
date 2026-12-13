from src.final_model_adapter import predict_final_model
from pathlib import Path
import json
import os

import joblib
import pandas as pd

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from src.optimize_graphitization import optimize_material


# =========================================================
# SISIQ AI - MULTI-OUTPUT PREDICTION API
# Version: 2.0
# Dataset: Synthetic Prototype
# =========================================================


# ---------------------------------------------------------
# 1. SETUP PATH
# ---------------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent

FEATURE_PATH = (
    BASE_DIR / "data" / "processed" / "feature_names.json"
)

TARGET_PATH = (
    BASE_DIR / "data" / "processed" / "target_names.json"
)

ENCODER_PATH = (
    BASE_DIR / "data" / "processed" / "categorical_encoder.joblib"
)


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


# ---------------------------------------------------------
# 3. LOAD MODEL AND PREPROCESSING COMPONENTS
# ---------------------------------------------------------

required_files = [
    FEATURE_PATH,
    TARGET_PATH,
    ENCODER_PATH,
]

for file_path in required_files:
    if not file_path.exists():
        raise FileNotFoundError(
            f"Required model file not found: {file_path}"
        )

encoder = joblib.load(ENCODER_PATH)

with open(
    FEATURE_PATH,
    "r",
    encoding="utf-8",
) as file:
    feature_names = json.load(file)

with open(
    TARGET_PATH,
    "r",
    encoding="utf-8",
) as file:
    saved_target_names = json.load(file)

if saved_target_names != target_columns:
    raise ValueError(
        "Target names tidak sesuai dengan konfigurasi API."
    )

if len(feature_names) != 18:
    raise ValueError(
        f"Expected 18 model features, got {len(feature_names)}."
    )


# ---------------------------------------------------------
# 4. CREATE API
# ---------------------------------------------------------

app = FastAPI(
    title="SISIQ AI Prediction API",
    description=(
        "AI-based multi-output material prediction "
        "and process optimization prototype."
    ),
    version="2.0.0",
)


# ---------------------------------------------------------
# 5. CORS CONFIGURATION
# ---------------------------------------------------------

FRONTEND_URLS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://mazmizn.github.io",
]

extra_origin = os.getenv("FRONTEND_URL")

if extra_origin:
    FRONTEND_URLS.append(
        extra_origin.rstrip("/")
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_URLS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------
# 6. INPUT DATA SCHEMA
# ---------------------------------------------------------

class MaterialInput(BaseModel):

    precursor_moisture_pct: float = Field(
        ge=0,
        le=100,
    )

    precursor_ash_pct: float = Field(
        ge=0,
        le=100,
    )

    precursor_mineral_pct: float = Field(
        ge=0,
        le=100,
    )

    precursor_organic_pct: float = Field(
        ge=0,
        le=100,
    )

    precarbonization_temp_C: float = Field(
        gt=0,
    )

    precarbonization_time_min: float = Field(
        gt=0,
    )

    graphitization_temp_C: float = Field(
        gt=0,
    )

    graphitization_time_min: float = Field(
        gt=0,
    )

    heating_rate_C_min: float = Field(
        gt=0,
    )

    iron_catalyst_ratio_pct: float = Field(
        ge=0,
        le=100,
    )

    atmosphere: str

    demineralization_method: str

    purification_method: str


# ---------------------------------------------------------
# 7. PREPARE INPUT
# ---------------------------------------------------------

def prepare_input(data: MaterialInput):

    input_data = pd.DataFrame(
        [data.model_dump()]
    )

    input_numeric = input_data[
        numeric_features
    ].copy()

    input_categorical = encoder.transform(
        input_data[categorical_features]
    )

    encoded_feature_names = (
        encoder.get_feature_names_out(
            categorical_features
        )
    )

    encoded_df = pd.DataFrame(
        input_categorical,
        columns=encoded_feature_names,
    )

    processed_input = pd.concat(
        [
            input_numeric.reset_index(drop=True),
            encoded_df.reset_index(drop=True),
        ],
        axis=1,
    )

    processed_input = processed_input.reindex(
        columns=feature_names,
        fill_value=0,
    )

    if processed_input.isnull().any().any():
        raise ValueError(
            "Processed input contains missing values."
        )

    return processed_input



# ---------------------------------------------------------
# 8. PREDICTION ENDPOINT - HYBRID FINAL MODEL
# ---------------------------------------------------------

@app.post("/predict")
def predict(data: MaterialInput):

    try:
        input_encoded = prepare_input(data)

        predictions = predict_final_model(
            input_encoded
        )

        prediction_results = {
            target: round(
                float(predictions[target]),
                4,
            )
            for target in target_columns
        }

        return {
            "project": "SISIQ AI",
            "model": "Hybrid Final Model",
            "model_type": "multi_target_ensemble",
            "predictions": prediction_results,
            "data_status": "synthetic_prototype",
            "scientific_validation": False,
            "warning": (
                "Predictions are based on synthetic data. "
                "Results are not experimentally validated "
                "and must not be interpreted as real "
                "material performance guarantees."
            ),
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}",
        )


# ---------------------------------------------------------
# 9. OPTIMIZATION ENDPOINT
# ---------------------------------------------------------

@app.post("/optimize")
def optimize_material_endpoint(
    data: MaterialInput,
):

    try:
        result = optimize_material(
            data.model_dump()
        )

        return result

    except ValueError as e:
        raise HTTPException(
            status_code=422,
            detail=str(e),
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Optimization failed: {str(e)}",
        )


# ---------------------------------------------------------
# 10. HEALTH CHECK
# ---------------------------------------------------------

@app.get("/")
def home():

    return {
        "project": "SISIQ AI",
        "message": (
            "SISIQ AI Multi-Output Prediction API "
            "is running."
        ),
        "status": "online",
        "version": "2.0.0",
        "model_type": "multi_output_regression",
        "targets": target_columns,
        "data_status": "synthetic_prototype",
    }