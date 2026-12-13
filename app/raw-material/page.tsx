'use client';

import React, { useEffect, useState } from 'react';
import {
  Scale,
  FlaskConical,
  Droplets,
  Info,
  AlertTriangle,
  CheckCircle2,
  Leaf,
  RotateCcw,
} from 'lucide-react';

import { AppShell } from '@/components/AppShell';
import { useScalecarb } from '@/components/ScalecarbProvider';
import {
  evaluateRawMaterialRules,
  RawMaterialGrade,
  RawMaterialSample,
} from '@/lib/scalecarb-data';

const GENERIC_SOURCE = 'Sisik Ikan';

const inputClass =
  'w-full px-3 py-2.5 rounded-md border border-light-outline-variant bg-light-surface text-light-on-surface font-mono text-sm focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors';

const labelClass =
  'font-label text-xs font-semibold text-navy';

const helperClass =
  'font-body text-xs text-light-on-surface-variant leading-relaxed';

function getGradeBadgeClasses(grade: RawMaterialGrade) {
  switch (grade) {
    case 'Good':
      return 'bg-success-container text-on-success-container';
    case 'Moderate':
      return 'bg-warning-container text-on-warning-container';
    case 'Poor':
      return 'bg-light-error-container text-light-on-error-container';
    default:
      return 'bg-light-surface-container-high text-light-on-surface';
  }
}

function getGradeLabel(grade: RawMaterialGrade) {
  switch (grade) {
    case 'Good':
      return 'Layak';
    case 'Moderate':
      return 'Perlu Perbaikan';
    case 'Poor':
      return 'Kurang Layak';
    default:
      return grade;
  }
}

