import "server-only";
import { buildLocalFallbackForecast } from "@/lib/ml/fallback";
import {
  forecastRequestSchema,
  forecastResponseSchema,
  type ForecastRequest,
  type ForecastResponse,
} from "@/lib/ml/schemas";

const DEFAULT_ML_API_BASE_URL = "https://pas-ml-api.onrender.com";
const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_RETRIES = 1;
const DEFAULT_RETRY_DELAY_MS = 400;

export interface RecommendClientOptions {
  baseUrl?: string;
  timeoutMs?: number;
  maxRetries?: number;
  retryDelayMs?: number;
  fetchImpl?: typeof fetch;
}

export interface RecommendClientResult {
  source: "ml-api" | "local-estimate";
  isTemporaryFallback: boolean;
  canRetry: boolean;
  fallbackNotice: string | null;
  data: ForecastResponse;
}

export function getMlApiBaseUrl(override?: string): string {
  const raw = (
    override ??
    process.env.ML_API_BASE_URL ??
    DEFAULT_ML_API_BASE_URL
  ).trim();
  const parsed = new URL(raw);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("ML_API_BASE_URL harus menggunakan protokol http atau https.");
  }
  return parsed.origin;
}

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status >= 500 || status === 408 || status === 429;
}

export async function requestRecommendations(
  rawRequest: ForecastRequest,
  options: RecommendClientOptions = {},
): Promise<RecommendClientResult> {
  const request = forecastRequestSchema.parse(rawRequest);
  const baseUrl = getMlApiBaseUrl(options.baseUrl);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const retryDelayMs = options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
  const fetchImpl = options.fetchImpl ?? fetch;

  let lastReason = "Layanan prediksi sedang tidak terjangkau.";

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetchImpl(`${baseUrl}/forecast/recommend`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(request),
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!response.ok) {
        lastReason = `Server prediksi mengembalikan status HTTP ${response.status}.`;
        if (isRetryableStatus(response.status) && attempt < maxRetries) {
          await sleep(retryDelayMs);
          continue;
        }
        break;
      }

      let rawJson: unknown;
      try {
        rawJson = await response.json();
      } catch {
        lastReason = "Respons server prediksi tidak valid (bukan JSON).";
        break;
      }

      const validated = forecastResponseSchema.safeParse(rawJson);
      if (!validated.success) {
        lastReason =
          "Respons server prediksi tidak valid dan tidak sesuai kontrak. Menampilkan perkiraan lokal sementara.";
        break;
      }

      return {
        source: "ml-api",
        isTemporaryFallback: false,
        canRetry: false,
        fallbackNotice: null,
        data: validated.data,
      };
    } catch (err) {
      const isTimeout =
        err instanceof Error &&
        (err.name === "TimeoutError" || err.name === "AbortError");
      lastReason = isTimeout
        ? "Permintaan ke layanan prediksi melewati batas waktu. Menampilkan perkiraan lokal sementara; silakan coba lagi."
        : "Gagal terhubung ke layanan prediksi. Menampilkan perkiraan lokal sementara; silakan coba lagi.";

      if (attempt < maxRetries) {
        await sleep(retryDelayMs);
        continue;
      }
    }
  }

  return {
    source: "local-estimate",
    isTemporaryFallback: true,
    canRetry: true,
    fallbackNotice: lastReason,
    data: buildLocalFallbackForecast(request, lastReason),
  };
}
