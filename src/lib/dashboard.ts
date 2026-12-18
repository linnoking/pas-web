import "server-only";
import {
  buildBerandaData,
  type BerandaData,
} from "@/components/beranda/beranda-data";
import {
  getAuthenticatedContext,
  getBusinessTradingDate,
  getPrimaryBusiness,
} from "@/lib/data/context";
import { mapLiveDashboardToBerandaData } from "@/lib/data/dashboard-mapper";
import { fetchTodayWeatherWithRecovery } from "@/lib/weather/service";

function shiftIsoDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

/**
 * Single seam for the Beranda data source.
 * Reads live Supabase data for the signed-in owner and falls back cleanly
 * to the Warung Bu Sari sample when no business exists yet.
 */
export async function loadDashboardData(): Promise<BerandaData> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return buildBerandaData();
  }

  const { business, error: businessError } = await getPrimaryBusiness(
    ctx.supabase,
  );
  if (businessError) throw new Error("Gagal memuat profil usaha.");
  if (!business) return buildBerandaData();

  const tradingDate = await getBusinessTradingDate(ctx.supabase, business.id);
  const start30d = shiftIsoDate(tradingDate, -29);

  const [
    summaryResult,
    wasteResult,
    menusResult,
    dailyLogsResult,
    forecastsResult,
  ] = await Promise.all([
    ctx.supabase.rpc("get_dashboard_summary", {
      p_business_id: business.id,
      p_days: 7,
      p_target_date: tradingDate,
    }),
    ctx.supabase.rpc("get_waste_fingerprint", {
      p_business_id: business.id,
    }),
    ctx.supabase
      .from("menus")
      .select("*")
      .eq("business_id", business.id)
      .order("created_at", { ascending: true }),
    ctx.supabase
      .from("daily_logs")
      .select("*")
      .eq("business_id", business.id)
      .gte("log_date", start30d)
      .lte("log_date", tradingDate)
      .order("log_date", { ascending: true }),
    ctx.supabase
      .from("forecasts")
      .select("*")
      .eq("business_id", business.id)
      .gte("forecast_date", start30d)
      .lte("forecast_date", tradingDate),
  ]);

  if (
    summaryResult.error ||
    wasteResult.error ||
    menusResult.error ||
    dailyLogsResult.error ||
    forecastsResult.error
  ) {
    throw new Error("Gagal memuat data beranda. Coba muat ulang halaman.");
  }

  let weather: {
    summary: string;
    tempLabel: string;
    note: string;
  } | null = null;
  if (
    typeof business.latitude === "number" &&
    Number.isFinite(business.latitude) &&
    typeof business.longitude === "number" &&
    Number.isFinite(business.longitude)
  ) {
    try {
      const result = await fetchTodayWeatherWithRecovery(
        { latitude: business.latitude, longitude: business.longitude },
        { businessId: business.id, targetDate: tradingDate },
      );
      weather = {
        summary: result.chipLabel,
        tempLabel:
          result.weather?.temperature != null
            ? `${Math.round(result.weather.temperature)}°C`
            : "",
        note:
          result.status === "ok"
            ? "Prakiraan lokasi usaha"
            : "Prakiraan belum tersedia",
      };
    } catch {
      weather = null;
    }
  }

  return mapLiveDashboardToBerandaData({
    todayDate: tradingDate,
    ownerName: ctx.ownerName,
    business,
    weather,
    menus: menusResult.data ?? [],
    dailyLogs: dailyLogsResult.data ?? [],
    forecasts: forecastsResult.data ?? [],
    summary7d:
      summaryResult.data &&
      typeof summaryResult.data === "object" &&
      !Array.isArray(summaryResult.data)
        ? (summaryResult.data as Record<string, unknown>)
        : null,
    wasteFingerprint:
      wasteResult.data &&
      typeof wasteResult.data === "object" &&
      !Array.isArray(wasteResult.data)
        ? (wasteResult.data as Record<string, unknown>)
        : null,
  });
}
