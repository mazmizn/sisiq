export type BatchStatus = 'On Target' | 'Needs Validation' | 'Potential Deviation';
export type RawMaterialGrade = 'Good' | 'Moderate' | 'Poor';

export interface ExperimentBatch {
  id: string;
  shortCode: string;
  source: string;
  originDetail: string;
  date: string;
  tempC: number;
  timeMin: number;
  catalystFePct: number;
  atmosphere: string;
  aiScore: number;
  labScore: number | null;
  yieldPct: number;
  energyKwhPerKg: number;
  costPerKgIdr: number;
  status: BatchStatus;
  notes?: string;
}

export interface RawMaterialSample {
  id: string;
  source: string;
  massKg: number;
  moisturePct: number;
  mineralPct: number;
  ashPct: number;
  organicPct: number;
  grade: RawMaterialGrade;
  pretreatment: string;
  issues: string;
  evaluatedAt: string;
}

export interface MaterialPropertyMetric {
  key: string;
  category: string;
  title: string;
  subtitleHtml?: string;
  description: string;
  aiPredicted: number;
  labActual: number | null;
  unit: string;
  targetLabel: string;
  targetValue: number;
  isLowerBetter?: boolean;
  confidencePct: number;
  statusLabel: 'Memenuhi Target' | 'Mendekati Batas' | 'Deviasi Terdeteksi' | 'Menunggu Uji Lab';
  statusTone: 'success' | 'warning' | 'error' | 'neutral';
  aiTargetIndexPct: number;
  labTargetIndexPct: number | null;
}

export interface LifecycleStage {
  step: string;
  title: string;
  summary: string;
  detail: string;
  operator: string;
  verified: boolean;
}

export interface TraceabilityBatch {
  batchId: string;
  passportCode: string;
  materialTitle: string;
  verificationLabel: string;
  processDate: string;
  origin: string;
  sourceShort: string;
  mainParameters: string;
  energyAndYield: string;
  labResultsSummary: string;
  environmentalImpact: string;
  energyKwh: string;
  yieldPct: string;
  stages: LifecycleStage[];
}

export interface ResearchNotification {
  id: string;
  title: string;
  description: string;
  time: string;
  href: string;
  unread: boolean;
}

