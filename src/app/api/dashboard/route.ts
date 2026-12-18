import { NextResponse, type NextRequest } from "next/server";
import {
  PRIVATE_NO_STORE_HEADERS,
  getAuthenticatedContext,
  getBusinessTradingDate,
  getPrimaryBusiness,
} from "@/lib/data/context";
import { mapLiveDashboardToBerandaData } from "@/lib/data/dashboard-mapper";
import { isUuid } from "@/lib/data/validation";

function shiftIsoDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

export async function GET(request: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { searchParams } = request.nextUrl;
  const businessIdParam = searchParams.get("businessId");
  const rawDays = Number(searchParams.get("days") ?? "7");
  const days = Number.isFinite(rawDays)
    ? Math.min(90, Math.max(1, Math.trunc(rawDays)))
    : 7;

  if (businessIdParam && !isUuid(businessIdParam)) {
    return NextResponse.json(
      { error: "Parameter businessId tidak valid." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { business, error: bizErr } = await getPrimaryBusiness(
    ctx.supabase,
    businessIdParam ?? undefined,
  );
  if (bizErr) {
    return NextResponse.json(
      { error: "Gagal memuat profil usaha." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  if (!business) {
    return NextResponse.json(
      {
        needsOnboarding: true,
        business: null,
        tradingDate: null,
        summary: null,
        todayPlan: null,
        wasteFingerprint: null,
        beranda: null,
      },
      { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const tradingDate = await getBusinessTradingDate(ctx.supabase, business.id);
  const start30d = shiftIsoDate(tradingDate, -29);

  const [
    { data: summary },
    { data: todayPlan },
    { data: wasteFingerprint },
    { data: menus },
    { data: dailyLogs },
    { data: forecasts },
  ] = await Promise.all([
    ctx.supabase.rpc("get_dashboard_summary", {
      p_business_id: business.id,
      p_days: days,
      p_target_date: tradingDate,
    }),
    ctx.supabase.rpc("get_today_plan", {
      p_business_id: business.id,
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

  const summaryObj =
    summary && typeof summary === "object" && !Array.isArray(summary)
      ? (summary as Record<string, unknown>)
      : null;
  const wasteObj =
    wasteFingerprint &&
    typeof wasteFingerprint === "object" &&
    !Array.isArray(wasteFingerprint)
      ? (wasteFingerprint as Record<string, unknown>)
      : null;

  const beranda = mapLiveDashboardToBerandaData({
    todayDate: tradingDate,
    ownerName: ctx.ownerName,
    business,
    menus: menus ?? [],
    dailyLogs: dailyLogs ?? [],
    forecasts: forecasts ?? [],
    summary7d: summaryObj,
    wasteFingerprint: wasteObj,
  });

  return NextResponse.json(
    {
      needsOnboarding: false,
      business,
      tradingDate,
      summary: summaryObj,
      todayPlan: todayPlan ?? null,
      wasteFingerprint: wasteObj,
      beranda,
    },
    { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
  );
}
