import type { WeatherCategory, WeatherRecord } from "@/lib/ml/schemas";

const UNAVAILABLE_SOURCES = new Set([
  "unavailable",
  "location-required",
  "fallback-offline-engine",
  "unknown",
]);

const WMO_CATEGORY_MAP: Record<number, WeatherCategory> = {
  0: "cerah",
  1: "cerah",
  2: "berawan",
  3: "berawan",
  45: "berawan",
  48: "berawan",
  51: "ringan",
  53: "ringan",
  55: "ringan",
  61: "ringan",
  63: "sedang",
  65: "deras",
  80: "ringan",
  81: "sedang",
  82: "deras",
  95: "deras",
  96: "deras",
  99: "deras",
};

const CATEGORY_CONDITION_LABEL: Record<WeatherCategory, string> = {
  cerah: "Cerah",
  berawan: "Berawan",
  ringan: "Hujan ringan",
  sedang: "Hujan sedang",
  deras: "Hujan deras",
};

export const WEATHER_UNAVAILABLE_LABEL = "Cuaca belum diperhitungkan";

const DIRECT_TIMEOUT_MS = 8_000;
const CACHE_TTL_MS = 15 * 60 * 1000;
const CACHE_MAX_ENTRIES = 64;

const recoveryCache = new Map<string, { at: number; value: WeatherRecord }>();

export function isWeatherUnavailable(source?: string | null): boolean {
  return !source || UNAVAILABLE_SOURCES.has(source);
}

export function mapWmoCodeToWeather(
  code: number,
): { category: WeatherCategory; condition: string } | null {
  if (!Number.isInteger(code)) return null;
  const category = WMO_CATEGORY_MAP[code];
  if (!category) return null;
  return {
    category,
    condition: CATEGORY_CONDITION_LABEL[category],
  };
}

export function getJakartaTodayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export interface RecoverWeatherOptions {
  fetchImpl?: typeof fetch;
  todayIso?: string;
  timeoutMs?: number;
  bypassCache?: boolean;
}

/**
 * Fallback terkontrol ke Open-Meteo hanya saat backend gagal/mengembalikan
 * cuaca tidak tersedia. Menolak kode WMO tidak dikenal atau tanggal meleset.
 */
export async function recoverDirectOpenMeteoWeather(
  latitude: number | null | undefined,
  longitude: number | null | undefined,
  targetDate: string,
  options: RecoverWeatherOptions = {},
): Promise<WeatherRecord | null> {
  if (
    latitude == null ||
    longitude == null ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return null;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
    return null;
  }

  const todayIso = options.todayIso ?? getJakartaTodayIso();
  const aheadDays = Math.round(
    (Date.parse(`${targetDate}T00:00:00Z`) - Date.parse(`${todayIso}T00:00:00Z`)) /
      86_400_000,
  );
  if (!Number.isInteger(aheadDays) || aheadDays < 0 || aheadDays > 13) {
    return null;
  }

  const cacheKey = `${latitude.toFixed(4)},${longitude.toFixed(4)},${targetDate}`;
  if (!options.bypassCache) {
    const cached = recoveryCache.get(cacheKey);
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
      return cached.value;
    }
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DIRECT_TIMEOUT_MS;

  try {
    const query = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      daily: "weather_code",
      timezone: "Asia/Jakarta",
      forecast_days: String(aheadDays + 1),
    });
    const response = await fetchImpl(
      `https://api.open-meteo.com/v1/forecast?${query.toString()}`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      },
    );

    if (!response.ok) return null;

    const json = (await response.json()) as {
      daily?: { time?: unknown; weather_code?: unknown };
    };
    const times = json?.daily?.time;
    const codes = json?.daily?.weather_code;
    if (!Array.isArray(times) || !Array.isArray(codes)) return null;

    const idx = times.indexOf(targetDate);
    if (idx < 0 || typeof codes[idx] !== "number") return null;

    const mapped = mapWmoCodeToWeather(codes[idx]);
    if (!mapped) return null;

    const recovered: WeatherRecord = {
      business_id: null,
      log_date: targetDate,
      forecast_datetime: `${targetDate}T00:00:00Z`,
      temperature: null,
      temperature_min: null,
      temperature_max: null,
      rainfall_mm: null,
      rain_likelihood: null,
      weather_condition: mapped.condition,
      weather_category: mapped.category,
      source: "open-meteo-device",
      fetched_at: new Date().toISOString(),
    };

    if (recoveryCache.size >= CACHE_MAX_ENTRIES) {
      const oldestKey = recoveryCache.keys().next().value;
      if (oldestKey) recoveryCache.delete(oldestKey);
    }
    recoveryCache.set(cacheKey, { at: Date.now(), value: recovered });
    return recovered;
  } catch {
    return null;
  }
}
