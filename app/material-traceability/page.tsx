'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  QrCode,
  FlaskConical,
  Cpu,
  FileText,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  getPredictionHistory,
  getLabResults,
  PredictionHistoryItem,
  LabResultItem,
} from '@/lib/sisiq-api';

type ProvenanceType = 'ai_prediction';
type StageState = 'completed' | 'not_recorded';

interface PassportStage {
  step: string;
  title: string;
  state: StageState;
  detail: string;
}

interface MaterialPassport {
  id: string;
  shortId: string;
  provenance: ProvenanceType;
  validationStatus: 'Menunggu Uji Lab' | 'Hasil Lab Tersimpan';
  createdAt: string;
  feedstockSource: string;
  modelName: string;
  processParams: {
    temperatureC?: number;
    timeMin?: number;
    feCatalystPct?: number;
    heatingRate?: number;
  };
  aiPredictions: {
    carbonPurityPct?: number;
    yieldPct?: number;
    energyKwhPerKg?: number;
    betSurfaceArea?: number;
  };
  labResult: {
    score: number;
    provenance: string;
    updatedAt?: string;
  } | null;
  stages: PassportStage[];
}

function mapPredictionToPassport(
  item: PredictionHistoryItem,
  index: number,
  labMap: Map<string, LabResultItem>
): MaterialPassport {
  const input = item.input_data || {};
  const pred = item.predictions || {};
  const shortId = `PRED-${String(item.id).slice(0, 6).toUpperCase() || index + 1}`;
  const savedLab = labMap.get(item.id);

  const tempC =
    input.temperature_c !== undefined ? Number(input.temperature_c) : undefined;
  const timeMin =
    input.time_min !== undefined ? Number(input.time_min) : undefined;
  const fePct =
    input.fe_catalyst_pct !== undefined
      ? Number(input.fe_catalyst_pct)
      : undefined;

  return {
    id: item.id,
    shortId,
    provenance: 'ai_prediction',
    validationStatus: savedLab ? 'Hasil Lab Tersimpan' : 'Menunggu Uji Lab',
    createdAt: item.created_at
      ? new Date(item.created_at).toLocaleString('id-ID')
      : '—',
    feedstockSource: String(
      input.raw_material_source ?? 'Sisik Ikan (Input Prediksi AI)'
    ),
    modelName: item.model ?? 'Hybrid Final Model',
    processParams: {
      temperatureC: tempC,
      timeMin,
      feCatalystPct: fePct,
      heatingRate:
        input.heating_rate_c_min !== undefined
          ? Number(input.heating_rate_c_min)
          : undefined,
    },
    aiPredictions: {
      carbonPurityPct:
        pred.carbon_purity_pct !== undefined
          ? Number(pred.carbon_purity_pct)
          : undefined,
      yieldPct:
        pred.yield_pct !== undefined ? Number(pred.yield_pct) : undefined,
      energyKwhPerKg:
        pred.energy_kwh_per_kg !== undefined
          ? Number(pred.energy_kwh_per_kg)
          : undefined,
      betSurfaceArea:
        pred.bet_surface_area_m2_g !== undefined
          ? Number(pred.bet_surface_area_m2_g)
          : undefined,
    },
    labResult: savedLab
      ? {
          score: Number(savedLab.lab_score),
          provenance: savedLab.provenance || 'manual_lab_entry',
          updatedAt: savedLab.updated_at || savedLab.created_at,
        }
      : null,
    stages: [
      {
        step: '01',
        title: 'Asesmen Bahan Baku',
        state: 'not_recorded',
        detail: 'Belum tercatat (belum ada tautan batch ID ke raw_material_assessments).',
      },
      {
        step: '02',
        title: 'Parameter Proses & Prediksi AI',
        state: 'completed',
        detail: `Tercatat di Supabase: ${tempC ?? '—'}°C · ${timeMin ?? '—'} mnt · Fe ${fePct ?? '—'}%.`,
      },
      {
        step: '03',
        title: 'Uji Laboratorium Aktual',
        state: savedLab ? 'completed' : 'not_recorded',
        detail: savedLab
          ? `Skor lab manual tersimpan: ${Number(savedLab.lab_score).toFixed(1)} / 100 (${savedLab.provenance || 'manual_lab_entry'}).`
          : 'Belum tercatat (input skor lab manual melalui Batch Monitoring).',
      },
      {
        step: '04',
        title: 'Log Produksi & Skala Pilot',
        state: 'not_recorded',
        detail: 'Belum tercatat.',
      },
    ],
  };
}

