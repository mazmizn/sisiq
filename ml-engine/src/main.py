from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path

import joblib
import json
import pandas as pd

from fastapi import FastAPI
from pydantic import BaseModel, Field


# =========================
# 1. SETUP PATH
# =========================

BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "models" / "carbon_purity_rf.joblib"
FEATURE_PATH = BASE_DIR / "data" / "processed" / "feature_names.json"


# =========================
# 2. LOAD MODEL
# =========================

model = joblib.load(MODEL_PATH)

with open(FEATURE_PATH, "r") as file:
    feature_names = json.load(file)


# =========================
# 3. CREATE API
# =========================

app = FastAPI(
    title="SISIQ AI Prediction API",
    description="AI-based carbon purity prediction prototype",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================
# 4. INPUT DATA SCHEMA
# =========================

class MaterialInput(BaseModel):
    precursor_moisture_pct: float = Field(ge=0, le=100)
    precursor_ash_pct: float = Field(ge=0, le=100)
    precursor_mineral_pct: float = Field(ge=0, le=100)
    precursor_organic_pct: float = Field(ge=0, le=100)

    precarbonization_temp_C: float = Field(gt=0)
    precarbonization_time_min: float = Field(gt=0)

    graphitization_temp_C: float = Field(gt=0)
    graphitization_time_min: float = Field(gt=0)

    heating_rate_C_min: float = Field(gt=0)
    iron_catalyst_ratio_pct: float = Field(ge=0, le=100)

    fish_species: str
    atmosphere: str
    demineralization_method: str
    purification_method: str


# =========================
# 5. PREPARE INPUT
# =========================

def prepare_input(data: MaterialInput):

    input_data = pd.DataFrame([data.model_dump()])

    input_encoded = pd.get_dummies(input_data)

    input_encoded = input_encoded.reindex(
        columns=feature_names,
        fill_value=0
    )

    return input_encoded


# =========================
# 6. PREDICTION ENDPOINT
# =========================

@app.post("/predict")
def predict(data: MaterialInput):

    input_encoded = prepare_input(data)

    prediction = model.predict(input_encoded)[0]

    return {
        "project": "SISIQ AI",
        "model": "Random Forest Regressor",
        "target": "carbon_purity_pct",
        "predicted_carbon_purity_pct": round(float(prediction), 2),
        "data_status": "synthetic_prototype",
        "warning": "Prediction based on synthetic dataset. Not experimentally validated."
    }


# =========================
# 7. HEALTH CHECK
# =========================

@app.get("/")
def home():

    return {
        "message": "SISIQ AI Prediction API is running",
        "status": "online"
    }