export const INITIAL_BATCHES: ExperimentBatch[] = [
  {
    id: 'SC-2026-048',
    shortCode: 'B-48',
    source: 'Kakap Merah (Indramayu)',
    originDetail: 'TPI Karangsong, Indramayu',
    date: '02 Des 2026',
    tempC: 950,
    timeMin: 120,
    catalystFePct: 5,
    atmosphere: 'Gas N2',
    aiScore: 86.4,
    labScore: 85.8,
    yieldPct: 34.1,
    energyKwhPerKg: 14.7,
    costPerKgIdr: 126500,
    status: 'On Target',
    notes: 'Kandidat B hasil optimasi AI dengan keseimbangan keteraturan grafitik dan efisiensi energi optimal.',
  },
  {
    id: 'SC-2026-047',
    shortCode: 'B-47',
    source: 'Bandeng (Sidoarjo)',
    originDetail: 'Sentra Pengolahan Bandeng Sidoarjo',
    date: '29 Nov 2026',
    tempC: 900,
    timeMin: 90,
    catalystFePct: 4,
    atmosphere: 'Gas N2',
    aiScore: 82.1,
    labScore: null,
    yieldPct: 31.8,
    energyKwhPerKg: 15.1,
    costPerKgIdr: 132000,
    status: 'Needs Validation',
    notes: 'Menunggu hasil verifikasi kadar abu dan uji difraksi XRD laboratorium.',
  },
  {
    id: 'SC-2026-046',
    shortCode: 'B-46',
    source: 'Nila (Cirata)',
    originDetail: 'Keramba Jaring Apung Cirata',
    date: '26 Nov 2026',
    tempC: 1050,
    timeMin: 150,
    catalystFePct: 8,
    atmosphere: 'Gas N2',
    aiScore: 74.5,
    labScore: 71.2,
    yieldPct: 28.4,
    energyKwhPerKg: 15.6,
    costPerKgIdr: 151000,
    status: 'Potential Deviation',
    notes: 'Suhu tinggi (1050°C) dengan rasio katalis Fe 8.0% memicu aglomerasi partikel dan residu katalis berlebih.',
  },
  {
    id: 'SC-2026-045',
    shortCode: 'B-45',
    source: 'Kakap Putih (Lampung)',
    originDetail: 'Pelabuhan Perikanan Lempasing, Lampung',
    date: '24 Nov 2026',
    tempC: 925,
    timeMin: 120,
    catalystFePct: 5,
    atmosphere: 'Gas N2',
    aiScore: 84.9,
    labScore: 84.2,
    yieldPct: 33.2,
    energyKwhPerKg: 15.1,
    costPerKgIdr: 129400,
    status: 'On Target',
    notes: 'Konsistensi pori baik dan kemurnian karbon memenuhi standar pra-sel.',
  },
  {
    id: 'SC-2026-044',
    shortCode: 'B-44',
    source: 'Kakap Merah (Indramayu)',
    originDetail: 'TPI Karangsong, Indramayu',
    date: '20 Nov 2026',
    tempC: 875,
    timeMin: 90,
    catalystFePct: 3.5,
    atmosphere: 'Gas N2',
    aiScore: 79.6,
    labScore: null,
    yieldPct: 30.8,
    energyKwhPerKg: 16.5,
    costPerKgIdr: 138500,
    status: 'Needs Validation',
    notes: 'Sampel suhu rendah untuk studi batas minimum aktivasi katalis Fe.',
  },
  {
    id: 'SC-2026-043',
    shortCode: 'B-43',
    source: 'Bandeng (Sidoarjo)',
    originDetail: 'Sentra Pengolahan Bandeng Sidoarjo',
    date: '16 Nov 2026',
    tempC: 850,
    timeMin: 90,
    catalystFePct: 3,
    atmosphere: 'Gas N2',
    aiScore: 78.6,
    labScore: 78.1,
    yieldPct: 30.2,
    energyKwhPerKg: 17.2,
    costPerKgIdr: 148000,
    status: 'On Target',
    notes: 'Baseline eksperimen awal sebelum optimasi multi-tujuan.',
  },
];

export const INITIAL_RAW_MATERIALS: RawMaterialSample[] = [
  {
    id: "RM-2026-048",
    source: "Sisik Ikan",
    massKg: 24.5,
    moisturePct: 8.1,
    mineralPct: 37.4,
    ashPct: 28.9,
    organicPct: 54.2,
    grade: "Good",
    pretreatment:
      "Demineralisasi standar dengan HCl 1.0 M selama 4 jam pada suhu ruang, dilanjutkan pengeringan oven 80°C.",
    issues:
      "Tidak ada kendala signifikan berdasarkan parameter simulasi. Hasil perlu dikonfirmasi melalui pengujian material.",
    evaluatedAt: "Data Simulasi",
  },
  {
    id: "RM-2026-047",
    source: "Sisik Ikan",
    massKg: 19.0,
    moisturePct: 12.6,
    mineralPct: 41.8,
    ashPct: 36.2,
    organicPct: 46.5,
    grade: "Moderate",
    pretreatment:
      "Evaluasi kebutuhan demineralisasi dan pengeringan lanjutan berdasarkan karakteristik sampel.",
    issues:
      "Parameter kadar abu atau air menunjukkan kebutuhan preprocessing lebih lanjut. Rekomendasi merupakan simulasi rule-based.",
    evaluatedAt: "Data Simulasi",
  },
  {
    id: "RM-2026-046",
    source: "Sisik Ikan",
    massKg: 15.2,
    moisturePct: 16.4,
    mineralPct: 46.1,
    ashPct: 42.8,
    organicPct: 39.8,
    grade: "Poor",
    pretreatment:
      "Evaluasi ulang proses demineralisasi dan pengeringan sebelum material dipertimbangkan untuk karbonisasi.",
    issues:
      "Parameter simulasi menunjukkan kadar abu dan air tinggi serta fraksi organik rendah. Perlu verifikasi karakteristik material.",
    evaluatedAt: "Data Simulasi",
  },
];

