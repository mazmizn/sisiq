const API_URL = "http://127.0.0.1:8000";

export interface MaterialInput {
  precursor_moisture_pct: number;
  precursor_ash_pct: number;
  precursor_mineral_pct: number;
  precursor_organic_pct: number;

  precarbonization_temp_C: number;
  precarbonization_time_min: number;

  graphitization_temp_C: number;
  graphitization_time_min: number;

  heating_rate_C_min: number;
  iron_catalyst_ratio_pct: number;

  fish_species: string;
  atmosphere: string;
  demineralization_method: string;
  purification_method: string;
}

export interface PredictionResponse {
  project: string;
  model: string;
  target: string;
  predicted_carbon_purity_pct: number;
  data_status: string;
  warning: string;
}

export async function predictMaterial(
  input: MaterialInput,
): Promise<PredictionResponse> {
  try {
    const response = await fetch(`${API_URL}/predict`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      throw new Error(
        `SISIQ API Error: ${response.status} ${response.statusText}`,
      );
    }

    return await response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Gagal menghubungi SISIQ AI: ${error.message}`);
    }

    throw new Error("Terjadi kesalahan saat menjalankan prediksi.");
  }
}