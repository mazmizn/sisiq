"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Award,
  Lightbulb,
  AlertTriangle,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { optimizeMaterial } from "@/lib/sisiq-api";
import type {
  MaterialInput,
  OptimizationResponse,
  OptimizationCandidate,
} from "@/lib/sisiq-api";

const OBJECTIVES = [
  "Tingkatkan keteraturan grafitik",
  "Kurangi residu abu & katalis",
  "Tingkatkan rendemen produksi",
  "Kurangi konsumsi energi",
];

const initialInput: MaterialInput = {
  precursor_moisture_pct: 8,
  precursor_ash_pct: 10,
  precursor_mineral_pct: 15,
  precursor_organic_pct: 67,
  precarbonization_temp_C: 500,
  precarbonization_time_min: 60,
  graphitization_temp_C: 900,
  graphitization_time_min: 120,
  heating_rate_C_min: 5,
  iron_catalyst_ratio_pct: 10,
  atmosphere: "argon",
  demineralization_method: "acid",
  purification_method: "acid",
};

export default function AiOptimizationPage() {
  const [input, setInput] = useState<MaterialInput>(initialInput);
  const [selectedObjectives, setSelectedObjectives] =
    useState<string[]>(OBJECTIVES);
  const [result, setResult] = useState<OptimizationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const updateInput = <K extends keyof MaterialInput>(
    key: K,
    value: MaterialInput[K],
  ) => {
    setInput((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const toggleObjective = (obj: string) => {
    setSelectedObjectives((prev) =>
      prev.includes(obj) ? prev.filter((x) => x !== obj) : [...prev, obj],
    );
  };

  async function handleRunOptimization(e: React.FormEvent) {
    e.preventDefault();

    setLoading(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const data = await optimizeMaterial(input);
      setResult(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal menjalankan SISIQ Optimization API.",
      );
    } finally {
      setLoading(false);
    }
  }

  const best = result?.best_candidate;

  const metricCards = [
    {
      label: "Carbon Purity",
      value: best?.carbon_purity_pct,
      unit: "%",
      color: "text-light-primary",
    },
    {
      label: "Production Yield",
      value: best?.production_yield_pct,
      unit: "%",
      color: "text-green-700",
    },
    {
      label: "Energy Consumption",
      value: best?.energy_consumption_kWh_kg,
      unit: "kWh/kg",
      color: "text-orange-700",
    },
    {
      label: "Residual Iron",
      value: best?.residual_iron_pct,
      unit: "%",
      color: "text-red-700",
    },
  ];

  const candidateRows: OptimizationCandidate[] = result?.top_candidates ?? [];

  return (
    <AppShell
      title="Optimasi Grafitisasi AI"
      subtitle="Sistem pendukung keputusan untuk rekomendasi parameter eksperimen grafitisasi katalitik"
      statusText="Fitur Inti AI"
      statusVariant="ai"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* INPUT */}
        <section className="lg:col-span-5 bg-light-surface rounded-md border border-light-outline-variant p-6 flex flex-col gap-4">
          <header className="border-b border-light-outline-variant pb-4">
            <h2 className="font-headline text-lg font-semibold text-navy">
              Parameter &amp; Target Optimasi
            </h2>
            <p className="font-body text-xs text-light-on-surface-variant mt-1">
              Atur parameter sintesis untuk mencari kombinasi optimal
              berdasarkan prediksi multi-output SISIQ AI.
            </p>
          </header>

          <form
            onSubmit={handleRunOptimization}
            className="flex flex-col gap-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Suhu Grafitisasi (°C)
                </span>
                <input
                  type="number"
                  min={700}
                  max={1200}
                  value={input.graphitization_temp_C}
                  onChange={(e) =>
                    updateInput("graphitization_temp_C", Number(e.target.value))
                  }
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-mono text-sm"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Waktu Tahan (menit)
                </span>
                <input
                  type="number"
                  min={30}
                  max={240}
                  value={input.graphitization_time_min}
                  onChange={(e) =>
                    updateInput(
                      "graphitization_time_min",
                      Number(e.target.value),
                    )
                  }
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-mono text-sm"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Heating Rate (°C/min)
                </span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={input.heating_rate_C_min}
                  onChange={(e) =>
                    updateInput("heating_rate_C_min", Number(e.target.value))
                  }
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-mono text-sm"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Rasio Katalis Besi (%)
                </span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={input.iron_catalyst_ratio_pct}
                  onChange={(e) =>
                    updateInput(
                      "iron_catalyst_ratio_pct",
                      Number(e.target.value),
                    )
                  }
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-mono text-sm"
                />
              </label>

              <div className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Jenis Prekursor
                </span>
                <div className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-sm">
                  Sisik Ikan
                </div>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Atmosfer
                </span>
                <select
                  value={input.atmosphere}
                  onChange={(e) => updateInput("atmosphere", e.target.value)}
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-sm"
                >
                  <option value="argon">Argon</option>
                  <option value="nitrogen">Nitrogen</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Demineralisasi
                </span>
                <select
                  value={input.demineralization_method}
                  onChange={(e) =>
                    updateInput("demineralization_method", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-sm"
                >
                  <option value="acid">Acid</option>
                  <option value="water">Water</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Purifikasi
                </span>
                <select
                  value={input.purification_method}
                  onChange={(e) =>
                    updateInput("purification_method", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-sm"
                >
                  <option value="acid">Acid</option>
                  <option value="water">Water</option>
                </select>
              </label>
            </div>

            <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-2">
              <span className="font-label text-xs font-semibold text-navy">
                Target Optimasi
              </span>

              <p className="font-body text-xs text-light-on-surface-variant">
                Target ini untuk konfigurasi dan visualisasi. Optimizer backend
                menggunakan Pareto ranking dan weighted score.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {OBJECTIVES.map((obj) => (
                  <label
                    key={obj}
                    className="flex items-center gap-2 p-2 rounded bg-light-surface-container-low border border-light-outline-variant cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedObjectives.includes(obj)}
                      onChange={() => toggleObjective(obj)}
                    />
                    <span className="font-body text-xs text-light-on-surface">
                      {obj}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded bg-light-error-container border border-light-error p-3 flex items-start gap-2 text-light-on-error-container text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded bg-light-primary text-light-on-primary disabled:opacity-60 font-label text-sm font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="w-[18px] h-[18px] animate-spin" />
                  Menjalankan Optimasi AI...
                </>
              ) : (
                <>
                  <Sparkles className="w-[18px] h-[18px]" />
                  Run AI Optimization
                </>
              )}
            </button>
          </form>
        </section>

        {/* RESULTS */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          <article className="bg-light-surface rounded-md border border-light-outline-variant p-6 shadow-sm flex flex-col gap-4">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary-container text-light-on-primary-container">
                  <Award className="w-5 h-5" />
                </span>
                <div>
                  <span className="font-label text-[11px] font-semibold text-light-primary tracking-wide block">
                    HASIL OPTIMASI MODEL
                  </span>
                  <h2 className="font-headline text-lg font-semibold text-navy">
                    {result ? "Kandidat Terbaik" : "Belum Ada Hasil"}
                  </h2>
                </div>
              </div>

              {result && (
                <span className="px-3 py-1 rounded bg-light-secondary-container text-navy font-mono text-xs">
                  {result.total_candidates} kandidat
                </span>
              )}
            </header>

            <p className="font-body text-sm text-light-on-surface bg-light-surface-container-low p-3 rounded border border-light-outline-variant">
              {result
                ? `${result.optimization_method} — ${result.pareto_candidate_count} kandidat berada pada Pareto front.`
                : "Jalankan optimasi untuk mendapatkan rekomendasi parameter dan prediksi karakteristik material."}
            </p>

            {/* BEST PARAMETER */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                ["Suhu", best?.graphitization_temp_C, "°C"],
                ["Waktu", best?.graphitization_time_min, "min"],
                ["Heating Rate", best?.heating_rate_C_min, "°C/min"],
                ["Katalis Fe", best?.iron_catalyst_ratio_pct, "%"],
              ].map(([label, value, unit]) => (
                <div
                  key={String(label)}
                  className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant"
                >
                  <span className="font-label text-[11px] font-semibold text-light-on-surface-variant block">
                    {label}
                  </span>
                  <span className="font-mono text-base font-semibold text-navy">
                    {value ?? "-"} {unit}
                  </span>
                </div>
              ))}
            </div>

            {/* PREDICTION METRICS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {metricCards.map((metric) => (
                <div
                  key={metric.label}
                  className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant"
                >
                  <span className="font-label text-[11px] font-semibold text-light-on-surface-variant block">
                    {metric.label}
                  </span>
                  <span
                    className={`font-mono text-base font-bold ${metric.color}`}
                  >
                    {metric.value !== undefined
                      ? Number(metric.value).toFixed(2)
                      : "-"}{" "}
                    <span className="text-xs font-normal">{metric.unit}</span>
                  </span>
                </div>
              ))}
            </div>

            {/* SCORE */}
            <div className="rounded bg-light-primary-container p-4">
              <span className="font-label text-xs text-light-on-primary-container">
                Weighted Score Kandidat Terbaik
              </span>
              <p className="font-mono text-2xl font-bold text-light-on-primary-container">
                {best?.weighted_score !== undefined
                  ? best.weighted_score.toFixed(4)
                  : "-"}
              </p>
            </div>

            {/* TOP CANDIDATES TABLE */}
            <div className="overflow-x-auto rounded border border-light-outline-variant">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    {[
                      "Rank",
                      "Suhu °C",
                      "Waktu min",
                      "Heating Rate",
                      "Fe %",
                      "Purity %",
                      "Yield %",
                      "Energy",
                      "Pareto",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-3 py-2.5 font-label text-xs font-semibold text-navy whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-light-outline-variant">
                  {candidateRows.map((c, i) => (
                    <tr
                      key={`${c.graphitization_temp_C}-${c.graphitization_time_min}-${c.heating_rate_C_min}-${c.iron_catalyst_ratio_pct}`}
                    >
                      <td className="px-3 py-2 font-mono text-sm">{i + 1}</td>
                      <td className="px-3 py-2 font-mono text-sm">
                        {c.graphitization_temp_C}
                      </td>
                      <td className="px-3 py-2 font-mono text-sm">
                        {c.graphitization_time_min}
                      </td>
                      <td className="px-3 py-2 font-mono text-sm">
                        {c.heating_rate_C_min}
                      </td>
                      <td className="px-3 py-2 font-mono text-sm">
                        {c.iron_catalyst_ratio_pct}
                      </td>
                      <td className="px-3 py-2 font-mono text-sm font-bold text-light-primary">
                        {c.carbon_purity_pct.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 font-mono text-sm">
                        {c.production_yield_pct.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 font-mono text-sm">
                        {c.energy_consumption_kWh_kg.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {c.is_pareto_optimal ? "✓" : "-"}
                      </td>
                    </tr>
                  ))}

                  {!result && (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-4 py-8 text-center text-sm text-light-on-surface-variant"
                      >
                        Hasil kandidat muncul setelah optimasi dijalankan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* EXPLANATION */}
            <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-1.5">
              <h3 className="font-label text-xs font-semibold text-navy flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-light-primary" />
                Metode Optimasi
              </h3>
              <p className="font-body text-sm text-light-on-surface-variant">
                {result
                  ? `Optimizer mengevaluasi ${result.total_candidates} kombinasi parameter dan mengurutkan kandidat berdasarkan Pareto optimality serta weighted score.`
                  : "Optimizer mengevaluasi kombinasi suhu, waktu tahan, heating rate, dan rasio katalis Fe."}
              </p>
            </div>

            {/* WARNING */}
            <div className="rounded bg-warning-container border border-warning p-4 flex items-start gap-3 text-on-warning-container">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="font-body text-sm font-medium leading-relaxed">
                {result?.warning ??
                  "SISIQ saat ini merupakan prototype berbasis data sintetis."}{" "}
                Hasil belum tervalidasi melalui eksperimen laboratorium dan
                tidak boleh dianggap sebagai jaminan performa material.
              </p>
            </div>
          </article>
        </section>
      </div>
    </AppShell>
  );
}