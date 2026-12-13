
from pydantic import BaseModel, Field


class RawMaterialInput(BaseModel):
    id: str = Field(min_length=1)
    source: str = "Sisik Ikan"

    massKg: float = Field(gt=0)
    moisturePct: float = Field(ge=0, le=100)
    mineralPct: float = Field(ge=0, le=100)
    ashPct: float = Field(ge=0, le=100)
    organicPct: float = Field(ge=0, le=100)


def evaluate_raw_material(data: RawMaterialInput):
    if (
        data.ashPct <= 32
        and data.moisturePct <= 10
        and data.organicPct >= 48
    ):
        grade = "Good"

        pretreatment = (
            "Kandidat preprocessing standar berdasarkan "
            "aturan prototype. Kebutuhan demineralisasi "
            "dan pengeringan perlu dikonfirmasi melalui "
            "pengujian material."
        )

        issues = (
            "Tidak ada kendala signifikan berdasarkan "
            "aturan prototype. Belum tervalidasi "
            "dengan eksperimen laboratorium."
        )

    elif data.ashPct <= 38 and data.moisturePct <= 14:
        grade = "Moderate"

        pretreatment = (
            "Evaluasi kebutuhan demineralisasi dan "
            "pengeringan tambahan berdasarkan "
            "karakterisasi material."
        )

        issues = (
            "Potensi kendala kadar abu atau air. "
            "Dampak aktual terhadap rendemen "
            "belum tervalidasi."
        )

    else:
        grade = "Poor"

        pretreatment = (
            "Evaluasi preprocessing, demineralisasi, "
            "dan pengeringan sebelum material "
            "dipertimbangkan untuk karbonisasi."
        )

        issues = (
            "Potensi residu mineral tinggi atau "
            "fraksi organik rendah. Perlu "
            "karakterisasi material lebih lanjut."
        )

    return {
        **data.model_dump(),
        "source": "Sisik Ikan",
        "grade": grade,
        "pretreatment": pretreatment,
        "issues": issues,
        "evaluatedAt": "Data Simulasi",
        "evaluationMethod": "Rule-Based QC",
        "dataStatus": "synthetic_prototype",
        "scientificValidation": False,
    }