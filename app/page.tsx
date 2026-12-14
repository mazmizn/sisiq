'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import {
  BrainCircuit,
  Sparkles,
  FlaskConical,
  BadgeCheck,
  Leaf,
  Zap,
  Cpu,
  ArrowRight,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  getPredictionHistory,
  getOptimizationHistory,
  getRawMaterialHistory,
  PredictionHistoryItem,
  OptimizationHistoryItem,
  RawMaterialHistoryItem,
} from '@/lib/sisiq-api';

type DerivedStatus = 'On Target' | 'Needs Validation' | 'Potential Deviation';

interface DashboardBatchRow {
  id: string;
  shortId: string;
  shortCode: string;
  source: string;
  tempC: number;
  timeMin: number;
  catalystFePct: number;
  aiScore: number;
  yieldPct: number;
  energyKwhPerKg: number;
  status: DerivedStatus;
}

function deriveBatchStatus(score: number): DerivedStatus {
  if (score >= 82) return 'On Target';
  if (score >= 70) return 'Needs Validation';
  return 'Potential Deviation';
}

function getStatusBadgeClasses(status: DerivedStatus) {
  switch (status) {
    case 'On Target':
      return 'bg-success-container text-on-success-container';
    case 'Needs Validation':
      return 'bg-warning-container text-on-warning-container';
    case 'Potential Deviation':
      return 'bg-light-error-container text-light-on-error-container';
  }
}

function mapPredictionToRow(item: PredictionHistoryItem, index: number): DashboardBatchRow {
  const input = item.input_data || {};
  const pred = item.predictions || {};
  const score = Number(pred.carbon_purity_pct ?? 0);
  const yieldPct = Number(pred.yield_pct ?? 0);
  const energy = Number(pred.energy_kwh_per_kg ?? 0);

  return {
    id: item.id,
    shortId: `PRED-${String(item.id).slice(0, 6).toUpperCase() || index + 1}`,
    shortCode: `P-${String(item.id).slice(0, 4).toUpperCase() || index + 1}`,
    source: String(input.raw_material_source ?? 'Sisik Ikan (Prototipe)'),
    tempC: Number(input.temperature_c ?? 0),
    timeMin: Number(input.time_min ?? 0),
    catalystFePct: Number(input.fe_catalyst_pct ?? 0),
    aiScore: score,
    yieldPct,
    energyKwhPerKg: energy,
    status: deriveBatchStatus(score),
  };
}

