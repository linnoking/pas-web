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
  try {
    const ctx = await getAuthenticatedContext();
    if (!ctx) {
      return buildBerandaData();
    }

    const { business } = await getPrimaryBusiness(ctx.supabase);
    if (!business) {
      return buildBerandaData();
    }

    const tradingDate = await getBusinessTradingDate(ctx.supabase, business.id);
    const start30d = shiftIsoDate(tradingDate, -29);

    const [
      { data: summary7d },
      { data: wasteFingerprint },
      { data: menus },
      { data: dailyLogs },
      { data: forecasts },
    ] = await Promise.all([
      ctx.supabase.rpc("get_dashboard_summary", {
        p_business_id: business.id,
        p_days: 7,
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

    return mapLiveDashboardToBerandaData({
      todayDate: tradingDate,
      ownerName: ctx.ownerName,
      business,
      menus: menus ?? [],
      dailyLogs: dailyLogs ?? [],
      forecasts: forecasts ?? [],
      summary7d:
        summary7d && typeof summary7d === "object" && !Array.isArray(summary7d)
          ? (summary7d as Record<string, unknown>)
          : null,
      wasteFingerprint:
        wasteFingerprint &&
        typeof wasteFingerprint === "object" &&
        !Array.isArray(wasteFingerprint)
          ? (wasteFingerprint as Record<string, unknown>)
          : null,
    });
  } catch {
    return buildBerandaData();
  }
}