export const INITIAL_NOTIFICATIONS: ResearchNotification[] = [
  {
    id: 'notif-1',
    title: 'Kandidat B Siap Divalidasi',
    description: 'Simulasi grafitisasi 950°C menunjukkan potensi efisiensi energi 14%.',
    time: 'Baru saja',
    href: '/ai-optimization',
    unread: true,
  },
  {
    id: 'notif-2',
    title: 'Batch SC-2026-047',
    description: 'Memerlukan verifikasi kadar abu laboratorium.',
    time: '2 jam lalu',
    href: '/batch-monitoring',
    unread: true,
  },
  {
    id: 'notif-3',
    title: 'Deviasi Batch SC-2026-046',
    description: 'Terdeteksi selisih kualitas lab 71.2 vs prediksi 74.5 pada katalis Fe 8%.',
    time: '1 hari lalu',
    href: '/batch-monitoring',
    unread: false,
  },
];

export const BATCH_QUALITY_PROFILES: Record<string, MaterialPropertyMetric[]> = {
  'SC-2026-048': [
    {
      key: 'ig_id',
      category: 'Struktur Karbon',
      title: 'Keteraturan Grafitik (IG/ID)',
      description: 'Rasio struktur grafit teratur terhadap cacat karbon',
      aiPredicted: 1.18,
      labActual: 1.15,
      unit: '',
      targetLabel: '≥ 1.10',
      targetValue: 1.1,
      confidencePct: 88,
      statusLabel: 'Memenuhi Target',
      statusTone: 'success',
      aiTargetIndexPct: 107,
      labTargetIndexPct: 104,
    },
    {
      key: 'purity',
      category: 'Komposisi Unsur',
      title: 'Kemurnian Karbon (%)',
      description: 'Fraksi karbon tetap setelah purifikasi asam',
      aiPredicted: 96.4,
      labActual: 95.9,
      unit: '%',
      targetLabel: '≥ 95.0%',
      targetValue: 95.0,
      confidencePct: 91,
      statusLabel: 'Memenuhi Target',
      statusTone: 'success',
      aiTargetIndexPct: 101,
      labTargetIndexPct: 101,
    },
    {
      key: 'ash',
      category: 'Impuritas Mineral',
      title: 'Kadar Abu Akhir (%)',
      description: 'Sisa mineral non-karbon pasca-purifikasi',
      aiPredicted: 1.8,
      labActual: 2.1,
      unit: '%',
      targetLabel: '≤ 2.5%',
      targetValue: 2.5,
      isLowerBetter: true,
      confidencePct: 85,
      statusLabel: 'Memenuhi Target',
      statusTone: 'success',
      aiTargetIndexPct: 110,
      labTargetIndexPct: 105,
    },
    {
      key: 'bet',
      category: 'Morfologi Pori',
      title: 'Luas Permukaan BET (m²/g)',
      description: 'Area pori BET untuk efisiensi antarmuka elektrolit',
      aiPredicted: 142,
      labActual: 154,
      unit: '',
      targetLabel: '80–150',
      targetValue: 150,
      confidencePct: 79,
      statusLabel: 'Mendekati Batas',
      statusTone: 'warning',
      aiTargetIndexPct: 95,
      labTargetIndexPct: 90,
    },
    {
      key: 'fe_residue',
      category: 'Sisa Logam Katalis',
      title: 'Residu Katalis Besi (%)',
      description: 'Sisa Fe setelah pencucian asam lanjutan',
      aiPredicted: 0.62,
      labActual: 0.7,
      unit: '%',
      targetLabel: '≤ 1.00%',
      targetValue: 1.0,
      isLowerBetter: true,
      confidencePct: 86,
      statusLabel: 'Memenuhi Target',
      statusTone: 'success',
      aiTargetIndexPct: 112,
      labTargetIndexPct: 107,
    },
    {
      key: 'yield',
      category: 'Efisiensi Massa',
      title: 'Rendemen Produksi (%)',
      description: 'Persentase massa bio-karbon terhadap sisik kering',
      aiPredicted: 34.1,
      labActual: 33.6,
      unit: '%',
      targetLabel: '≥ 32.0%',
      targetValue: 32.0,
      confidencePct: 89,
      statusLabel: 'Memenuhi Target',
      statusTone: 'success',
      aiTargetIndexPct: 106,
      labTargetIndexPct: 105,
    },
  ],
  'SC-2026-047': [
    {
      key: 'ig_id',
      category: 'Struktur Karbon',
      title: 'Keteraturan Grafitik (IG/ID)',
      description: 'Rasio struktur grafit teratur terhadap cacat karbon',
      aiPredicted: 1.11,
      labActual: null,
      unit: '',
      targetLabel: '≥ 1.10',
      targetValue: 1.1,
      confidencePct: 82,
      statusLabel: 'Menunggu Uji Lab',
      statusTone: 'neutral',
      aiTargetIndexPct: 101,
      labTargetIndexPct: null,
    },
    {
      key: 'purity',
      category: 'Komposisi Unsur',
      title: 'Kemurnian Karbon (%)',
      description: 'Fraksi karbon tetap setelah purifikasi asam',
      aiPredicted: 94.8,
      labActual: null,
      unit: '%',
      targetLabel: '≥ 95.0%',
      targetValue: 95.0,
      confidencePct: 84,
      statusLabel: 'Mendekati Batas',
      statusTone: 'warning',
      aiTargetIndexPct: 99,
      labTargetIndexPct: null,
    },
    {
      key: 'ash',
      category: 'Impuritas Mineral',
      title: 'Kadar Abu Akhir (%)',
      description: 'Sisa mineral non-karbon pasca-purifikasi',
      aiPredicted: 2.4,
      labActual: null,
      unit: '%',
      targetLabel: '≤ 2.5%',
      targetValue: 2.5,
      isLowerBetter: true,
      confidencePct: 80,
      statusLabel: 'Menunggu Uji Lab',
      statusTone: 'neutral',
      aiTargetIndexPct: 102,
      labTargetIndexPct: null,
    },
    {
      key: 'bet',
      category: 'Morfologi Pori',
      title: 'Luas Permukaan BET (m²/g)',
      description: 'Area pori BET untuk efisiensi antarmuka elektrolit',
      aiPredicted: 128,
      labActual: null,
      unit: '',
      targetLabel: '80–150',
      targetValue: 150,
      confidencePct: 78,
      statusLabel: 'Memenuhi Target',
      statusTone: 'success',
      aiTargetIndexPct: 100,
      labTargetIndexPct: null,
    },
    {
      key: 'fe_residue',
      category: 'Sisa Logam Katalis',
      title: 'Residu Katalis Besi (%)',
      description: 'Sisa Fe setelah pencucian asam lanjutan',
      aiPredicted: 0.74,
      labActual: null,
      unit: '%',
      targetLabel: '≤ 1.00%',
      targetValue: 1.0,
      isLowerBetter: true,
      confidencePct: 83,
      statusLabel: 'Memenuhi Target',
      statusTone: 'success',
      aiTargetIndexPct: 105,
      labTargetIndexPct: null,
    },
    {
      key: 'yield',
      category: 'Efisiensi Massa',
      title: 'Rendemen Produksi (%)',
      description: 'Persentase massa bio-karbon terhadap sisik kering',
      aiPredicted: 31.8,
      labActual: null,
      unit: '%',
      targetLabel: '≥ 32.0%',
      targetValue: 32.0,
      confidencePct: 85,
      statusLabel: 'Mendekati Batas',
      statusTone: 'warning',
      aiTargetIndexPct: 99,
      labTargetIndexPct: null,
    },
  ],
  'SC-2026-046': [
    {
      key: 'ig_id',
      category: 'Struktur Karbon',
      title: 'Keteraturan Grafitik (IG/ID)',
      description: 'Rasio struktur grafit teratur terhadap cacat karbon',
      aiPredicted: 1.09,
      labActual: 1.02,
      unit: '',
      targetLabel: '≥ 1.10',
      targetValue: 1.1,
      confidencePct: 74,
      statusLabel: 'Deviasi Terdeteksi',
      statusTone: 'error',
      aiTargetIndexPct: 99,
      labTargetIndexPct: 92,
    },
    {
      key: 'purity',
      category: 'Komposisi Unsur',
      title: 'Kemurnian Karbon (%)',
      description: 'Fraksi karbon tetap setelah purifikasi asam',
      aiPredicted: 92.6,
      labActual: 90.8,
      unit: '%',
      targetLabel: '≥ 95.0%',
      targetValue: 95.0,
      confidencePct: 77,
      statusLabel: 'Deviasi Terdeteksi',
      statusTone: 'error',
      aiTargetIndexPct: 97,
      labTargetIndexPct: 95,
    },
    {
      key: 'ash',
      category: 'Impuritas Mineral',
      title: 'Kadar Abu Akhir (%)',
      description: 'Sisa mineral non-karbon pasca-purifikasi',
      aiPredicted: 3.1,
      labActual: 3.8,
      unit: '%',
      targetLabel: '≤ 2.5%',
      targetValue: 2.5,
      isLowerBetter: true,
      confidencePct: 76,
      statusLabel: 'Deviasi Terdeteksi',
      statusTone: 'error',
      aiTargetIndexPct: 82,
      labTargetIndexPct: 74,
    },
    {
      key: 'bet',
      category: 'Morfologi Pori',
      title: 'Luas Permukaan BET (m²/g)',
      description: 'Area pori BET untuk efisiensi antarmuka elektrolit',
      aiPredicted: 175,
      labActual: 192,
      unit: '',
      targetLabel: '80–150',
      targetValue: 150,
      confidencePct: 71,
      statusLabel: 'Mendekati Batas',
      statusTone: 'warning',
      aiTargetIndexPct: 86,
      labTargetIndexPct: 79,
    },
    {
      key: 'fe_residue',
      category: 'Sisa Logam Katalis',
      title: 'Residu Katalis Besi (%)',
      description: 'Sisa Fe setelah pencucian asam lanjutan',
      aiPredicted: 1.25,
      labActual: 1.62,
      unit: '%',
      targetLabel: '≤ 1.00%',
      targetValue: 1.0,
      isLowerBetter: true,
      confidencePct: 75,
      statusLabel: 'Deviasi Terdeteksi',
      statusTone: 'error',
      aiTargetIndexPct: 80,
      labTargetIndexPct: 68,
    },
    {
      key: 'yield',
      category: 'Efisiensi Massa',
      title: 'Rendemen Produksi (%)',
      description: 'Persentase massa bio-karbon terhadap sisik kering',
      aiPredicted: 28.4,
      labActual: 27.6,
      unit: '%',
      targetLabel: '≥ 32.0%',
      targetValue: 32.0,
      confidencePct: 81,
      statusLabel: 'Deviasi Terdeteksi',
      statusTone: 'error',
      aiTargetIndexPct: 89,
      labTargetIndexPct: 86,
    },
  ],
};

