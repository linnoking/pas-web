import { NextResponse, type NextRequest } from "next/server";
import {
  PRIVATE_NO_STORE_HEADERS,
  getAuthenticatedContext,
  getBusinessTradingDate,
  getPrimaryBusiness,
} from "@/lib/data/context";
import {
  isUuid,
  mapSupabaseRpcError,
  validateBusinessInput,
} from "@/lib/data/validation";

export async function GET(request: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const businessIdParam = request.nextUrl.searchParams.get("businessId");
  if (businessIdParam && !isUuid(businessIdParam)) {
    return NextResponse.json(
      { error: "Parameter businessId tidak valid." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { business, error } = await getPrimaryBusiness(
    ctx.supabase,
    businessIdParam ?? undefined,
  );
  if (error) {
    return NextResponse.json(
      { error: "Gagal memuat profil usaha." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  if (!business) {
    return NextResponse.json(
      {
        business: null,
        tradingDate: null,
        activeMenuCount: 0,
        account: {
          ownerName: ctx.ownerName,
          email: ctx.email,
        },
      },
      { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const [tradingDate, { count: activeMenuCount }] = await Promise.all([
    getBusinessTradingDate(ctx.supabase, business.id),
    ctx.supabase
      .from("menus")
      .select("id", { count: "exact", head: true })
      .eq("business_id", business.id)
      .eq("is_active", true),
  ]);

  return NextResponse.json(
    {
      business,
      tradingDate,
      activeMenuCount: activeMenuCount ?? 0,
      account: {
        ownerName: ctx.ownerName,
        email: ctx.email,
      },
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

  const parsed = validateBusinessInput(body, { partial: false });
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, fieldErrors: parsed.fieldErrors },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { data, error } = await ctx.supabase
    .from("businesses")
    .insert({
      owner_id: ctx.userId,
      name: parsed.data.name!,
      category: parsed.data.category ?? null,
      address: parsed.data.address ?? null,
      latitude: parsed.data.latitude ?? null,
      longitude: parsed.data.longitude ?? null,
      open_time: parsed.data.open_time ?? null,
      close_time: parsed.data.close_time ?? null,
      timezone: parsed.data.timezone ?? "Asia/Jakarta",
      usage_purpose: parsed.data.usage_purpose ?? null,
    })
    .select("*")
    .single();

  if (error) {
    const mapped = mapSupabaseRpcError(error);
    return NextResponse.json(
      { error: mapped.message },
      { status: mapped.status, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { business: data },
    { status: 201, headers: PRIVATE_NO_STORE_HEADERS },
  );
}

export async function PATCH(request: NextRequest) {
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

  const rawBusinessId =
    typeof body === "object" && body !== null && "id" in body
      ? (body as { id?: unknown }).id
      : undefined;
  if (rawBusinessId !== undefined && !isUuid(rawBusinessId)) {
    return NextResponse.json(
      { error: "ID usaha tidak valid." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const parsed = validateBusinessInput(body, { partial: true });
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, fieldErrors: parsed.fieldErrors },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { business, error: findErr } = await getPrimaryBusiness(
    ctx.supabase,
    rawBusinessId as string | undefined,
  );
  if (findErr) {
    return NextResponse.json(
      { error: "Gagal memeriksa profil usaha." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (!business) {
    return NextResponse.json(
      { error: "Profil usaha tidak ditemukan." },
      { status: 404, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { data, error } = await ctx.supabase
    .from("businesses")
    .update(parsed.data)
    .eq("id", business.id)
    .select("*")
    .single();

  if (error) {
    const mapped = mapSupabaseRpcError(error);
    return NextResponse.json(
      { error: mapped.message },
      { status: mapped.status, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { business: data },
    { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
  );
}
