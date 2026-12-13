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
  "Tingkatkan carbon purity",
  "Tingkatkan production yield",
  "Kurangi energy consumption",
  "Minimalkan residual iron",
];

export default function AiOptimizationPage() {
  const [tempC, setTempC] = useState(950);
  const [timeMin, setTimeMin] = useState(120);
  const [heatingRate, setHeatingRate] = useState(5);
  const [catalystPct, setCatalystPct] = useState(5);

  const [pretreatment, setPretreatment] = useState("Acid");
  const [purification, setPurification] = useState("Water");
  const [atmosphere, setAtmosphere] = useState("Nitrogen");

  const [selectedObjectives, setSelectedObjectives] =
    useState<string[]>(OBJECTIVES);

  const [result, setResult] = useState<OptimizationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [highlightPanel, setHighlightPanel] = useState(false);

  const toggleObjective = (obj: string) =>
    setSelectedObjectives((prev) =>
      prev.includes(obj) ? prev.filter((x) => x !== obj) : [...prev, obj],
    );

  async function handleRunOptimization(e: React.FormEvent) {
    e.preventDefault();

    setLoading(true);
    setErrorMsg(null);
    setResult(null);

    const input: MaterialInput = {
      // Data karakteristik prekursor masih berupa asumsi prototipe.
      precursor_moisture_pct: 8.5,
      precursor_ash_pct: 12,
      precursor_mineral_pct: 10,
      precursor_organic_pct: 65,

      // Kondisi pra-karbonisasi
      precarbonization_temp_C: 450,
      precarbonization_time_min: 60,

      // Parameter grafitisasi dari UI
      graphitization_temp_C: tempC,
      graphitization_time_min: timeMin,
      heating_rate_C_min: heatingRate,
      iron_catalyst_ratio_pct: catalystPct,

      // Kategori input mengikuti contoh kategori encoder backend
      atmosphere: atmosphere,
      demineralization_method: pretreatment,
      purification_method: purification,
    };

    try {
      const data = await optimizeMaterial(input);

      setResult(data);
      setHighlightPanel(true);

      window.setTimeout(() => setHighlightPanel(false), 700);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Koneksi ke backend gagal. Pastikan FastAPI berjalan di localhost:8000.",
      );
    } finally {
      setLoading(false);
    }
  }

  const best = result?.best_candidate;

  function formatValue(value: number, digits = 2) {
    return value.toFixed(digits);
  }

  function renderCandidateMetrics(candidate: OptimizationCandidate) {
    return [
      {
        label: "Carbon Purity",
        value: formatValue(candidate.carbon_purity_pct),
        unit: "%",
      },
      {
        label: "Production Yield",
        value: formatValue(candidate.production_yield_pct),
        unit: "%",
      },
      {
        label: "Energy Consumption",
        value: formatValue(candidate.energy_consumption_kWh_kg, 3),
        unit: "kWh/kg",
      },
      {
        label: "Residual Iron",
        value: formatValue(candidate.residual_iron_pct),
        unit: "%",
      },
    ];
  }

  return (
    <AppShell
      title="Optimasi Grafitisasi AI"
      subtitle="Sistem pendukung keputusan untuk rekomendasi parameter eksperimen grafitisasi katalitik"
      statusText="Fitur Inti AI"
      statusVariant="ai"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-light-surface rounded-md border border-light-outline-variant p-6 flex flex-col gap-4">
          <header className="border-b border-light-outline-variant pb-4">
            <h2 className="font-headline text-lg font-semibold text-navy">
              Parameter &amp; Target Optimasi
            </h2>

            <p className="font-body text-xs text-light-on-surface-variant mt-0.5">
              Masukkan kondisi dasar material dan jalankan pencarian kandidat
              berdasarkan empat target prediksi ML.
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
                  value={tempC}
                  onChange={(e) => setTempC(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-mono text-[13px]"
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
                  value={timeMin}
                  onChange={(e) => setTimeMin(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-mono text-[13px]"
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
                  value={heatingRate}
                  onChange={(e) => setHeatingRate(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-mono text-[13px]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Rasio Katalis Besi (%)
                </span>

                <input
                  type="number"
                  step="0.5"
                  min={1}
                  max={15}
                  value={catalystPct}
                  onChange={(e) => setCatalystPct(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-mono text-[13px]"
                />
              </label>

              <div className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Jenis Prekursor
                </span>

                <div className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-body text-sm text-light-on-surface">
                  Generic Fish Scales
                </div>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Metode Demineralisasi
                </span>

                <select
                  value={pretreatment}
                  onChange={(e) => setPretreatment(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-body text-sm"
                >
                  <option value="Acid">Acid Washing</option>
                  <option value="Water">Water Washing</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Metode Purifikasi
                </span>

                <select
                  value={purification}
                  onChange={(e) => setPurification(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-body text-sm"
                >
                  <option value="Water">Water Washing</option>
                  <option value="Acid">Acid Washing</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-navy">
                  Jenis Atmosfer
                </span>

                <select
                  value={atmosphere}
                  onChange={(e) => setAtmosphere(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface font-body text-sm"
                >
                  <option value="Nitrogen">Gas Nitrogen (N₂)</option>
                  <option value="Argon">Gas Argon (Ar)</option>
                </select>
              </label>
            </div>

            <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-2">
              <span className="font-label text-xs font-semibold text-navy">
                Objektif Target Optimasi
              </span>

              <p className="font-body text-xs text-light-on-surface-variant">
                Optimizer backend menggunakan empat target dengan bobot tetap.
                Checkbox di bawah hanya untuk menandai fokus tampilan, belum
                mengubah bobot atau proses perhitungan optimizer.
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

              {result && (
                <div className="mt-2 rounded border border-light-outline-variant p-3 text-xs text-light-on-surface-variant">
                  <p className="font-semibold text-navy">
                    Backend Objective Weights
                  </p>

                  <p className="mt-2">
                    Purity: {result.objective_weights.carbon_purity_pct}
                  </p>

                  <p>Yield: {result.objective_weights.production_yield_pct}</p>

                  <p>
                    Energy: {result.objective_weights.energy_consumption_kWh_kg}
                  </p>

                  <p>
                    Residual Iron: {result.objective_weights.residual_iron_pct}
                  </p>
                </div>
              )}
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
                  Menganalisis Parameter AI...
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

        <section
          className={`lg:col-span-7 flex flex-col gap-4 transition-all duration-300 ${
            highlightPanel ? "ring-2 ring-light-primary rounded-md" : ""
          }`}
        >
          <article className="bg-light-surface rounded-md border border-light-primary p-6 shadow-sm flex flex-col gap-4">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary-container text-light-on-primary-container">
                  <Award className="w-5 h-5" />
                </span>

                <div>
                  <span className="font-label text-[11px] font-semibold text-light-primary tracking-wide block">
                    Hasil Optimasi Model
                  </span>

                  <h2 className="font-headline text-lg font-semibold text-navy">
                    {result ? "Kandidat Terbaik" : "Belum Ada Hasil Optimasi"}
                  </h2>
                </div>
              </div>

              {result && (
                <span className="px-3 py-1 rounded bg-light-secondary-container text-navy font-mono text-[11px]">
                  {result.total_candidates} kombinasi diuji
                </span>
              )}
            </header>

            <p className="font-body text-sm text-light-on-surface bg-light-surface-container-low p-3 rounded border border-light-outline-variant">
              {result
                ? `${result.optimization_method}: kandidat diranking berdasarkan empat target prediksi dan weighted score.`
                : "Jalankan optimasi untuk mengirim input ke ML backend dan melihat rekomendasi."}
            </p>

            {best && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    ["Suhu Rekomendasi", best.graphitization_temp_C, "°C"],
                    ["Waktu Tahan", best.graphitization_time_min, "mnt"],
                    ["Heating Rate", best.heating_rate_C_min, "°C/min"],
                    ["Katalis Besi (Fe)", best.iron_catalyst_ratio_pct, "%"],
                  ].map(([label, value, unit]) => (
                    <div
                      key={String(label)}
                      className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant"
                    >
                      <span className="font-label text-[11px] font-semibold text-light-on-surface-variant block">
                        {label}
                      </span>

                      <span className="font-mono text-base font-semibold text-navy">
                        {value} {unit}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {renderCandidateMetrics(best).map((metric) => (
                    <div
                      key={metric.label}
                      className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant"
                    >
                      <span className="font-label text-[11px] font-semibold text-light-on-surface-variant block">
                        {metric.label}
                      </span>

                      <span className="font-mono text-base font-semibold text-navy">
                        {metric.value} {metric.unit}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant">
                    <span className="font-label text-[11px] font-semibold text-light-on-surface-variant block">
                      Weighted Score
                    </span>

                    <span className="font-mono text-xl font-bold text-navy">
                      {best.weighted_score.toFixed(4)}
                    </span>

                    <p className="text-xs text-light-on-surface-variant mt-1">
                      Skor relatif kandidat, bukan persentase keberhasilan.
                    </p>
                  </div>

                  <div className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant">
                    <span className="font-label text-[11px] font-semibold text-light-on-surface-variant block">
                      Pareto Status
                    </span>

                    <span className="font-mono text-xl font-bold text-navy">
                      {best.is_pareto_optimal ? "Pareto Optimal" : "Non-Pareto"}
                    </span>

                    <p className="text-xs text-light-on-surface-variant mt-1">
                      {result.pareto_candidate_count} kandidat Pareto dari{" "}
                      {result.total_candidates} kandidat.
                    </p>
                  </div>
                </div>
              </>
            )}

            <div className="overflow-x-auto rounded border border-light-outline-variant">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    {[
                      "Rank",
                      "Suhu °C",
                      "Waktu mnt",
                      "Heating Rate",
                      "Fe %",
                      "Purity %",
                      "Yield %",
                      "Energy",
                      "Iron %",
                      "Score",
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
                  {result?.top_candidates.map((c, i) => (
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
                        {c.energy_consumption_kWh_kg.toFixed(3)}
                      </td>

                      <td className="px-3 py-2 font-mono text-sm">
                        {c.residual_iron_pct.toFixed(3)}
                      </td>

                      <td className="px-3 py-2 font-mono text-sm">
                        {c.weighted_score.toFixed(4)}
                      </td>

                      <td className="px-3 py-2 text-xs whitespace-nowrap">
                        {c.is_pareto_optimal ? "Yes" : "No"}
                      </td>
                    </tr>
                  ))}

                  {!result && (
                    <tr>
                      <td
                        colSpan={11}
                        className="px-4 py-8 text-center text-sm text-light-on-surface-variant"
                      >
                        Hasil kandidat muncul setelah optimasi dijalankan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-1.5">
              <h3 className="font-label text-xs font-semibold text-navy flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-light-primary" />
                Why this recommendation?
              </h3>

              <p className="font-body text-sm text-light-on-surface-variant">
                {result
                  ? `Optimizer mengevaluasi ${result.total_candidates} kombinasi. Kandidat terbaik dipilih berdasarkan weighted score dari purity, yield, energy consumption, dan residual iron.`
                  : "Optimizer akan mengevaluasi kombinasi suhu, waktu tahan, heating rate, dan rasio katalis Fe menggunakan model multi-output ML."}
              </p>

              {result && (
                <p className="font-body text-xs text-light-on-surface-variant mt-1">
                  Bobot: Purity {result.objective_weights.carbon_purity_pct} |
                  Yield {result.objective_weights.production_yield_pct} | Energy{" "}
                  {result.objective_weights.energy_consumption_kWh_kg} | Iron{" "}
                  {result.objective_weights.residual_iron_pct}
                </p>
              )}
            </div>

            <div className="rounded bg-warning-container border border-warning p-4 flex items-start gap-3 text-on-warning-container">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />

              <p className="font-body text-sm font-medium leading-relaxed">
                {result?.warning ?? "Data model saat ini merupakan prototipe."}{" "}
                Prediksi berbasis data sintetis dan belum tervalidasi eksperimen
                laboratorium. Weighted score merupakan metrik keputusan
                prototipe, bukan jaminan performa material.
              </p>
            </div>
          </article>
        </section>
      </div>
    </AppShell>
  );
}