export const TRACEABILITY_BATCHES: TraceabilityBatch[] = [
  {
    batchId: 'SC-2026-048',
    passportCode: 'SCARB-PAS-048-ID',
    materialTitle: 'Bio-Karbon Grafitik Sisik Kakap Merah',
    verificationLabel: 'Terverifikasi Lab',
    processDate: '02 Des 2026',
    origin: 'TPI Karangsong, Indramayu',
    sourceShort: 'Indramayu (Kakap Merah)',
    mainParameters: '950°C · 120 mnt · Fe 5% · N2',
    energyAndYield: '14.7 kWh/kg · Rendemen 33.6%',
    labResultsSummary: 'Karbon 95.9% · Abu 2.1% · IG/ID 1.15',
    environmentalImpact: '24.5 kg limbah terdaur · -41% CO2e',
    energyKwh: '14.7 kWh/kg',
    yieldPct: '33.6%',
    stages: [
      {
        step: '01',
        title: 'Pengumpulan Sisik Ikan',
        summary: 'TPI Indramayu',
        detail: 'Pengumpulan 25 kg limbah sisik Kakap Merah segar dari mitra nelayan TPI Karangsong.',
        operator: 'Tim Logistik Bio-Massa',
        verified: true,
      },
      {
        step: '02',
        title: 'Persiapan Bahan Baku',
        summary: 'Cuci & Kering 80°C',
        detail: 'Pencucian bertahap air deionisasi dan pengeringan konveksi hingga kadar air 8.1%.',
        operator: 'Lab Pra-Perlakuan',
        verified: true,
      },
      {
        step: '03',
        title: 'Demineralisasi',
        summary: 'HCl 1.0 M · 4 jam',
        detail: 'Pelarutan hidroksiapatit Ca-P menggunakan HCl 1.0 M selama 4 jam untuk menekan kadar abu.',
        operator: 'Dr. Nadia Kusuma',
        verified: true,
      },
      {
        step: '04',
        title: 'Persiapan Prekursor',
        summary: 'Impregnasi Fe 5%',
        detail: 'Impregnasi katalis garam besi (FeCl3) 5.0% w/w untuk menurunkan energi aktivasi grafitisasi.',
        operator: 'Lab Sintesis Katalitik',
        verified: true,
      },
      {
        step: '05',
        title: 'Karbonisasi',
        summary: '500°C · N2 · 60 mnt',
        detail: 'Pirolisis awal pada 500°C laju pemanasan 5°C/menit dalam atmosfer Nitrogen (N2).',
        operator: 'Operator Tungku Tabung',
        verified: true,
      },
      {
        step: '06',
        title: 'Grafitisasi Katalitik',
        summary: '950°C · 120 mnt',
        detail: 'Perlakuan termal katalitik pada 950°C selama 120 menit sesuai rekomendasi Kandidat B AI.',
        operator: 'Dr. Nadia Kusuma',
        verified: true,
      },
      {
        step: '07',
        title: 'Purifikasi',
        summary: 'Pencucian Residu Fe',
        detail: 'Pencucian asam pasca-grafitisasi untuk melarutkan partikel katalis besi hingga residu 0.70%.',
        operator: 'Lab Purifikasi',
        verified: true,
      },
      {
        step: '08',
        title: 'Rekayasa Partikel',
        summary: 'Ball-mill D50 12 µm',
        detail: 'Penggilingan dan pengayakan fraksi ukuran partikel D50 = 12 µm untuk keseragaman slurry anoda.',
        operator: 'Lab Rekayasa Serbuk',
        verified: true,
      },
      {
        step: '09',
        title: 'Pengujian Material',
        summary: 'Skor Lab 85.8 / 100',
        detail: 'Karakterisasi Raman/XRD (IG/ID 1.15), BET (154 m²/g), dan TGA (Karbon 95.9%).',
        operator: 'Unit Karakterisasi',
        verified: true,
      },
    ],
  },
  {
    batchId: 'SC-2026-045',
    passportCode: 'SCARB-PAS-045-ID',
    materialTitle: 'Bio-Karbon Grafitik Sisik Kakap Putih',
    verificationLabel: 'Terverifikasi Lab',
    processDate: '24 Nov 2026',
    origin: 'Pelabuhan Perikanan Lempasing, Lampung',
    sourceShort: 'Lampung (Kakap Putih)',
    mainParameters: '925°C · 120 mnt · Fe 5% · N2',
    energyAndYield: '15.1 kWh/kg · Rendemen 33.2%',
    labResultsSummary: 'Karbon 95.3% · Abu 2.3% · IG/ID 1.12',
    environmentalImpact: '21.8 kg limbah terdaur · -38% CO2e',
    energyKwh: '15.1 kWh/kg',
    yieldPct: '33.2%',
    stages: [
      {
        step: '01',
        title: 'Pengumpulan Sisik Ikan',
        summary: 'Lempasing Lampung',
        detail: 'Pengumpulan 22 kg sisik Kakap Putih hasil sortasi fillet ekspor.',
        operator: 'Tim Logistik Bio-Massa',
        verified: true,
      },
      {
        step: '02',
        title: 'Persiapan Bahan Baku',
        summary: 'Cuci & Kering 80°C',
        detail: 'Pencucian air deionisasi dan pengeringan hingga kadar air 8.7%.',
        operator: 'Lab Pra-Perlakuan',
        verified: true,
      },
      {
        step: '03',
        title: 'Demineralisasi',
        summary: 'HCl 1.0 M · 4.5 jam',
        detail: 'Demineralisasi asam tunggal untuk memisahkan matriks kalsium fosfat.',
        operator: 'Dr. Nadia Kusuma',
        verified: true,
      },
      {
        step: '04',
        title: 'Persiapan Prekursor',
        summary: 'Impregnasi Fe 5%',
        detail: 'Penambahan larutan FeCl3 5.0% dan pengadukan ultrasonik 45 menit.',
        operator: 'Lab Sintesis Katalitik',
        verified: true,
      },
      {
        step: '05',
        title: 'Karbonisasi',
        summary: '500°C · N2 · 60 mnt',
        detail: 'Karbonisasi bertahap dalam aliran Nitrogen murni 200 mL/mnt.',
        operator: 'Operator Tungku Tabung',
        verified: true,
      },
      {
        step: '06',
        title: 'Grafitisasi Katalitik',
        summary: '925°C · 120 mnt',
        detail: 'Pemanasan tungku grafitisasi pada 925°C selama 120 menit.',
        operator: 'Dr. Nadia Kusuma',
        verified: true,
      },
      {
        step: '07',
        title: 'Purifikasi',
        summary: 'Pencucian Residu Fe',
        detail: 'Pencucian asam encer dan bilas netral hingga pH 7.0.',
        operator: 'Lab Purifikasi',
        verified: true,
      },
      {
        step: '08',
        title: 'Rekayasa Partikel',
        summary: 'Ball-mill D50 14 µm',
        detail: 'Pengayakan mesh 400 untuk distribusi ukuran partikel homogen.',
        operator: 'Lab Rekayasa Serbuk',
        verified: true,
      },
      {
        step: '09',
        title: 'Pengujian Material',
        summary: 'Skor Lab 84.2 / 100',
        detail: 'Validasi Raman IG/ID 1.12, kemurnian karbon 95.3%, abu akhir 2.3%.',
        operator: 'Unit Karakterisasi',
        verified: true,
      },
    ],
  },
];