export default function RawMaterialIntelligencePage() {
  const { addRawMaterialEvaluation } = useScalecarb();

  const [history, setHistory] = useState<RawMaterialSample[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');

  const apiBaseUrl = (
    process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
  ).replace(/\/$/, "");

  const loadHistory = async () => {
    setHistoryLoading(true);
    setHistoryError('');

    try {
      const response = await fetch(`${apiBaseUrl}/raw-material/history?limit=100`);

      if (!response.ok) {
        let detail = `Gagal mengambil riwayat (${response.status})`;
        try {
          const body = await response.json();
          if (body?.detail) detail = String(body.detail);
        } catch {
          // Keep HTTP status message.
        }
        throw new Error(detail);
      }

      const body = await response.json();
      const rows = Array.isArray(body?.items) ? body.items : [];

      // Backend menyimpan hasil assessment lengkap di kolom JSONB assessment_result.
      const mapped = rows
        .map((row: any) => row?.assessment_result)
        .filter((item: any) => item && item.id && item.grade) as RawMaterialSample[];

      setHistory(mapped);
    } catch (error) {
      setHistoryError(
        error instanceof Error ? error.message : 'Gagal mengambil riwayat dari database.'
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    void loadHistory();
    // Load once when page opens; API base URL is fixed from environment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [batchId, setBatchId] = useState('RM-2026-049');
  const [massKg, setMassKg] = useState('25.0');
  const [moisturePct, setMoisturePct] = useState('8.4');
  const [mineralPct, setMineralPct] = useState('38.2');
  const [ashPct, setAshPct] = useState('29.5');
  const [organicPct, setOrganicPct] = useState('53.4');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [assessment, setAssessment] = useState<RawMaterialSample>(() =>
    evaluateRawMaterialRules({
      id: 'RM-2026-049',
      source: GENERIC_SOURCE,
      massKg: 25.0,
      moisturePct: 8.4,
      mineralPct: 38.2,
      ashPct: 29.5,
      organicPct: 53.4,
    })
  );

  const validateInput = () => {
    const values = {
      massKg: Number(massKg),
      moisturePct: Number(moisturePct),
      mineralPct: Number(mineralPct),
      ashPct: Number(ashPct),
      organicPct: Number(organicPct),
    };

    if (!batchId.trim()) {
      return 'Batch ID wajib diisi.';
    }

    if (batchId.trim().length > 40) {
      return 'Batch ID maksimal 40 karakter.';
    }

    if (
      Object.values(values).some(
        (value) => !Number.isFinite(value)
      )
    ) {
      return 'Pastikan seluruh parameter berisi angka yang valid.';
    }

    if (values.massKg <= 0) {
      return 'Massa bahan baku harus lebih besar dari 0 kg.';
    }

    if (
      values.moisturePct < 0 ||
      values.moisturePct > 100 ||
      values.mineralPct < 0 ||
      values.mineralPct > 100 ||
      values.ashPct < 0 ||
      values.ashPct > 100 ||
      values.organicPct < 0 ||
      values.organicPct > 100
    ) {
      return 'Parameter persentase harus berada pada rentang 0–100%.';
    }

    return '';
  };

  const runAnalysis = async (
    override?: {
      id: string;
      source: string;
      massKg: number;
      moisturePct: number;
      mineralPct: number;
      ashPct: number;
      organicPct: number;
    },
    saveToHistory = true
  ) => {
    setErrorMessage('');

    if (!override) {
      const validationError = validateInput();

      if (validationError) {
        setErrorMessage(validationError);
        return;
      }
    }

    const payload = override ?? {
      id: batchId.trim(),
      source: GENERIC_SOURCE,
      massKg: Number(massKg),
      moisturePct: Number(moisturePct),
      mineralPct: Number(mineralPct),
      ashPct: Number(ashPct),
      organicPct: Number(organicPct),
    };

    setIsLoading(true);

    try {
      const response = await fetch(
        `${apiBaseUrl.replace(/\/$/, "")}/raw-material/assess`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        let detail = `Request backend gagal (${response.status})`;
        try {
          const errorBody = await response.json();
          if (errorBody?.detail) detail = String(errorBody.detail);
        } catch {
          // Gunakan pesan status HTTP jika response bukan JSON.
        }
        throw new Error(detail);
      }

      const responseBody = await response.json();
      const evaluated = responseBody?.result as RawMaterialSample | undefined;

      if (!evaluated || !evaluated.grade || !evaluated.id) {
        throw new Error('Response backend tidak memiliki hasil assessment yang valid.');
      }

      setAssessment(evaluated);

      if (saveToHistory) {
        addRawMaterialEvaluation(evaluated);
      }

      // Refresh the visible history from Supabase after a successful save.
      await loadHistory();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? `Gagal menghubungi backend SISIQ: ${error.message}`
          : 'Gagal menghubungi backend SISIQ. Periksa koneksi API.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAnalysis(undefined, true);
  };

  const handleLoadSample = () => {
    const sample = {
      id: 'RM-SIM-050',
      source: GENERIC_SOURCE,
      massKg: 20.5,
      moisturePct: 14.2,
      mineralPct: 44.5,
      ashPct: 39.4,
      organicPct: 42.0,
    };

    setBatchId(sample.id);
    setMassKg(String(sample.massKg));
    setMoisturePct(String(sample.moisturePct));
    setMineralPct(String(sample.mineralPct));
    setAshPct(String(sample.ashPct));
    setOrganicPct(String(sample.organicPct));

    void runAnalysis(sample, false);
  };

  const handleReset = () => {
    setBatchId('');
    setMassKg('');
    setMoisturePct('');
    setMineralPct('');
    setAshPct('');
    setOrganicPct('');
    setErrorMessage('');
  };

  const handleSelectRow = (row: RawMaterialSample) => {
    setBatchId(row.id);
    setMassKg(String(row.massKg));
    setMoisturePct(String(row.moisturePct));
    setMineralPct(String(row.mineralPct));
    setAshPct(String(row.ashPct));
    setOrganicPct(String(row.organicPct));
    setAssessment(row);
    setErrorMessage('');
  };

  const compositionItems = [
    {
      label: 'Komposisi Organik',
      description: 'Potensi sumber karbon',
      value: assessment.organicPct,
      color: 'bg-light-primary',
    },
    {
      label: 'Kadar Abu',
      description: 'Indikator residu mineral',
      value: assessment.ashPct,
      color: 'bg-navy',
    },
    {
      label: 'Kadar Air',
      description: 'Kandungan moisture',
      value: assessment.moisturePct,
      color: 'bg-light-tertiary',
    },
  ];

  return (
    <AppShell
      title="Intelijen Bahan Baku"
      subtitle="Evaluasi karakteristik awal sisik ikan untuk pengembangan bio-karbon"
      statusText="Rule-Based Prototype"
    >
      <div className="rounded-md bg-light-secondary-container border border-light-outline-variant px-4 py-3 flex items-start gap-3 text-light-on-secondary-container">
        <Scale className="w-5 h-5 shrink-0 mt-0.5" />

        <div className="flex flex-col gap-1">
          <p className="font-body text-sm font-semibold">
            Raw Material Intelligence
          </p>

          <p className="font-body text-xs leading-relaxed">
            Sistem mengevaluasi karakteristik awal sisik ikan
            menggunakan aturan rule-based berdasarkan parameter
            fisik-kimia. Prototype ini belum menggunakan computer
            vision atau AI untuk identifikasi bahan baku otomatis.
          </p>
        </div>
      </div>

      <div className="rounded-md border border-warning-container bg-warning-container/40 px-4 py-3 flex items-start gap-3">
        <Info className="w-4 h-4 text-warning shrink-0 mt-0.5" />

        <p className="font-body text-xs text-light-on-surface-variant leading-relaxed">
          Parameter dan contoh batch merupakan data prototype
          atau simulasi. Hasil evaluasi bukan pengganti pengujian
          laboratorium dan belum menjadi standar material tervalidasi.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-light-surface rounded-md border border-light-outline-variant p-5 sm:p-6 flex flex-col gap-5">
          <header className="flex flex-col gap-1 border-b border-light-outline-variant pb-4">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-light-primary" />

              <h2 className="font-headline text-lg font-semibold text-navy">
                Data Karakteristik Bahan Baku
              </h2>
            </div>

            <p className="font-body text-xs text-light-on-surface-variant">
              Masukkan parameter awal sisik ikan sebelum proses
              demineralisasi dan karbonisasi.
            </p>
          </header>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            <label className="flex flex-col gap-1.5">
              <span className={labelClass}>Batch ID</span>

              <input
                type="text"
                value={batchId}
                maxLength={40}
                onChange={(e) => setBatchId(e.target.value)}
                placeholder="RM-2026-051"
                className={inputClass}
              />

              <span className={helperClass}>
                Identitas unik sampel bahan baku.
              </span>
            </label>

            <div className="flex flex-col gap-1.5">
              <span className={labelClass}>Material</span>

              <div className={`${inputClass} flex items-center gap-2`}>
                <Leaf className="w-4 h-4 text-light-primary" />
                <span className="font-body text-sm">
                  Sisik Ikan
                </span>
              </div>

              <span className={helperClass}>
                Prekursor bio-karbon SISIQ.
              </span>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className={labelClass}>Massa Bahan Baku (kg)</span>

              <input
                type="number"
                step="0.1"
                min="0.1"
                value={massKg}
                onChange={(e) => setMassKg(e.target.value)}
                placeholder="25.0"
                className={inputClass}
              />

              <span className={helperClass}>
                Massa sampel setelah pencucian dan pengeringan.
              </span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className={labelClass}>Kadar Air / Moisture (%)</span>

              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={moisturePct}
                onChange={(e) => setMoisturePct(e.target.value)}
                placeholder="8.4"
                className={inputClass}
              />

              <span className={helperClass}>
                Parameter kadar air bahan sebelum pemrosesan termal.
              </span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className={labelClass}>
                Kandungan Mineral / Ca-P (%)
              </span>

              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={mineralPct}
                onChange={(e) => setMineralPct(e.target.value)}
                placeholder="38.2"
                className={inputClass}
              />

              <span className={helperClass}>
                Estimasi fraksi mineral berkaitan dengan kalsium-fosfat.
              </span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className={labelClass}>Kadar Abu / Ash (%)</span>

              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={ashPct}
                onChange={(e) => setAshPct(e.target.value)}
                placeholder="29.5"
                className={inputClass}
              />

              <span className={helperClass}>
                Indikator residu anorganik sebelum preprocessing.
              </span>
            </label>

            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className={labelClass}>Komposisi Organik (%)</span>

              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={organicPct}
                onChange={(e) => setOrganicPct(e.target.value)}
                placeholder="53.4"
                className={inputClass}
              />

              <span className={helperClass}>
                Fraksi organik yang berpotensi menjadi sumber karbon.
              </span>
            </label>

            {errorMessage && (
              <div className="sm:col-span-2 flex items-start gap-2 rounded-md border border-light-error bg-light-error-container px-3 py-3">
                <AlertTriangle className="w-4 h-4 text-light-error shrink-0 mt-0.5" />

                <p className="text-sm text-light-on-error-container">
                  {errorMessage}
                </p>
              </div>
            )}

            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors text-sm font-semibold"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleLoadSample}
                  className="inline-flex items-center justify-center px-3 py-2.5 rounded-md bg-light-surface text-navy border border-light-outline-variant hover:bg-light-surface-container-low transition-colors text-sm font-semibold"
                >
                  Contoh Simulasi
                </button>

                <button
                  type="submit"
                  disabled={isLoading}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-light-primary text-light-on-primary hover:bg-light-tertiary transition-colors font-label text-sm font-semibold ${isLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  <FlaskConical className="w-[18px] h-[18px]" />
                  {isLoading ? 'Menghubungi Backend...' : 'Analisis Bahan Baku'}
                </button>
              </div>
            </div>
          </form>
        </section>

        <aside className="lg:col-span-5 flex flex-col gap-4">
          <article className="bg-light-surface rounded-md border border-light-outline-variant p-5 sm:p-6 flex flex-col gap-5 shadow-sm">
            <header className="flex items-center justify-between gap-3 border-b border-light-outline-variant pb-4">
              <div className="flex flex-col gap-1">
                <span className="font-label text-[11px] font-semibold text-light-on-surface-variant tracking-wide">
                  HASIL EVALUASI PROTOTYPE
                </span>

                <h2 className="font-headline text-lg font-semibold text-navy">
                  Batch {assessment.id}
                </h2>

                <p className="font-body text-xs text-light-on-surface-variant">
                  Material: Sisik Ikan
                </p>
              </div>

              <span
                className={`inline-flex items-center px-3 py-1.5 rounded-md font-label text-xs font-semibold whitespace-nowrap ${getGradeBadgeClasses(assessment.grade)}`}
              >
                {getGradeLabel(assessment.grade)}
              </span>
            </header>

            <section className="flex flex-col gap-4">
              <h3 className="font-label text-sm font-semibold text-navy">
                Ringkasan Karakteristik
              </h3>

              {compositionItems.map((item) => (
                <div key={item.label}>
                  <div className="flex items-start justify-between gap-3 text-xs mb-1.5">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold text-light-on-surface">
                        {item.label}
                      </span>

                      <span className="text-light-on-surface-variant">
                        {item.description}
                      </span>
                    </div>

                    <span className="font-mono text-navy tabular-nums font-semibold">
                      {item.value.toFixed(1)}%
                    </span>
                  </div>

                  <div className="w-full h-2.5 rounded-full bg-light-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${item.color}`}
                      style={{
                        width: `${Math.min(100, Math.max(0, item.value))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </section>

            <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-4">
              <div className="flex items-center gap-2 mb-2">
                <Leaf className="w-4 h-4 text-light-primary" />

                <h3 className="font-label text-xs font-semibold text-navy">
                  Ringkasan Bahan Baku
                </h3>
              </div>

              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="font-body text-xs text-light-on-surface-variant">
                    Massa Sampel
                  </p>

                  <p className="font-headline text-2xl font-bold text-navy tabular-nums">
                    {assessment.massKg.toFixed(1)}
                    <span className="text-sm font-medium ml-1">kg</span>
                  </p>
                </div>

                <span className="text-xs text-light-on-surface-variant">
                  Sisik Ikan
                </span>
              </div>
            </div>

            <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-light-primary shrink-0" />

                <h3 className="font-label text-xs font-semibold text-navy">
                  Rekomendasi Pra-Perlakuan
                </h3>
              </div>

              <p className="font-body text-sm text-light-on-surface leading-relaxed">
                {assessment.pretreatment}
              </p>
            </div>

            <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-warning shrink-0" />

                <h3 className="font-label text-xs font-semibold text-navy">
                  Potensi Kendala Proses
                </h3>
              </div>

              <p className="font-body text-sm text-light-on-surface-variant leading-relaxed">
                {assessment.issues}
              </p>
            </div>

            <div className="flex items-start gap-2 rounded-md border border-light-outline-variant px-3 py-3">
              <CheckCircle2 className="w-4 h-4 text-light-primary shrink-0 mt-0.5" />

              <p className="font-body text-xs text-light-on-surface-variant leading-relaxed">
                Evaluasi menggunakan rule-based prototype.
                Rekomendasi perlu dikonfirmasi melalui
                karakterisasi dan pengujian laboratorium.
              </p>
            </div>
          </article>
        </aside>
      </div>

      <section className="bg-light-surface rounded-md border border-light-outline-variant p-5 sm:p-6 flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-light-primary" />

            <h2 className="font-headline text-lg font-semibold text-navy">
              Riwayat Evaluasi Bahan Baku
            </h2>
          </div>

          <p className="font-body text-xs text-light-on-surface-variant">
            Catatan sampel yang telah dievaluasi prototype.
            Pilih baris untuk melihat kembali data sampel.
          </p>
          <button
            type="button"
            onClick={() => void loadHistory()}
            disabled={historyLoading}
            className="self-start inline-flex items-center px-3 py-2 rounded-md border border-light-outline-variant text-sm font-semibold text-navy hover:bg-light-surface-container-low disabled:opacity-50"
          >
            {historyLoading ? 'Memuat...' : 'Refresh Riwayat'}
          </button>
        </header>

        <div className="overflow-x-auto rounded-md border border-light-outline-variant">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                {[
                  'Batch ID',
                  'Material',
                  'Massa',
                  'Kadar Air',
                  'Mineral',
                  'Abu',
                  'Organik',
                  'Klasifikasi',
                ].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="px-4 py-3 font-label text-xs font-semibold text-navy"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-light-outline-variant bg-light-surface">
              {historyLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-sm text-light-on-surface-variant">
                    Memuat riwayat dari Supabase...
                  </td>
                </tr>
              ) : historyError ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-sm text-light-error">
                    Gagal memuat riwayat: {historyError}
                    <button type="button" onClick={() => void loadHistory()} className="ml-2 underline">
                      Coba lagi
                    </button>
                  </td>
                </tr>
              ) : history.length > 0 ? (
                history.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => handleSelectRow(row)}
                    className={`hover:bg-light-surface-container-low transition-colors cursor-pointer ${
                      row.id === assessment.id
                        ? 'bg-light-secondary-container/40'
                        : ''
                    }`}
                    title="Klik untuk melihat data sampel"
                  >
                    <td className="px-4 py-3 font-mono text-[13px] text-navy tabular-nums whitespace-nowrap">
                      {row.id}
                    </td>

                    <td className="px-4 py-3 font-body text-sm text-light-on-surface whitespace-nowrap">
                      Sisik Ikan
                    </td>

                    <td className="px-4 py-3 font-mono text-[13px] tabular-nums whitespace-nowrap">
                      {row.massKg.toFixed(1)} kg
                    </td>

                    <td className="px-4 py-3 font-mono text-[13px] tabular-nums whitespace-nowrap">
                      {row.moisturePct.toFixed(1)}%
                    </td>

                    <td className="px-4 py-3 font-mono text-[13px] tabular-nums whitespace-nowrap">
                      {row.mineralPct.toFixed(1)}%
                    </td>

                    <td className="px-4 py-3 font-mono text-[13px] tabular-nums whitespace-nowrap">
                      {row.ashPct.toFixed(1)}%
                    </td>

                    <td className="px-4 py-3 font-mono text-[13px] tabular-nums whitespace-nowrap">
                      {row.organicPct.toFixed(1)}%
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-md font-label text-[11px] font-semibold ${getGradeBadgeClasses(row.grade)}`}
                      >
                        {getGradeLabel(row.grade)}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center text-sm text-light-on-surface-variant"
                  >
                    Belum ada riwayat evaluasi. Jalankan analisis
                    untuk menyimpan sampel pertama.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="font-body text-xs text-light-on-surface-variant">
          Catatan: Riwayat ini merupakan catatan evaluasi prototype,
          bukan database hasil eksperimen laboratorium.
        </p>
      </section>
    </AppShell>
  );
}