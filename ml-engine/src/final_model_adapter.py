
from pathlib import Path

import joblib
import numpy as np


BASE_DIR = Path(__file__).resolve().parent.parent

HYBRID_MODEL_PATH = (
    BASE_DIR / "models" / "final" / "hybrid_model_bundle.joblib"
)

RF_MODEL_PATH = (
    BASE_DIR / "models" / "final" / "multioutput_random_forest.joblib"
)

TARGET_COLUMNS = [
    "carbon_purity_pct",
    "production_yield_pct",
    "energy_consumption_kWh_kg",
    "residual_iron_pct",
]

# Model yang dipilih berdasarkan hasil Audit 6E
MODEL_SELECTION = {
    "carbon_purity_pct": "RandomForest",
    "production_yield_pct": "RandomForest",
    "energy_consumption_kWh_kg": "GradientBoosting",
    "residual_iron_pct": "ExtraTrees",
}


class SISIQFinalModel:

    def __init__(self):
        self.rf_model = None
        self.hybrid_models = None

        if not RF_MODEL_PATH.exists():
            raise FileNotFoundError(
                f"RF model tidak ditemukan: {RF_MODEL_PATH}"
            )

        self.rf_model = joblib.load(RF_MODEL_PATH)

        if HYBRID_MODEL_PATH.exists():
            bundle = joblib.load(HYBRID_MODEL_PATH)

            # Sesuaikan struktur jika bundle berisi metadata tambahan
            if isinstance(bundle, dict):
                self.hybrid_models = bundle.get("models", bundle)
            else:
                self.hybrid_models = bundle

        self.validate_models()

    def validate_models(self):

        if self.rf_model is None:
            raise ValueError("Random Forest model belum dimuat.")

        if self.hybrid_models is not None:

            for target, model_name in MODEL_SELECTION.items():

                if target not in self.hybrid_models:
                    raise KeyError(
                        f"Model hybrid tidak memiliki target {target}"
                    )

    def predict(self, processed_input):

        rf_prediction = self.rf_model.predict(
            processed_input
        )[0]

        predictions = {
            target: float(value)
            for target, value in zip(
                TARGET_COLUMNS,
                rf_prediction,
            )
        }

        # Override target yang memakai model Hybrid
        if self.hybrid_models is not None:

            for target, model_name in MODEL_SELECTION.items():

                model = self.hybrid_models[target]

                value = model.predict(
                    processed_input
                )[0]

                predictions[target] = float(value)

        values = np.array(
            [predictions[target] for target in TARGET_COLUMNS]
        )

        if not np.isfinite(values).all():
            raise ValueError(
                "Model menghasilkan nilai NaN atau Infinity."
            )

        return predictions


final_model = SISIQFinalModel()


def predict_final_model(processed_input):

    return final_model.predict(
        processed_input
    )