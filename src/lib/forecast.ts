import { DEMO_MENUS } from "./menu.ts";

export type ForecastMode = "hemat" | "seimbang" | "aman";

export type ForecastWeather = "cerah" | "mendung" | "hujan";

export type ForecastInput = {
  sold: string;
  preorders: string;
  leftover: string;
  weather: ForecastWeather;
  mode: ForecastMode;
};

export type ForecastField = "sold" | "preorders" | "leftover";

export type ForecastErrors = Partial<Record<ForecastField, string>>;

export type ForecastRow = {
  menuId: string;
  name: string;
  plan: number;
  suggested: number;
  delta: number;
  capacity: number;
};

export type ForecastResult = {
  rows: ForecastRow[];
  total: number;
  planTotal: number;
  delta: number;
  growth: number;
  sold: number;
  preorders: number;
  leftover: number;
  weather: ForecastWeather;
  mode: ForecastMode;
  reasons: string[];
};

export const BASE_SOLD = 79;

export const BASE_PLAN_TOTAL = 188;

export const FORECAST_MODES: Array<{
  id: ForecastMode;
  label: string;
  desc: string;
}> = [
  { id: "hemat", label: "Hemat", desc: "Kurangi risiko sisa." },
  { id: "seimbang", label: "Seimbang", desc: "Ikuti pola penjualan." },
  { id: "aman", label: "Aman", desc: "Siapkan sedikit lebih banyak." },
];

export const FORECAST_WEATHER: Array<{
  id: ForecastWeather;
  label: string;
  desc: string;
}> = [
  { id: "cerah", label: "Cerah", desc: "Permintaan normal." },
  { id: "mendung", label: "Mendung", desc: "Sedikit lebih sepi." },
  { id: "hujan", label: "Hujan", desc: "Warung cenderung lebih sepi." },
];

export const DEFAULT_FORECAST: ForecastInput = {
  sold: String(BASE_SOLD),
  preorders: "5",
  leftover: "5",
  weather: "cerah",
  mode: "seimbang",
};

const MODE_FACTORS: Record<ForecastMode, number> = {
  hemat: 0.92,
  seimbang: 1,
  aman: 1.07,
};

const WEATHER_FACTORS: Record<ForecastWeather, number> = {
  cerah: 1,
  mendung: 0.96,
  hujan: 0.9,
};

const PLAN_ROWS = [
  { menuId: "ayam-geprek", plan: 86, capacity: 120 },
  { menuId: "nasi-goreng", plan: 42, capacity: 100 },
  { menuId: "es-teh", plan: 60, capacity: 150 },
];

const WEATHER_LABELS: Record<ForecastWeather, string> = {
  cerah: "Cuaca cerah, permintaan diperkirakan normal.",
  mendung: "Cuaca mendung, permintaan sedikit turun.",
  hujan: "Cuaca hujan, produksi dikurangi sedikit.",
};

const MODE_LABELS: Record<ForecastMode, string> = {
  hemat: "Mode hemat: sisa ditekan, produksi dikurangi 8%.",
  seimbang: "Mode seimbang: mengikuti pola penjualan terakhir.",
  aman: "Mode aman: produksi ditambah 7% agar tidak kehabisan.",
};

function readNumber(raw: string): number {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return 0;
  const value = Number(trimmed);
  return Number.isSafeInteger(value) ? Math.min(value, 500) : 0;
}

function roundToTwo(value: number): number {
  return Math.round(value / 2) * 2;
}

export function computeForecast(input: ForecastInput): ForecastResult {
  const sold = readNumber(input.sold);
  const preorders = readNumber(input.preorders);
  const leftover = readNumber(input.leftover);
  const growth = Math.min(1.4, Math.max(0.6, sold / BASE_SOLD));
  const weatherFactor = WEATHER_FACTORS[input.weather];
  const modeFactor = MODE_FACTORS[input.mode];

  const rows = PLAN_ROWS.map((row) => {
    const menu = DEMO_MENUS.find((item) => item.id === row.menuId);
    const weight = row.plan / BASE_PLAN_TOTAL;
    const raw =
      row.plan * growth * weatherFactor * modeFactor +
      preorders * weight -
      leftover * weight;
    const suggested = Math.max(
      0,
      Math.min(row.capacity, roundToTwo(raw)),
    );
    return {
      menuId: row.menuId,
      name: menu?.name ?? "Menu",
      plan: row.plan,
      suggested,
      delta: suggested - row.plan,
      capacity: row.capacity,
    };
  });

  const total = rows.reduce((sum, row) => sum + row.suggested, 0);
  const reasons = [
    `Terjual kemarin ${sold} porsi.`,
    preorders > 0
      ? `${preorders} pre-order besok ikut dihitung.`
      : "Belum ada pre-order untuk besok.",
    leftover > 0
      ? `Sisa ${leftover} porsi layak jual mengurangi produksi.`
      : "Tidak ada sisa stok yang mengurangi produksi.",
    WEATHER_LABELS[input.weather],
    MODE_LABELS[input.mode],
  ];

  return {
    rows,
    total,
    planTotal: BASE_PLAN_TOTAL,
    delta: total - BASE_PLAN_TOTAL,
    growth,
    sold,
    preorders,
    leftover,
    weather: input.weather,
    mode: input.mode,
    reasons,
  };
}

export function forecastErrors(input: ForecastInput): ForecastErrors {
  const errors: ForecastErrors = {};
  const fields: Array<[ForecastField, string, string]> = [
    ["sold", "Terjual kemarin", input.sold],
    ["preorders", "Pre-order besok", input.preorders],
    ["leftover", "Sisa layak jual", input.leftover],
  ];

  for (const [field, label, raw] of fields) {
    const trimmed = raw.trim();
    if (trimmed === "") continue;
    if (!/^\d+$/.test(trimmed)) {
      errors[field] = `${label} harus berupa angka.`;
      continue;
    }
    if (Number(trimmed) > 500) {
      errors[field] = `${label} maksimal 500 porsi.`;
    }
  }

  return errors;
}

export function forecastInputError(input: ForecastInput): string | null {
  const errors = forecastErrors(input);
  return Object.values(errors)[0] ?? null;
}
