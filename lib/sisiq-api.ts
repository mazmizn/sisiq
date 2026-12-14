import { getSupabaseAccessToken } from "@/lib/supabase/client";

const API_URL =
  process.env.NEXT_PUBLIC_SISIQ_API_URL || "http://127.0.0.1:8000";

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

  atmosphere: string;
  demineralization_method: string;
  purification_method: string;
}

export interface PredictionValues {
  carbon_purity_pct: number;
  production_yield_pct: number;
  energy_consumption_kWh_kg: number;
  residual_iron_pct: number;
}

export interface PredictionResponse {
  project: string;
  model: string;
  model_type: string;
  predictions: PredictionValues;
  data_status: string;
  scientific_validation: boolean;
  saved: boolean;
  database_id: string | null;
  warning: string;
}

export interface OptimizationCandidate {
  graphitization_temp_C: number;
  graphitization_time_min: number;
  heating_rate_C_min: number;
  iron_catalyst_ratio_pct: number;

  carbon_purity_pct: number;
  production_yield_pct: number;
  energy_consumption_kWh_kg: number;
  residual_iron_pct: number;

  weighted_score: number;
  is_pareto_optimal: boolean;
}

export interface OptimizationResponse {
  project: string;
  model: string;
  model_type: string;
  optimization_method: string;

  optimization_targets: string[];

  objective_weights: {
    carbon_purity_pct: number;
    production_yield_pct: number;
    energy_consumption_kWh_kg: number;
    residual_iron_pct: number;
  };

  total_candidates: number;
  pareto_candidate_count: number;

  data_status: string;
  warning: string;

  best_candidate: OptimizationCandidate;
  top_candidates: OptimizationCandidate[];
  pareto_candidates: OptimizationCandidate[];
}

// ==========================================
// API REQUEST HANDLER
// ==========================================

async function apiRequest<T>(
  endpoint: string,
  input: MaterialInput,
): Promise<T> {
  try {
    const accessToken = await getSupabaseAccessToken();
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      let detail = response.statusText;

      try {
        const errorData = await response.json();
        detail = errorData.detail || detail;
      } catch {
        // Gunakan statusText jika response error bukan JSON
      }

      throw new Error(`API Error ${response.status}: ${detail}`);
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Gagal menghubungi SISIQ AI: ${error.message}`);
    }

    throw new Error("Terjadi kesalahan saat menghubungi SISIQ AI.");
  }
}

// ==========================================
// PREDICTION API
// ==========================================

export async function predictMaterial(
  input: MaterialInput,
): Promise<PredictionResponse> {
  return apiRequest<PredictionResponse>("/predict", input);
}

// ==========================================
// OPTIMIZATION API
// ==========================================

export async function optimizeMaterial(
  input: MaterialInput,
): Promise<OptimizationResponse> {
  return apiRequest<OptimizationResponse>("/optimize", input);
}

// ==========================================
// HISTORY & MONITORING API (SUPABASE)
// ==========================================

export interface PredictionHistoryItem {
  id: string;
  created_at: string;
  input_data: Partial<MaterialInput> & Record<string, unknown>;
  predictions: PredictionValues & Record<string, number>;
  model?: string;
  data_status?: string;
  scientific_validation?: boolean;
}

export interface PredictionHistoryResponse {
  project: string;
  count: number;
  items: PredictionHistoryItem[];
}

export interface OptimizationHistoryItem {
  id: string;
  created_at: string;
  input_data: Partial<MaterialInput> & Record<string, unknown>;
  optimization_result: OptimizationResponse;
  model?: string;
  data_status?: string;
  scientific_validation?: boolean;
}

export interface OptimizationHistoryResponse {
  project: string;
  module: string;
  count: number;
  items: OptimizationHistoryItem[];
}

export interface RawMaterialHistoryItem {
  id: string;
  created_at: string;
  input_data: Record<string, unknown>;
  assessment_result: {
    overall_suitability_score?: number;
    readiness_grade?: string;
    suitability_label?: string;
    [key: string]: unknown;
  };
  data_status?: string;
  scientific_validation?: boolean;
}

export interface RawMaterialHistoryResponse {
  project: string;
  module: string;
  count: number;
  items: RawMaterialHistoryItem[];
}

async function apiGet<T>(endpoint: string): Promise<T> {
  try {
    const accessToken = await getSupabaseAccessToken();
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      let errorDetail = `HTTP ${response.status}`;
      try {
        const errorJson = await response.json();
        errorDetail = errorJson?.detail || errorJson?.message || errorDetail;
      } catch {
        // Ignore JSON parse error on error response
      }
      throw new Error(errorDetail);
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Gagal mengambil data SISIQ AI: ${error.message}`);
    }
    throw new Error("Terjadi kesalahan saat mengambil data SISIQ AI.");
  }
}

export async function getPredictionHistory(
  limit = 50,
): Promise<PredictionHistoryResponse> {
  return apiGet<PredictionHistoryResponse>(`/prediction/history?limit=${limit}`);
}

export async function getOptimizationHistory(
  limit = 50,
): Promise<OptimizationHistoryResponse> {
  return apiGet<OptimizationHistoryResponse>(
    `/optimization/history?limit=${limit}`,
  );
}

export async function getRawMaterialHistory(
  limit = 50,
): Promise<RawMaterialHistoryResponse> {
  return apiGet<RawMaterialHistoryResponse>(
    `/raw-material/history?limit=${limit}`,
  );
}

// ==========================================
// LAB VALIDATION RESULTS API (SUPABASE)
// ==========================================

export interface LabResultItem {
  id?: string;
  prediction_id: string;
  lab_score: number;
  provenance: string;
  created_at?: string;
  updated_at?: string;
}

export interface LabResultsResponse {
  project: string;
  count: number;
  items: LabResultItem[];
}

export interface SaveLabResultResponse {
  project: string;
  saved: boolean;
  item: LabResultItem;
}

export async function getLabResults(limit = 200): Promise<LabResultsResponse> {
  return apiGet<LabResultsResponse>(`/lab-results?limit=${limit}`);
}

export async function saveLabResult(
  predictionId: string,
  labScore: number,
): Promise<SaveLabResultResponse> {
  try {
    const accessToken = await getSupabaseAccessToken();
    const response = await fetch(`${API_URL}/lab-results`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        prediction_id: predictionId,
        lab_score: labScore,
      }),
    });

    if (!response.ok) {
      let errorDetail = `HTTP ${response.status}`;
      try {
        const errorJson = await response.json();
        errorDetail = errorJson?.detail || errorJson?.message || errorDetail;
      } catch {
        // Ignore JSON parse error on error response
      }
      throw new Error(errorDetail);
    }

    return (await response.json()) as SaveLabResultResponse;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Gagal menyimpan hasil lab: ${error.message}`);
    }
    throw new Error("Terjadi kesalahan saat menyimpan hasil lab.");
  }
}