function getProvenanceBadge() {
  return {
    label: 'Prediksi AI (synthetic_prototype)',
    classes: 'bg-light-primary-container text-light-on-primary-container',
  };
}

function getStageBadge(state: StageState) {
  switch (state) {
    case 'completed':
      return {
        label: 'Tercatat',
        classes: 'bg-success-container text-on-success-container',
        icon: CheckCircle2,
      };
    case 'not_recorded':
      return {
        label: 'Belum Tercatat',
        classes: 'bg-light-surface-container text-light-on-surface-variant',
        icon: Clock,
      };
  }
}

export default function DigitalMaterialPassportPage() {
  const [predictionItems, setPredictionItems] = useState<PredictionHistoryItem[]>([]);
  const [labItems, setLabItems] = useState<LabResultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'id' | 'link' | null>(null);

  const loadPassports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [predRes, labRes] = await Promise.allSettled([
        getPredictionHistory(50),
        getLabResults(200),
      ]);

      if (predRes.status === 'rejected') {
        throw predRes.reason;
      }

      setPredictionItems(predRes.value.items ?? []);
      setLabItems(
        labRes.status === 'fulfilled' ? labRes.value.items ?? [] : []
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat riwayat batch dari backend.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPassports();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadPassports]);

  const labMap = useMemo(() => {
    const map = new Map<string, LabResultItem>();
    for (const item of labItems) {
      map.set(item.prediction_id, item);
    }
    return map;
  }, [labItems]);

  const passports = useMemo(
    () => predictionItems.map((item, idx) => mapPredictionToPassport(item, idx, labMap)),
    [predictionItems, labMap]
  );

  useEffect(() => {
    if (loading || typeof window === 'undefined') return;
    const timer = setTimeout(() => {
      if (passports.length === 0) {
        setSelectedId(null);
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const batchParam = params.get('batch');
      if (batchParam) {
        const found = passports.find(
          (p) => p.id === batchParam || p.shortId === batchParam
        );
        if (found) {
          setSelectedId(found.id);
          return;
        }
      }
      if (!selectedId || !passports.some((p) => p.id === selectedId)) {
        setSelectedId(passports[0].id);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [loading, passports, selectedId]);

  const activePassport = passports.find((p) => p.id === selectedId) ?? passports[0];
  const provenanceBadge = getProvenanceBadge();

  const handleCopy = async (type: 'id' | 'link') => {
    if (typeof window === 'undefined' || !activePassport) return;
    const text =
      type === 'id'
        ? activePassport.shortId
        : `${window.location.origin}/material-traceability?batch=${encodeURIComponent(
            activePassport.id
          )}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  };

  return (
    <AppShell
      title="Digital Material Passport"
      subtitle="Lacak identitas batch, sumber bahan baku, riwayat proses, properti material, dan status validasi"
      statusText={activePassport ? activePassport.validationStatus : 'Belum Ada Data'}
    >
      {error && (
        <div
          role="alert"
          className="bg-light-error-container text-light-on-error-container rounded-md border border-light-error p-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="font-body text-sm">{error}</p>
          </div>
          <button
            type="button"
            onClick={loadPassports}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface text-navy font-label text-xs font-semibold hover:bg-light-surface-container transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Coba Lagi
          </button>
        </div>
      )}

      {!loading && !activePassport ? (
        <section className="bg-light-surface rounded-md border border-light-outline-variant p-8 text-center flex flex-col items-center gap-2">
          <h2 className="font-headline text-lg font-semibold text-navy">
            Belum Ada Batch Prediksi di Supabase
          </h2>
          <p className="font-body text-sm text-light-on-surface-variant max-w-xl">
            Jalankan modul Quality Prediction terlebih dahulu untuk menyimpan record prediksi ke Supabase agar paspor material dapat ditampilkan di sini.
          </p>
        </section>
      ) : activePassport ? (
      <>
      {/* Passport Overview + QR Access */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <article className="lg:col-span-2 bg-light-surface rounded-md border border-light-outline-variant p-6 flex flex-col gap-4">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-headline text-xl font-bold text-navy font-mono">
                  {activePassport.shortId}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded font-label text-[11px] font-semibold ${provenanceBadge.classes}`}
                >
                  {provenanceBadge.label}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-warning-container text-on-warning-container font-label text-[11px] font-semibold">
                  {activePassport.validationStatus}
                </span>
              </div>
              <p className="font-body text-xs text-light-on-surface-variant mt-1">
                Dibuat: {activePassport.createdAt} · Model: {activePassport.modelName}
              </p>
            </div>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-light-outline-variant">
            <div className="p-3 rounded bg-light-surface-container-low">
              <span className="font-label text-[11px] font-semibold text-light-on-surface-variant block">
                Sumber Bahan Baku
              </span>
              <span className="font-body text-sm text-navy font-medium">
                {activePassport.feedstockSource}
              </span>
            </div>
            <div className="p-3 rounded bg-light-surface-container-low">
              <span className="font-label text-[11px] font-semibold text-light-on-surface-variant block">
                Parameter Proses
              </span>
              <span className="font-mono text-[13px] text-navy tabular-nums">
                {activePassport.processParams.temperatureC !== undefined
                  ? `${activePassport.processParams.temperatureC}°C · ${
                      activePassport.processParams.timeMin ?? '—'
                    } mnt · Fe ${
                      activePassport.processParams.feCatalystPct ?? '—'
                    }%`
                  : 'Belum tercatat (Demo Simulasi)'}
              </span>
            </div>
          </div>
        </article>

        {/* QR / Shareable Passport Access */}
        <article className="bg-light-surface rounded-md border border-light-outline-variant p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded bg-light-surface-container text-navy shrink-0">
              <QrCode className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-title text-sm font-semibold text-navy">
                Akses Paspor Batch
              </h3>
              <p className="font-body text-xs text-light-on-surface-variant mt-0.5">
                Tautan membuka paspor batch ini di SISIQ. QR visual bersifat placeholder demo.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleCopy('id')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low font-label text-xs font-semibold text-navy transition-colors"
            >
              {copiedType === 'id' ? (
                <Check className="w-3.5 h-3.5 text-success" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedType === 'id' ? 'ID Tersalin' : 'Salin ID Batch'}
            </button>
            <button
              type="button"
              onClick={() => handleCopy('link')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-xs font-semibold transition-colors"
            >
              {copiedType === 'link' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              {copiedType === 'link' ? 'Link Tersalin' : 'Salin Link Paspor'}
            </button>
          </div>
        </article>
      </section>

      {/* Process Lifecycle / Timeline */}
      <section className="bg-light-surface rounded-md border border-light-outline-variant p-6 flex flex-col gap-4">
        <header>
          <h2 className="font-headline text-lg font-semibold text-navy">
            Linimasa Siklus Hidup Batch
          </h2>
          <p className="font-body text-xs text-light-on-surface-variant">
            Menampilkan tahap yang benar-benar tercatat di database dan membedakan tahap yang belum tercatat atau simulasi
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {activePassport.stages.map((stage) => {
            const badge = getStageBadge(stage.state);
            const Icon = badge.icon;
            return (
              <div
                key={stage.step}
                className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-light-primary">
                    Tahap {stage.step}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-label text-[10px] font-semibold ${badge.classes}`}
                  >
                    <Icon className="w-3 h-3" />
                    {badge.label}
                  </span>
                </div>
                <h3 className="font-title text-sm font-semibold text-navy">
                  {stage.title}
                </h3>
                <p className="font-body text-xs text-light-on-surface-variant leading-relaxed">
                  {stage.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Material Properties & Validation */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* AI-Predicted Properties */}
        <article className="bg-light-surface rounded-md border border-light-outline-variant p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-light-primary" />
              <h2 className="font-title text-base font-semibold text-navy">
                Properti Prediksi AI
              </h2>
            </div>
            <span className="px-2.5 py-0.5 rounded bg-light-primary-container text-light-on-primary-container font-label text-[11px] font-semibold">
              Prediksi AI · scientific_validation: false
            </span>
          </header>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded bg-light-surface-container-low">
              <span className="font-label text-[11px] text-light-on-surface-variant block">
                Carbon Purity
              </span>
              <span className="font-mono text-lg font-bold text-navy tabular-nums">
                {activePassport.aiPredictions.carbonPurityPct !== undefined
                  ? `${activePassport.aiPredictions.carbonPurityPct.toFixed(1)}%`
                  : '—'}
              </span>
            </div>
            <div className="p-3 rounded bg-light-surface-container-low">
              <span className="font-label text-[11px] text-light-on-surface-variant block">
                Rendemen (Yield)
              </span>
              <span className="font-mono text-lg font-bold text-navy tabular-nums">
                {activePassport.aiPredictions.yieldPct !== undefined
                  ? `${activePassport.aiPredictions.yieldPct.toFixed(1)}%`
                  : '—'}
              </span>
            </div>
            <div className="p-3 rounded bg-light-surface-container-low">
              <span className="font-label text-[11px] text-light-on-surface-variant block">
                Estimasi Energi
              </span>
              <span className="font-mono text-lg font-bold text-navy tabular-nums">
                {activePassport.aiPredictions.energyKwhPerKg !== undefined
                  ? `${activePassport.aiPredictions.energyKwhPerKg.toFixed(1)} kWh/kg`
                  : '—'}
              </span>
            </div>
            <div className="p-3 rounded bg-light-surface-container-low">
              <span className="font-label text-[11px] text-light-on-surface-variant block">
                Luas Permukaan BET
              </span>
              <span className="font-mono text-lg font-bold text-navy tabular-nums">
                {activePassport.aiPredictions.betSurfaceArea !== undefined
                  ? `${activePassport.aiPredictions.betSurfaceArea.toFixed(0)} m²/g`
                  : '—'}
              </span>
            </div>
          </div>
        </article>

        {/* Actual Lab Results */}
        <article className="bg-light-surface rounded-md border border-light-outline-variant p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-navy" />
              <h2 className="font-title text-base font-semibold text-navy">
                Hasil Uji Laboratorium Aktual
              </h2>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded font-label text-[11px] font-semibold ${
                activePassport.labResult
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              {activePassport.labResult ? 'Hasil Lab Tersimpan' : 'Belum Tercatat'}
            </span>
          </header>

          {activePassport.labResult ? (
            <div className="p-4 rounded border border-light-primary bg-light-surface-container-low flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-label text-xs text-light-on-surface-variant">
                  Skor Kualitas Lab (Input Manual)
                </span>
                <span className="font-mono text-2xl font-bold text-navy tabular-nums">
                  {activePassport.labResult.score.toFixed(1)} / 100
                </span>
              </div>
              <p className="font-body text-xs text-light-on-surface-variant">
                Sumber: <span className="font-mono">{activePassport.labResult.provenance}</span>
                {activePassport.labResult.updatedAt
                  ? ` · Diperbarui: ${new Date(
                      activePassport.labResult.updatedAt
                    ).toLocaleString('id-ID')}`
                  : ''}
              </p>
            </div>
          ) : (
            <div className="p-4 rounded border border-dashed border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
              <p className="font-body text-sm text-navy font-medium">
                Belum ada data uji laboratorium tersimpan untuk batch ini.
              </p>
              <p className="font-body text-xs text-light-on-surface-variant">
                Untuk mencatat skor uji lab manual, gunakan halaman Batch Monitoring. Nilai prediksi AI tidak ditampilkan sebagai hasil uji lab aktual.
              </p>
            </div>
          )}
        </article>
      </section>

      {/* Traceability Table / Batch Selector */}
      <section className="bg-light-surface rounded-md border border-light-outline-variant p-6 flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-lg font-semibold text-navy">
              Daftar Batch & Riwayat Paspor
            </h2>
            <p className="font-body text-xs text-light-on-surface-variant">
              Pilih baris untuk membuka paspor batch terkait (sumber: Supabase prediction_history & template demo)
            </p>
          </div>
        </header>

        <div className="overflow-x-auto rounded border border-light-outline-variant">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-navy">
                  Batch ID
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-navy">
                  Sumber Data
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-navy">
                  Tanggal
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-navy">
                  Bahan Baku
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-navy">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center font-body text-sm text-light-on-surface-variant">
                    Memuat riwayat batch dari Supabase...
                  </td>
                </tr>
              ) : passports.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center font-body text-sm text-light-on-surface-variant">
                    Belum ada riwayat batch di Supabase prediction_history.
                  </td>
                </tr>
              ) : (
                passports.map((row) => {
                  const isCurrent = row.id === activePassport.id;
                  const badge = getProvenanceBadge();
                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedId(row.id)}
                      className={`cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-light-primary-container/40'
                          : 'hover:bg-light-surface-container-low'
                      }`}
                    >
                      <td className="px-4 py-2.5 font-mono text-[13px] text-navy font-semibold whitespace-nowrap">
                        {row.shortId}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded font-label text-[10px] font-semibold ${badge.classes}`}
                        >
                          Supabase: prediction_history
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-light-on-surface-variant whitespace-nowrap">
                        {row.createdAt}
                      </td>
                      <td className="px-4 py-2.5 font-body text-sm text-light-on-surface">
                        {row.feedstockSource}
                      </td>
                      <td className="px-4 py-2.5 font-label text-xs text-navy whitespace-nowrap">
                        {row.validationStatus}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
      </>
      ) : null}
    </AppShell>
  );
}
