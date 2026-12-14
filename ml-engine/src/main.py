from src.final_model_adapter import predict_final_model
from pathlib import Path
from dotenv import load_dotenv
import json
import os

import joblib
import pandas as pd
from dotenv import load_dotenv
from supabase import create_client

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from src.auth import require_authenticated_user
from src.optimize_graphitization import optimize_material

from src.raw_material_assessment import (
    RawMaterialInput,
    evaluate_raw_material,
)

env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(env_path)

# Load environment variables from ml-engine/.env
load_dotenv(Path(__file__).resolve().parent / ".env")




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
def predict(
    data: MaterialInput,
    user_id: str = Depends(require_authenticated_user),
):
    try:
        input_encoded = prepare_input(data)

        predictions = predict_final_model(input_encoded)

        prediction_results = {
            target: round(float(predictions[target]), 4)
            for target in target_columns
        }

        # Simpan hasil prediksi ke Supabase
        supabase = get_supabase_client()

        record = {
            "user_id": user_id,
            "input_data": data.model_dump(),
            "predictions": prediction_results,
            "model": "Hybrid Final Model",
            "data_status": "synthetic_prototype",
            "scientific_validation": False,
        }

        saved_record = (
            supabase.table("prediction_history")
            .insert(record)
            .execute()
        )

        return {
            "project": "SISIQ AI",
            "model": "Hybrid Final Model",
            "model_type": "multi_target_ensemble",
            "predictions": prediction_results,
            "data_status": "synthetic_prototype",
            "scientific_validation": False,
            "saved": True,
            "database_id": (
                saved_record.data[0]["id"]
                if saved_record.data else None
            ),
            "warning": (
                "Predictions are based on synthetic data. "
                "Results are not experimentally validated."
            ),
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}",
        )


@app.get("/prediction/history")
def get_prediction_history(
    limit: int = 50,
    user_id: str = Depends(require_authenticated_user),
):
    try:
        if limit < 1 or limit > 200:
            raise HTTPException(
                status_code=422,
                detail="limit harus antara 1 dan 200",
            )

        supabase = get_supabase_client()

        response = (
            supabase.table("prediction_history")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )

        return {
            "project": "SISIQ AI",
            "count": len(response.data),
            "items": response.data,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve prediction history: {str(e)}",
        )


# ---------------------------------------------------------
# 9. OPTIMIZATION ENDPOINT + SUPABASE HISTORY
# ---------------------------------------------------------

@app.post("/optimize")
def optimize_material_endpoint(
    data: MaterialInput,
    user_id: str = Depends(require_authenticated_user),
):
    try:
        input_data = data.model_dump()
        result = optimize_material(input_data)

        # Simpan seluruh response optimizer sebagai JSONB agar top/Pareto
        # candidates dan audit metadata tetap bisa ditampilkan di dashboard.
        record = {
            "user_id": user_id,
            "input_data": input_data,
            "optimization_result": result,
            "model": result.get("model", "Hybrid Final Model"),
            "data_status": result.get("data_status", "synthetic_prototype"),
            "scientific_validation": result.get("scientific_validation", False),
        }

        supabase = get_supabase_client()
        saved_response = (
            supabase.table("optimization_history")
            .insert(record)
            .execute()
        )
        saved_record = saved_response.data[0] if saved_response.data else {}

        # Pertahankan response optimizer yang dipakai frontend, tambahkan
        # status penyimpanan dan ID record.
        response_data = dict(result)
        response_data["saved"] = True
        response_data["database_id"] = saved_record.get("id")
        return response_data

    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Optimization failed: {str(e)}",
        )


@app.get("/optimization/history")
def get_optimization_history(
    limit: int = 50,
    user_id: str = Depends(require_authenticated_user),
):
    try:
        if limit < 1 or limit > 200:
            raise HTTPException(
                status_code=422,
                detail="limit harus antara 1 dan 200",
            )

        supabase = get_supabase_client()
        response = (
            supabase.table("optimization_history")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )

        return {
            "project": "SISIQ AI",
            "module": "Optimization History",
            "count": len(response.data),
            "items": response.data,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve optimization history: {str(e)}",
        )


