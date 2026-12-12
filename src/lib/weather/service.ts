import "server-only";
import {
  getMlApiBaseUrl,
  requestRecommendations,
  type RecommendClientOptions,
  type RecommendClientResult,
} from "@/lib/ml/recommend-client";
import {
  weatherForecastResponseSchema,
  weatherRecordSchema,
  type ForecastRequest,
  type WeatherForecastResponse,
  type WeatherRecord,
} from "@/lib/ml/schemas";
import {
  WEATHER_UNAVAILABLE_LABEL,
  getJakartaTodayIso,
  isWeatherUnavailable,
  recoverDirectOpenMeteoWeather,
} from "@/lib/weather/open-meteo";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface WeatherServiceOptions {
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  targetDate?: string;
  todayIso?: string;
  businessId?: string;
}

export interface TodayWeatherResult {
  status: "ok" | "unavailable";
  recovered: boolean;
  chipLabel: string;
  weather: WeatherRecord | null;
}

export interface MultiDayWeatherResult {
  status: "ok" | "unavailable";
  data: WeatherForecastResponse | null;
}

export interface RecommendWithWeatherRecoveryResult extends RecommendClientResult {
  weatherRecovered: boolean;
  weatherUnavailable: boolean;
}

const DEFAULT_WEATHER_TIMEOUT_MS = 10_000;

export async function fetchTodayWeatherWithRecovery(
  coords: Coordinates,
  options: WeatherServiceOptions = {},
): Promise<TodayWeatherResult> {
  const baseUrl = getMlApiBaseUrl(options.baseUrl);
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_WEATHER_TIMEOUT_MS;
  const todayIso = options.todayIso ?? getJakartaTodayIso();
  const targetDate = options.targetDate ?? todayIso;

  const query = new URLSearchParams({
    latitude: String(coords.latitude),
    longitude: String(coords.longitude),
  });
  if (options.businessId) {
    query.set("business_id", options.businessId);
  }

  try {
    const response = await fetchImpl(
      `${baseUrl}/weather/today?${query.toString()}`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      },
    );

    if (response.ok) {
      const parsed = weatherRecordSchema.safeParse(await response.json());
      if (parsed.success && !isWeatherUnavailable(parsed.data.source)) {
        return {
          status: "ok",
          recovered: false,
          chipLabel: parsed.data.weather_condition,
          weather: parsed.data,
        };
      }
    }
  } catch {
    // Lanjut ke pemulihan langsung Open-Meteo di bawah.
  }

  const recovered = await recoverDirectOpenMeteoWeather(
    coords.latitude,
    coords.longitude,
    targetDate,
    { fetchImpl, todayIso, bypassCache: true },
  );

  if (recovered) {
    return {
      status: "ok",
      recovered: true,
      chipLabel: recovered.weather_condition,
      weather: recovered,
    };
  }

  return {
    status: "unavailable",
    recovered: false,
    chipLabel: WEATHER_UNAVAILABLE_LABEL,
    weather: null,
  };
}

export async function fetchWeatherForecast(
  coords: Coordinates,
  days: number = 7,
  options: WeatherServiceOptions = {},
): Promise<MultiDayWeatherResult> {
  const baseUrl = getMlApiBaseUrl(options.baseUrl);
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_WEATHER_TIMEOUT_MS;
  const safeDays = Math.min(14, Math.max(1, Math.trunc(days)));

  const query = new URLSearchParams({
    latitude: String(coords.latitude),
    longitude: String(coords.longitude),
    days: String(safeDays),
  });
  if (options.businessId) {
    query.set("business_id", options.businessId);
  }

  try {
    const response = await fetchImpl(
      `${baseUrl}/weather/forecast?${query.toString()}`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      },
    );

    if (!response.ok) {
      return { status: "unavailable", data: null };
    }

    const parsed = weatherForecastResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success || isWeatherUnavailable(parsed.data.source)) {
      return { status: "unavailable", data: null };
    }

    return { status: "ok", data: parsed.data };
  } catch {
    return { status: "unavailable", data: null };
  }
}

/**
 * Meminta rekomendasi ke ML server; jika cuaca dari server tidak tersedia
 * (fallback-offline-engine) dan koordinat valid, mencoba pemulihan Open-Meteo
 * lalu meminta server menghitung ulang rekomendasi dengan data cuaca itu.
 */
export async function requestRecommendationsWithWeatherRecovery(
  request: ForecastRequest,
  options: RecommendClientOptions & { todayIso?: string } = {},
): Promise<RecommendWithWeatherRecoveryResult> {
  const initial = await requestRecommendations(request, options);
  const initialWeatherUnavailable = isWeatherUnavailable(
    initial.data.weather.source,
  );

  if (
    !initialWeatherUnavailable ||
    request.weather != null ||
    request.latitude == null ||
    request.longitude == null
  ) {
    return {
      ...initial,
      weatherRecovered: false,
      weatherUnavailable: initialWeatherUnavailable,
    };
  }

  const recoveredWeather = await recoverDirectOpenMeteoWeather(
    request.latitude,
    request.longitude,
    request.target_date,
    {
      fetchImpl: options.fetchImpl,
      todayIso: options.todayIso,
      bypassCache: true,
    },
  );

  if (!recoveredWeather) {
    return {
      ...initial,
      weatherRecovered: false,
      weatherUnavailable: true,
    };
  }

  const recalculated = await requestRecommendations(
    { ...request, weather: recoveredWeather },
    options,
  );

  return {
    ...recalculated,
    weatherRecovered: true,
    weatherUnavailable: isWeatherUnavailable(recalculated.data.weather.source),
  };
}
