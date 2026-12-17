import { NextResponse, type NextRequest } from "next/server";
import {
  PRIVATE_NO_STORE_HEADERS,
  getAuthenticatedContext,
  getPrimaryBusiness,
} from "@/lib/data/context";
import {
  isUuid,
  mapSupabaseRpcError,
  validateMenuInput,
} from "@/lib/data/validation";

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
  const includeInactive = searchParams.get("includeInactive") === "true";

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
      { error: "Gagal memuat usaha." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (!business) {
    return NextResponse.json(
      { businessId: null, menus: [] },
      { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  let query = ctx.supabase
    .from("menus")
    .select("*")
    .eq("business_id", business.id)
    .order("created_at", { ascending: true });

  if (!includeInactive) {
    query = query.eq("is_active", true);
  }

  const { data: menus, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Gagal memuat daftar menu." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { businessId: business.id, menus: menus ?? [] },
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

  const rawBusinessId =
    typeof body === "object" && body !== null && "businessId" in body
      ? (body as { businessId?: unknown }).businessId
      : undefined;
  if (rawBusinessId !== undefined && !isUuid(rawBusinessId)) {
    return NextResponse.json(
      { error: "businessId tidak valid." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const parsed = validateMenuInput(body, { partial: false });
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, fieldErrors: parsed.fieldErrors },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { business, error: bizErr } = await getPrimaryBusiness(
    ctx.supabase,
    rawBusinessId as string | undefined,
  );
  if (bizErr) {
    return NextResponse.json(
      { error: "Gagal memeriksa profil usaha." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (!business) {
    return NextResponse.json(
      { error: "Buat profil usaha terlebih dahulu sebelum menambahkan menu." },
      { status: 404, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { data, error } = await ctx.supabase
    .from("menus")
    .insert({
      business_id: business.id,
      name: parsed.data.name!,
      category: parsed.data.category ?? null,
      selling_price: parsed.data.selling_price!,
      price: parsed.data.price!,
      estimated_cost: parsed.data.estimated_cost ?? null,
      carry_days: parsed.data.carry_days ?? 1,
      shelf_life: parsed.data.shelf_life ?? 24,
      capacity_max: parsed.data.capacity_max ?? 100,
      capacity: parsed.data.capacity ?? 100,
      batch_min: parsed.data.batch_min ?? 5,
      demand_prior: parsed.data.demand_prior ?? null,
      is_active: parsed.data.is_active ?? true,
      photo_url: parsed.data.photo_url ?? null,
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
    { menu: data },
    { status: 201, headers: PRIVATE_NO_STORE_HEADERS },
  );
}