# =========================================================
# RAW MATERIAL ASSESSMENT
# =========================================================

def get_supabase_client():
    """Create a Supabase client using backend-only environment variables."""
    supabase_url = os.getenv("SUPABASE_URL")
    supabase_key = os.getenv("SUPABASE_KEY")

    if not supabase_url or not supabase_key:
        raise HTTPException(
            status_code=503,
            detail="SISIQ data storage is not configured on the backend.",
        )

    return create_client(supabase_url, supabase_key)


@app.post("/raw-material/assess")
def assess_raw_material(
    data: RawMaterialInput,
    user_id: str = Depends(require_authenticated_user),
):
    try:
        # Keep the existing prototype rule-based assessment unchanged.
        result = evaluate_raw_material(data)

        supabase = get_supabase_client()
        record = {
            "user_id": user_id,
            "batch_id": result["id"],
            "mass_kg": result["massKg"],
            "moisture_pct": result["moisturePct"],
            "mineral_pct": result["mineralPct"],
            "ash_pct": result["ashPct"],
            "organic_pct": result["organicPct"],
            "grade": result["grade"],
            "assessment_result": result,
            "evaluation_method": result["evaluationMethod"],
            "data_status": result["dataStatus"],
            "scientific_validation": result["scientificValidation"],
        }

        insert_response = (
            supabase.table("raw_material_assessments")
            .insert(record)
            .execute()
        )
        saved_record = insert_response.data[0] if insert_response.data else {}

        return {
            "project": "SISIQ AI",
            "module": "Raw Material Assessment",
            "result": result,
            "saved": True,
            "databaseId": saved_record.get("id"),
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Raw material assessment failed: {str(e)}",
        )


@app.get("/raw-material/history")
def get_raw_material_history(
    limit: int = 50,
    user_id: str = Depends(require_authenticated_user),
):
    try:
        if limit < 1 or limit > 200:
            raise HTTPException(
                status_code=422,
                detail="limit harus antara 1 dan 200",
            )

        supabase = get_supabase_client()
        response = (
            supabase.table("raw_material_assessments")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )

        return {
            "project": "SISIQ AI",
            "module": "Raw Material Assessment History",
            "count": len(response.data),
            "items": response.data,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve raw material history: {str(e)}",
        )



# =========================================================
# PERSISTENT LAB VALIDATION RESULTS (BATCH MONITORING)
# =========================================================

class LabResultInput(BaseModel):
    prediction_id: str = Field(..., min_length=1)
    lab_score: float = Field(..., ge=0.0, le=100.0)


@app.post("/lab-results")
def save_lab_result(
    data: LabResultInput,
    user_id: str = Depends(require_authenticated_user),
):
    try:
        supabase = get_supabase_client()
        prediction = (
            supabase.table("prediction_history")
            .select("id")
            .eq("id", data.prediction_id)
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )
        if not prediction.data:
            raise HTTPException(
                status_code=404,
                detail="Prediction was not found for the authenticated user.",
            )

        record = {
            "user_id": user_id,
            "prediction_id": data.prediction_id,
            "lab_score": round(float(data.lab_score), 1),
            "provenance": "manual_lab_entry",
        }
        response = (
            supabase.table("lab_results")
            .upsert(record, on_conflict="prediction_id")
            .execute()
        )
        saved_record = response.data[0] if response.data else record
        return {
            "project": "SISIQ AI",
            "saved": True,
            "item": saved_record,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to save lab result: {str(e)}",
        )


@app.get("/lab-results")
def get_lab_results(
    limit: int = 200,
    user_id: str = Depends(require_authenticated_user),
):
    try:
        if limit < 1 or limit > 500:
            raise HTTPException(
                status_code=422,
                detail="limit harus antara 1 dan 500",
            )
        supabase = get_supabase_client()
        response = (
            supabase.table("lab_results")
            .select("*")
            .eq("user_id", user_id)
            .order("updated_at", desc=True)
            .limit(limit)
            .execute()
        )
        return {
            "project": "SISIQ AI",
            "count": len(response.data),
            "items": response.data,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve lab results: {str(e)}",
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
        "model_type": "multi_target_ensemble",
        "targets": target_columns,
        "data_status": "synthetic_prototype",
    }