export function evaluateRawMaterialRules(input: {
  id: string;
  source: string;
  massKg: number;
  moisturePct: number;
  mineralPct: number;
  ashPct: number;
  organicPct: number;
}): RawMaterialSample {
  let grade: RawMaterialGrade;
  let pretreatment: string;
  let issues: string;

  if (input.ashPct <= 32 && input.moisturePct <= 10 && input.organicPct >= 48) {
    grade = "Good";

    pretreatment =
      "Parameter simulasi menunjukkan kandidat untuk preprocessing standar. Kebutuhan demineralisasi dan pengeringan tetap harus ditentukan berdasarkan pengujian material.";

    issues =
      "Tidak ada kendala signifikan berdasarkan aturan prototype. Klasifikasi ini belum tervalidasi dengan eksperimen laboratorium.";
  } else if (input.ashPct <= 38 && input.moisturePct <= 14) {
    grade = "Moderate";

    pretreatment =
      "Evaluasi kebutuhan demineralisasi dan pengeringan tambahan berdasarkan hasil karakterisasi material.";

    issues =
      "Parameter simulasi menunjukkan potensi kendala kadar abu atau air. Dampak aktual terhadap rendemen belum tervalidasi.";
  } else {
    grade = "Poor";

    pretreatment =
      "Evaluasi ulang preprocessing, demineralisasi, dan pengeringan sebelum material dipertimbangkan untuk karbonisasi.";

    issues =
      "Parameter simulasi menunjukkan potensi residu mineral tinggi atau fraksi organik rendah. Perlu karakterisasi material lebih lanjut.";
  }

  return {
    ...input,
    source: "Sisik Ikan",
    grade,
    pretreatment,
    issues,
    evaluatedAt: "Data Simulasi",
  };
}