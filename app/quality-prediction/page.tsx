"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import {
  predictMaterial,
  type MaterialInput,
  type PredictionResponse,
} from "@/lib/sisiq-api";

const initialInput: MaterialInput = {
  precursor_moisture_pct: 8.5,
  precursor_ash_pct: 12,
  precursor_mineral_pct: 10,
  precursor_organic_pct: 75,
  precarbonization_temp_C: 450,
  precarbonization_time_min: 60,
  graphitization_temp_C: 900,
  graphitization_time_min: 90,
  heating_rate_C_min: 5,
  iron_catalyst_ratio_pct: 10,
  atmosphere: "Nitrogen",
  demineralization_method: "Water",
  purification_method: "Acid Washing",
};

export default function MaterialQualityPredictionPage() {
  const [input, setInput] = useState<MaterialInput>(initialInput);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function updateInput<K extends keyof MaterialInput>(
    key: K,
    value: MaterialInput[K],
  ) {
    setInput((prev) => ({ ...prev, [key]: value }));
  }

  async function handlePredict() {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const prediction = await predictMaterial(input);
      setResult(prediction);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menghubungi SISIQ AI",
      );
    } finally {
      setLoading(false);
    }
  }

  const numberFields = [
    {
      key: "precursor_moisture_pct",
      label: "Precursor Moisture",
      unit: "%",
    },
    {
      key: "precursor_ash_pct",
      label: "Precursor Ash",
      unit: "%",
    },
    {
      key: "precursor_mineral_pct",
      label: "Precursor Mineral",
      unit: "%",
    },
    {
      key: "precursor_organic_pct",
      label: "Precursor Organic",
      unit: "%",
    },
    {
      key: "precarbonization_temp_C",
      label: "Precarbonization Temperature",
      unit: "°C",
    },
    {
      key: "precarbonization_time_min",
      label: "Precarbonization Time",
      unit: "min",
    },
    {
      key: "graphitization_temp_C",
      label: "Graphitization Temperature",
      unit: "°C",
    },
    {
      key: "graphitization_time_min",
      label: "Graphitization Time",
      unit: "min",
    },
    {
      key: "heating_rate_C_min",
      label: "Heating Rate",
      unit: "°C/min",
    },
    {
      key: "iron_catalyst_ratio_pct",
      label: "Iron Catalyst Ratio",
      unit: "%",
    },
  ] as const;

  const predictionCards = result
    ? [
        {
          label: "Carbon Purity",
          value: result.predictions.carbon_purity_pct,
          unit: "%",
        },
        {
          label: "Production Yield",
          value: result.predictions.production_yield_pct,
          unit: "%",
        },
        {
          label: "Energy Consumption",
          value: result.predictions.energy_consumption_kWh_kg,
          unit: "kWh/kg",
        },
        {
          label: "Residual Iron",
          value: result.predictions.residual_iron_pct,
          unit: "%",
        },
      ]
    : [];

  return (
    <AppShell
      title="Prediksi Kualitas Material"
      subtitle="AI-driven material quality prediction based on precursor and graphitization parameters"
      statusText="ML Prototype"
    >
      <section className="bg-light-surface rounded-md border border-light-outline-variant p-6">
        <header className="mb-6">
          <h2 className="font-headline text-lg font-semibold text-navy">
            Material & Process Parameters
          </h2>
          <p className="font-body text-xs text-light-on-surface-variant mt-1">
            Masukkan parameter material dan proses untuk memprediksi empat
            indikator kualitas menggunakan SISIQ AI Hybrid Ensemble, yang
            mengombinasikan Random Forest, Gradient Boosting, dan Extra Trees
            untuk menghasilkan prediksi multi-target.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {numberFields.map((field) => (
            <label key={field.key} className="flex flex-col gap-2">
              <span className="font-label text-xs font-semibold text-navy">
                {field.label} ({field.unit})
              </span>

              <input
                type="number"
                step="any"
                value={input[field.key]}
                onChange={(e) => updateInput(field.key, Number(e.target.value))}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-sm text-navy focus:outline-none focus:border-light-primary"
              />
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div className="flex flex-col gap-2">
            <span className="font-label text-xs font-semibold text-navy">
              Feedstock
            </span>

            <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-sm text-navy">
              Generic Fish Scales
            </div>
          </div>

          <label className="flex flex-col gap-2">
            <span className="font-label text-xs font-semibold text-navy">
              Atmosphere
            </span>

            <select
              value={input.atmosphere}
              onChange={(e) => updateInput("atmosphere", e.target.value)}
              className="rounded-md border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-sm text-navy"
            >
              <option value="Nitrogen">Nitrogen</option>
              <option value="Argon">Argon</option>
            </select>
          </label>

          <label className="flex flex-col gap-2">
            <span className="font-label text-xs font-semibold text-navy">
              Demineralization Method
            </span>

            <select
              value={input.demineralization_method}
              onChange={(e) =>
                updateInput("demineralization_method", e.target.value)
              }
              className="rounded-md border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-sm text-navy"
            >
              <option value="Water">Water</option>
              <option value="Acid Washing">Acid Washing</option>
              <option value="Unknown">Unknown</option>
            </select>
          </label>

          <label className="flex flex-col gap-2">
            <span className="font-label text-xs font-semibold text-navy">
              Purification Method
            </span>

            <select
              value={input.purification_method}
              onChange={(e) =>
                updateInput("purification_method", e.target.value)
              }
              className="rounded-md border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-sm text-navy"
            >
              <option value="Acid Washing">Acid Washing</option>
              <option value="Water">Water</option>
              <option value="Unknown">Unknown</option>
            </select>
          </label>
        </div>

        <button
          onClick={handlePredict}
          disabled={loading}
          className="mt-6 w-full md:w-auto rounded-md bg-navy px-6 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "AI Processing..." : "Run AI Prediction"}
        </button>
      </section>

      {error && (
        <section className="mt-4 rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </section>
      )}

      {result && (
        <section className="mt-6 bg-light-surface rounded-md border border-light-outline-variant p-6">
          <header className="mb-5">
            <span className="font-label text-xs font-semibold text-light-on-surface-variant">
              MULTI-OUTPUT ML PREDICTION
            </span>

            <h2 className="mt-1 font-headline text-lg font-semibold text-navy">
              Predicted Material Properties
            </h2>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {predictionCards.map((card) => (
              <div
                key={card.label}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-4"
              >
                <span className="font-label text-xs font-semibold text-light-on-surface-variant">
                  {card.label}
                </span>

                <div className="mt-3 flex items-end gap-1.5">
                  <span className="font-mono text-3xl font-bold text-navy">
                    {card.value.toFixed(2)}
                  </span>

                  <span className="font-mono text-sm text-light-on-surface-variant mb-1">
                    {card.unit}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-md bg-light-primary-container p-3 text-sm text-light-on-primary-container">
            Model: {result.model} | Type: {result.model_type}
          </div>

          <p className="mt-4 text-xs text-light-on-surface-variant">
            Status: {result.data_status}
          </p>

          <p className="mt-2 text-xs text-amber-700">{result.warning}</p>
        </section>
      )}

      <section className="mt-6 rounded-md border border-light-outline-variant bg-light-surface p-5">
        <h3 className="font-title text-sm font-semibold text-navy">
          Experimental Validation
        </h3>

        <p className="mt-2 text-xs text-light-on-surface-variant">
          Actual laboratory measurements are not yet available. SISIQ AI
          currently operates as a synthetic-data prototype. Predicted values
          should not be interpreted as experimentally validated material
          performance or real battery performance guarantees.
        </p>
      </section>
    </AppShell>
  );
}