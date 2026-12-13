import { NextResponse, type NextRequest } from "next/server";
import {
  PRIVATE_NO_STORE_HEADERS,
  getAuthenticatedContext,
  getBusinessTradingDate,
  getPrimaryBusiness,
} from "@/lib/data/context";
import {
  isIsoDate,
  isUuid,
  mapSupabaseRpcError,
  validateDeleteDailyLogsInput,
  validateSaveDailyLogsInput,
} from "@/lib/data/validation";
import type { Json } from "@/types/database";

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
  const dateParam = searchParams.get("date");
  const rawDays = Number(searchParams.get("days") ?? "14");
  const days = Number.isFinite(rawDays)
    ? Math.min(180, Math.max(1, Math.trunc(rawDays)))
    : 14;

  if (businessIdParam && !isUuid(businessIdParam)) {
    return NextResponse.json(
      { error: "Parameter businessId tidak valid." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (dateParam && !isIsoDate(dateParam)) {
    return NextResponse.json(
      { error: "Parameter date harus berformat YYYY-MM-DD." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { business, error: bizErr } = await getPrimaryBusiness(
    ctx.supabase,
    businessIdParam ?? undefined,
  );
  if (bizErr) {
    return NextResponse.json(
      { error: "Gagal memuat usaha." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (!business) {
    return NextResponse.json(
      { businessId: null, tradingDate: null, menus: [], logs: [] },
      { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const tradingDate = await getBusinessTradingDate(ctx.supabase, business.id);
  const startDate = shiftIsoDate(tradingDate, -(days - 1));

  let logsQuery = ctx.supabase
    .from("daily_logs")
    .select("*")
    .eq("business_id", business.id)
    .order("log_date", { ascending: false });

  logsQuery = dateParam
    ? logsQuery.eq("log_date", dateParam)
    : logsQuery.gte("log_date", startDate).lte("log_date", tradingDate);

  const [{ data: menus, error: menusErr }, { data: logs, error: logsErr }] =
    await Promise.all([
      ctx.supabase
        .from("menus")
        .select("*")
        .eq("business_id", business.id)
        .eq("is_active", true)
        .order("created_at", { ascending: true }),
      logsQuery,
    ]);

  if (menusErr || logsErr) {
    return NextResponse.json(
      { error: "Gagal memuat menu atau catatan harian." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      businessId: business.id,
      tradingDate,
      menus: menus ?? [],
      logs: logs ?? [],
    },
    { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
  );
}

export async function POST(request: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Body request harus berupa JSON yang valid." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const parsed = validateSaveDailyLogsInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { business, error: bizErr } = await getPrimaryBusiness(
    ctx.supabase,
    parsed.data.businessId,
  );
  if (bizErr) {
    return NextResponse.json(
      { error: "Gagal memeriksa usaha." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (!business) {
    return NextResponse.json(
      { error: "Profil usaha tidak ditemukan." },
      { status: 404, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { data, error } = await ctx.supabase.rpc("save_daily_logs_inventory", {
    p_business_id: business.id,
    p_log_date: parsed.data.logDate,
    p_rows: parsed.data.rows as unknown as Json,
  });

  if (error) {
    const mapped = mapSupabaseRpcError(error);
    return NextResponse.json(
      { error: mapped.message },
      { status: mapped.status, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { businessId: business.id, logDate: parsed.data.logDate, result: data },
    { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
  );
}

export async function DELETE(request: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Body request harus berupa JSON yang valid." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const parsed = validateDeleteDailyLogsInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { business, error: bizErr } = await getPrimaryBusiness(
    ctx.supabase,
    parsed.data.businessId,
  );
  if (bizErr) {
    return NextResponse.json(
      { error: "Gagal memeriksa usaha." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (!business) {
    return NextResponse.json(
      { error: "Profil usaha tidak ditemukan." },
      { status: 404, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { data, error } = await ctx.supabase.rpc("delete_daily_logs_atomic", {
    p_business_id: business.id,
    p_log_date: parsed.data.logDate,
    p_rows: parsed.data.rows as unknown as Json,
  });

  if (error) {
    const mapped = mapSupabaseRpcError(error);
    return NextResponse.json(
      { error: mapped.message },
      { status: mapped.status, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { businessId: business.id, logDate: parsed.data.logDate, result: data },
    { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
  );
}