export default function DashboardOverviewPage() {
  const router = useRouter();
  const [predictionItems, setPredictionItems] = useState<PredictionHistoryItem[]>([]);
  const [optimizationItems, setOptimizationItems] = useState<OptimizationHistoryItem[]>([]);
  const [rawMaterialItems, setRawMaterialItems] = useState<RawMaterialHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [hoveredQualityIdx, setHoveredQualityIdx] = useState<number | null>(null);
  const [hoveredYieldIdx, setHoveredYieldIdx] = useState<number | null>(null);
  const [hoveredEnergyIdx, setHoveredEnergyIdx] = useState<number | null>(null);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [predRes, optRes, rawRes] = await Promise.all([
        getPredictionHistory(50),
        getOptimizationHistory(50),
        getRawMaterialHistory(50),
      ]);
      setPredictionItems(predRes.items ?? []);
      setOptimizationItems(optRes.items ?? []);
      setRawMaterialItems(rawRes.items ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat data dashboard dari backend.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDashboardData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDashboardData]);

  const batches = predictionItems.map(mapPredictionToRow);
  const trendBatches = [...batches].slice(0, 6).reverse();

  const totalExperiments =
    predictionItems.length + optimizationItems.length + rawMaterialItems.length;

  const avgScore =
    batches.length > 0
      ? (batches.reduce((acc, b) => acc + b.aiScore, 0) / batches.length).toFixed(1)
      : '—';
  const avgYield =
    batches.length > 0
      ? `${(batches.reduce((acc, b) => acc + b.yieldPct, 0) / batches.length).toFixed(1)}%`
      : '—';
  const avgEnergy =
    batches.length > 0
      ? (batches.reduce((acc, b) => acc + b.energyKwhPerKg, 0) / batches.length).toFixed(1)
      : '—';

  const latestModel =
    optimizationItems[0]?.model ||
    predictionItems[0]?.model ||
    'Hybrid Final Model';

  // Chart coordinate mappers
  const xCoords = [36, 90, 144, 198, 252, 300];
  const barXCoords = [42, 86, 130, 174, 218, 262];

  const qualityPoints = trendBatches.map((b, i) => {
    const x = xCoords[i] ?? 300;
    const clamped = Math.max(68, Math.min(92, b.aiScore));
    const y = Math.round(100 - ((clamped - 70) / 20) * 80);
    return { x, y, batch: b };
  });

  const yieldBars = trendBatches.map((b, i) => {
    const x = barXCoords[i] ?? 262;
    const clamped = Math.max(26, Math.min(36, b.yieldPct));
    const y = Math.round(110 - ((clamped - 26) / 8) * 80);
    const height = Math.max(12, 110 - y);
    return { x, y, height, batch: b };
  });

  const energyPoints = trendBatches.map((b, i) => {
    const x = xCoords[i] ?? 300;
    const clamped = Math.max(12, Math.min(18, b.energyKwhPerKg));
    const y = Math.round(105 - ((clamped - 12) / 6) * 80);
    return { x, y, batch: b };
  });

  const handleRowClick = (_batchId?: string) => {
    router.push('/quality-prediction');
  };

  return (
    <AppShell
      title="Ringkasan Dashboard"
      subtitle="Pemantauan pengembangan & optimasi proses bio-karbon sisik ikan"
      statusText="Prototipe Sintetis (Supabase)"
    >
      {/* Prominent AI Insight Card */}
      <motion.article
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="bg-light-surface rounded-md border border-light-primary p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-4">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded bg-light-primary-container text-light-on-primary-container shrink-0">
            <BrainCircuit className="w-6 h-6" />
          </span>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-title text-base font-semibold text-navy">
                Wawasan Sistem Pendukung Keputusan AI
              </h2>
              <span className="px-2.5 py-0.5 rounded bg-warning-container text-on-warning-container font-label text-[11px] font-semibold">
                Perlu Validasi Lab
              </span>
            </div>
            <p className="font-body text-sm text-light-on-surface max-w-3xl text-pretty leading-relaxed">
              &ldquo;AI menemukan kombinasi parameter yang berpotensi meningkatkan kualitas material sekaligus mengurangi konsumsi energi. Rekomendasi perlu divalidasi melalui eksperimen laboratorium.&rdquo;
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <Link
            href="/ai-optimization"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-tertiary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-150 whitespace-nowrap"
          >
            <Sparkles className="w-[18px] h-[18px]" />
            <span className="font-label text-sm font-semibold">Mulai Optimasi AI</span>
          </Link>
        </div>
      </motion.article>

      {/* Status / Error / Loading Banner */}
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
            onClick={loadDashboardData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface text-navy font-label text-xs font-semibold hover:bg-light-surface-container transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Coba Lagi
          </button>
        </div>
      )}

      {/* 5 KPI Metric Cards */}
      <section
        aria-label="Metrik Utama Pengembangan Material"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 items-stretch"
      >
        <article className="bg-light-surface rounded-md border border-light-outline-variant p-4 flex flex-col justify-between gap-2 h-full">
          <header className="flex flex-col gap-1">
            <FlaskConical className="w-[18px] h-[18px] text-light-primary" />
            <h3 className="font-label text-[11px] font-semibold text-light-on-surface-variant tracking-wide">
              Total Batch Eksperimen
            </h3>
          </header>
          <div className="flex flex-col gap-1">
            <p className="font-headline text-4xl font-bold text-navy tabular-nums">
              {loading ? '...' : totalExperiments}
            </p>
            <p className="font-body text-xs text-light-on-surface-variant">
              {predictionItems.length} prediksi · {optimizationItems.length} optimasi · {rawMaterialItems.length} bahan baku
            </p>
          </div>
        </article>

        <article className="bg-light-surface rounded-md border border-light-outline-variant p-4 flex flex-col justify-between gap-2 h-full">
          <header className="flex flex-col gap-1">
            <BadgeCheck className="w-[18px] h-[18px] text-light-primary" />
            <h3 className="font-label text-[11px] font-semibold text-light-on-surface-variant tracking-wide">
              Rata-rata Skor Kualitas
            </h3>
          </header>
          <div className="flex flex-col gap-1">
            <p className="font-headline text-4xl font-bold text-navy tabular-nums">
              {loading ? '...' : avgScore}
            </p>
            <p className="font-body text-xs text-light-on-surface-variant">
              Rata-rata carbon purity (synthetic_prototype)
            </p>
          </div>
        </article>

        <article className="bg-light-surface rounded-md border border-light-outline-variant p-4 flex flex-col justify-between gap-2 h-full">
          <header className="flex flex-col gap-1">
            <Leaf className="w-[18px] h-[18px] text-light-primary" />
            <h3 className="font-label text-[11px] font-semibold text-light-on-surface-variant tracking-wide">
              Rata-rata Rendemen
            </h3>
          </header>
          <div className="flex flex-col gap-1">
            <p className="font-headline text-4xl font-bold text-navy tabular-nums">
              {loading ? '...' : avgYield}
            </p>
            <p className="font-body text-xs text-light-on-surface-variant">
              Dari {batches.length} riwayat prediksi
            </p>
          </div>
        </article>

        <article className="bg-light-surface rounded-md border border-light-outline-variant p-4 flex flex-col justify-between gap-2 h-full">
          <header className="flex flex-col gap-1">
            <Zap className="w-[18px] h-[18px] text-light-primary" />
            <h3 className="font-label text-[11px] font-semibold text-light-on-surface-variant tracking-wide">
              Estimasi Energi / kg
            </h3>
          </header>
          <div className="flex flex-col gap-1">
            <p className="font-headline text-4xl font-bold text-navy tabular-nums">
              {loading ? '...' : avgEnergy}
            </p>
            <p className="font-body text-xs text-light-on-surface-variant">
              kWh/kg (synthetic_prototype)
            </p>
          </div>
        </article>

        <article className="bg-light-surface rounded-md border border-light-outline-variant p-4 flex flex-col justify-between gap-2 h-full">
          <header className="flex flex-col gap-1">
            <Cpu className="w-[18px] h-[18px] text-light-primary" />
            <h3 className="font-label text-[11px] font-semibold text-light-on-surface-variant tracking-wide">
              Status Optimasi AI
            </h3>
          </header>
          <div className="flex flex-col gap-2">
            <span
              role="status"
              className="inline-flex items-center self-start px-2.5 py-1 rounded bg-warning-container text-on-warning-container font-label text-[11px] font-semibold"
            >
              {optimizationItems.length > 0 ? 'Tersedia (Belum Validasi Lab)' : 'Belum Ada Optimasi'}
            </span>
            <p className="font-body text-xs text-light-on-surface-variant">
              {latestModel} · {optimizationItems.length} riwayat
            </p>
          </div>
        </article>
      </section>

      {/* 3 Visualizations Grid */}
      <section
        aria-label="Grafik Tren Material dan Proses"
        className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch"
      >
        {/* Chart 1: Material Quality Trend */}
        <article className="bg-light-surface rounded-md border border-light-outline-variant p-6 flex flex-col gap-4 h-full">
          <header className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-title text-base font-semibold text-navy">
                Tren Kualitas Material
              </h3>
              <p className="font-body text-xs text-light-on-surface-variant">
                Skor komposit grafitisasi (6 batch terakhir)
              </p>
            </div>
            <span className="font-mono text-[11px] text-success bg-success-container px-2 py-0.5 rounded shrink-0 tabular-nums">
              +7.8 pts
            </span>
          </header>

          <div className="w-full relative">
            <svg
              viewBox="0 0 320 150"
              className="w-full h-36"
              role="img"
              aria-label="Grafik tren kualitas material"
            >
              <line x1="28" y1="20" x2="305" y2="20" stroke="#E2E8F0" strokeDasharray="3 3" />
              <line x1="28" y1="60" x2="305" y2="60" stroke="#E2E8F0" strokeDasharray="3 3" />
              <line x1="28" y1="100" x2="305" y2="100" stroke="#E2E8F0" strokeDasharray="3 3" />
              <text x="4" y="24" fill="#64748B" fontSize="10" fontFamily="monospace">90</text>
              <text x="4" y="64" fill="#64748B" fontSize="10" fontFamily="monospace">80</text>
              <text x="4" y="104" fill="#64748B" fontSize="10" fontFamily="monospace">70</text>

              <polygon
                points={`${qualityPoints.map((p) => `${p.x},${p.y}`).join(' ')} ${
                  qualityPoints[qualityPoints.length - 1]?.x ?? 300
                },120 ${qualityPoints[0]?.x ?? 36},120`}
                fill="#DCFCE7"
                opacity="0.7"
              />
              <polyline
                points={qualityPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#14532D"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {qualityPoints.map((pt, idx) => {
                const isLast = idx === qualityPoints.length - 1;
                const isHovered = hoveredQualityIdx === idx;
                return (
                  <g
                    key={pt.batch.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredQualityIdx(idx)}
                    onMouseLeave={() => setHoveredQualityIdx(null)}
                    onClick={() => handleRowClick(pt.batch.id)}
                  >
                    <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isLast || isHovered ? 4.5 : 3.5}
                      fill={isLast ? '#0F2942' : '#14532D'}
                      stroke={isLast || isHovered ? '#FFFFFF' : 'none'}
                      strokeWidth="1.5"
                    />
                    <text
                      x={pt.x - 10}
                      y="138"
                      fill={isLast ? '#0F2942' : '#64748B'}
                      fontSize="9"
                      fontWeight={isLast ? '700' : '400'}
                      fontFamily="monospace"
                    >
                      {pt.batch.shortCode}
                    </text>
                  </g>
                );
              })}
            </svg>
            {hoveredQualityIdx !== null && qualityPoints[hoveredQualityIdx] && (
              <div className="mt-1 px-2.5 py-1.5 rounded bg-navy text-on-navy text-xs font-mono flex items-center justify-between">
                <span>{qualityPoints[hoveredQualityIdx].batch.id}</span>
                <span className="tabular-nums">
                  Skor AI: {qualityPoints[hoveredQualityIdx].batch.aiScore.toFixed(1)} / 100
                </span>
              </div>
            )}
          </div>
        </article>

        {/* Chart 2: Production Yield Trend */}
        <article className="bg-light-surface rounded-md border border-light-outline-variant p-6 flex flex-col gap-4 h-full">
          <header className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-title text-base font-semibold text-navy">
                Tren Rendemen Produksi
              </h3>
              <p className="font-body text-xs text-light-on-surface-variant">
                Persentase massa bio-karbon akhir (%)
              </p>
            </div>
            <span className="font-mono text-[11px] text-navy bg-light-secondary-container px-2 py-0.5 rounded shrink-0">
              Target 34%
            </span>
          </header>

          <div className="w-full relative">
            <svg
              viewBox="0 0 320 150"
              className="w-full h-36"
              role="img"
              aria-label="Grafik tren rendemen produksi"
            >
              <line x1="28" y1="30" x2="305" y2="30" stroke="#15803D" strokeDasharray="4 3" />
              <line x1="28" y1="70" x2="305" y2="70" stroke="#E2E8F0" strokeDasharray="3 3" />
              <line x1="28" y1="110" x2="305" y2="110" stroke="#E2E8F0" />
              <text x="4" y="34" fill="#15803D" fontSize="10" fontFamily="monospace">34%</text>
              <text x="4" y="74" fill="#64748B" fontSize="10" fontFamily="monospace">30%</text>
              <text x="4" y="114" fill="#64748B" fontSize="10" fontFamily="monospace">26%</text>

              {yieldBars.map((bar, idx) => {
                const isLast = idx === yieldBars.length - 1;
                const isHovered = hoveredYieldIdx === idx;
                const fill = isLast
                  ? '#14532D'
                  : bar.batch.yieldPct >= 32
                  ? '#2E6A41'
                  : '#CBD5E1';
                return (
                  <g
                    key={bar.batch.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredYieldIdx(idx)}
                    onMouseLeave={() => setHoveredYieldIdx(null)}
                    onClick={() => handleRowClick(bar.batch.id)}
                  >
                    <rect
                      x={bar.x}
                      y={bar.y}
                      width="24"
                      height={bar.height}
                      rx="4"
                      fill={isHovered ? '#0F2942' : fill}
                    />
                    <text
                      x={bar.x + 2}
                      y="132"
                      fill={isLast ? '#0F2942' : '#64748B'}
                      fontSize="9"
                      fontWeight={isLast ? '700' : '400'}
                      fontFamily="monospace"
                    >
                      {bar.batch.shortCode}
                    </text>
                  </g>
                );
              })}
            </svg>
            {hoveredYieldIdx !== null && yieldBars[hoveredYieldIdx] && (
              <div className="mt-1 px-2.5 py-1.5 rounded bg-navy text-on-navy text-xs font-mono flex items-center justify-between">
                <span>{yieldBars[hoveredYieldIdx].batch.id}</span>
                <span className="tabular-nums">
                  Rendemen: {yieldBars[hoveredYieldIdx].batch.yieldPct.toFixed(1)}%
                </span>
              </div>
            )}
          </div>
        </article>

        {/* Chart 3: Energy Consumption */}
        <article className="bg-light-surface rounded-md border border-light-outline-variant p-6 flex flex-col gap-4 h-full">
          <header className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-title text-base font-semibold text-navy">
                Konsumsi Energi Proses
              </h3>
              <p className="font-body text-xs text-light-on-surface-variant">
                Estimasi kebutuhan listrik (kWh/kg)
              </p>
            </div>
            <span className="font-mono text-[11px] text-success bg-success-container px-2 py-0.5 rounded shrink-0 tabular-nums">
              -14.5%
            </span>
          </header>

          <div className="w-full relative">
            <svg
              viewBox="0 0 320 150"
              className="w-full h-36"
              role="img"
              aria-label="Grafik konsumsi energi per kg"
            >
              <line x1="28" y1="25" x2="305" y2="25" stroke="#E2E8F0" strokeDasharray="3 3" />
              <line x1="28" y1="65" x2="305" y2="65" stroke="#E2E8F0" strokeDasharray="3 3" />
              <line x1="28" y1="105" x2="305" y2="105" stroke="#E2E8F0" strokeDasharray="3 3" />
              <text x="4" y="29" fill="#64748B" fontSize="10" fontFamily="monospace">18</text>
              <text x="4" y="69" fill="#64748B" fontSize="10" fontFamily="monospace">15</text>
              <text x="4" y="109" fill="#64748B" fontSize="10" fontFamily="monospace">12</text>

              <polyline
                points={energyPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#0F2942"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {energyPoints.map((pt, idx) => {
                const isLast = idx === energyPoints.length - 1;
                const isHovered = hoveredEnergyIdx === idx;
                return (
                  <g
                    key={pt.batch.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredEnergyIdx(idx)}
                    onMouseLeave={() => setHoveredEnergyIdx(null)}
                    onClick={() => handleRowClick(pt.batch.id)}
                  >
                    <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isLast || isHovered ? 4.5 : 3.5}
                      fill={isLast ? '#14532D' : '#0F2942'}
                      stroke={isLast || isHovered ? '#FFFFFF' : 'none'}
                      strokeWidth="1.5"
                    />
                    <text
                      x={pt.x - 10}
                      y="138"
                      fill={isLast ? '#14532D' : '#64748B'}
                      fontSize="9"
                      fontWeight={isLast ? '700' : '400'}
                      fontFamily="monospace"
                    >
                      {pt.batch.shortCode}
                    </text>
                  </g>
                );
              })}
            </svg>
            {hoveredEnergyIdx !== null && energyPoints[hoveredEnergyIdx] && (
              <div className="mt-1 px-2.5 py-1.5 rounded bg-navy text-on-navy text-xs font-mono flex items-center justify-between">
                <span>{energyPoints[hoveredEnergyIdx].batch.id}</span>
                <span className="tabular-nums">
                  Energi: {energyPoints[hoveredEnergyIdx].batch.energyKwhPerKg.toFixed(1)} kWh/kg
                </span>
              </div>
            )}
          </div>
        </article>
      </section>

      {/* Recent Experiment History Table */}
      <section className="bg-light-surface rounded-md border border-light-outline-variant p-6 flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-lg font-semibold text-navy">
              Riwayat Eksperimen Terbaru
            </h2>
            <p className="font-body text-xs text-light-on-surface-variant">
              Ringkasan batch simulasi dan hasil verifikasi laboratorium awal
            </p>
          </div>
          <Link
            href="/batch-monitoring"
            className="font-label text-xs font-semibold text-light-primary hover:underline flex items-center gap-1 whitespace-nowrap"
          >
            <span>Lihat Semua Batch</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </header>

        <div className="overflow-x-auto rounded border border-light-outline-variant">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-navy">
                  Batch ID
                </th>
                <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-navy">
                  Sumber Sisik Ikan
                </th>
                <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-navy">
                  Parameter Grafitisasi
                </th>
                <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-navy">
                  Skor Prediksi AI
                </th>
                <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-navy">
                  Rendemen
                </th>
                <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-navy">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant bg-light-surface">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center font-body text-sm text-light-on-surface-variant">
                    Memuat riwayat prediksi dari Supabase...
                  </td>
                </tr>
              ) : batches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center font-body text-sm text-light-on-surface-variant">
                    Belum ada riwayat prediksi di database. Jalankan Quality Prediction untuk mulai mencatat data.
                  </td>
                </tr>
              ) : (
                batches.slice(0, 4).map((batch) => (
                  <tr
                    key={batch.id}
                    onClick={() => handleRowClick()}
                    className="hover:bg-light-surface-container-low transition-colors duration-150 cursor-pointer"
                  >
                    <td className="px-4 py-3 font-mono text-[13px] text-navy tabular-nums whitespace-nowrap">
                      {batch.shortId}
                    </td>
                    <td className="px-4 py-3 font-body text-sm text-light-on-surface">
                      {batch.source}
                    </td>
                    <td className="px-4 py-3 font-mono text-[13px] text-light-on-surface-variant tabular-nums whitespace-nowrap">
                      {batch.tempC}°C · {batch.timeMin} mnt · Fe {batch.catalystFePct}%
                    </td>
                    <td
                      className={`px-4 py-3 font-mono text-[13px] tabular-nums whitespace-nowrap ${
                        batch.status === 'On Target'
                          ? 'text-light-primary'
                          : batch.status === 'Potential Deviation'
                          ? 'text-light-on-error-container'
                          : 'text-navy'
                      }`}
                    >
                      {batch.aiScore.toFixed(1)} / 100
                    </td>
                    <td className="px-4 py-3 font-mono text-[13px] text-navy tabular-nums whitespace-nowrap">
                      {batch.yieldPct.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded font-label text-[11px] font-semibold ${getStatusBadgeClasses(
                          batch.status
                        )}`}
                      >
                        {batch.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}