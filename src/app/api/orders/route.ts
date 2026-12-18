import { NextResponse, type NextRequest } from "next/server";
import {
  PRIVATE_NO_STORE_HEADERS,
  getAuthenticatedContext,
  getPrimaryBusiness,
} from "@/lib/data/context";
import type { Json } from "@/types/database";

const VALID_KINDS = new Set(["order", "nota"]);
const VALID_TYPES = new Set(["dine-in", "takeaway", "preorder"]);
const VALID_STATUSES = new Set(["baru", "disiapkan", "selesai"]);

export async function GET(request: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const rawKind = request.nextUrl.searchParams.get("kind") ?? "order";
  const kind = VALID_KINDS.has(rawKind) ? rawKind : "order";

  const { business, error: bizErr } = await getPrimaryBusiness(ctx.supabase);
  if (bizErr) {
    return NextResponse.json(
      { error: "Gagal memuat usaha." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (!business) {
    return NextResponse.json(
      { businessId: null, menus: [], orders: [] },
      { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const [{ data: menus, error: menusErr }, { data: orders, error: ordersErr }] =
    await Promise.all([
      ctx.supabase
        .from("menus")
        .select("id, name, selling_price, price")
        .eq("business_id", business.id)
        .eq("is_active", true)
        .order("created_at", { ascending: true }),
      ctx.supabase
        .from("orders")
        .select("*")
        .eq("business_id", business.id)
        .eq("kind", kind)
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

  if (menusErr || ordersErr) {
    return NextResponse.json(
      { error: "Gagal memuat data pesanan atau menu." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      businessId: business.id,
      menus: menus ?? [],
      orders: orders ?? [],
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

  const { business, error: bizErr } = await getPrimaryBusiness(ctx.supabase);
  if (bizErr || !business) {
    return NextResponse.json(
      { error: "Profil usaha tidak ditemukan." },
      { status: 404, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Body request harus berupa JSON." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const kind =
    typeof body.kind === "string" && VALID_KINDS.has(body.kind)
      ? body.kind
      : "order";
  const customer =
    typeof body.customer === "string" ? body.customer.trim().slice(0, 80) : "";
  const orderType =
    typeof body.order_type === "string" && VALID_TYPES.has(body.order_type)
      ? body.order_type
      : "dine-in";
  const status =
    typeof body.status === "string" && VALID_STATUSES.has(body.status)
      ? body.status
      : "baru";
  const note =
    typeof body.note === "string" ? body.note.trim().slice(0, 200) : "";

  const rawItems = Array.isArray(body.items) ? body.items : [];
  const items = rawItems
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === "object" && item !== null,
    )
    .map((item) => ({
      menuId: String(item.menuId ?? ""),
      name: String(item.name ?? "Menu").slice(0, 80),
      qty: Math.max(1, Math.min(9999, Math.trunc(Number(item.qty) || 0))),
      price: Math.max(0, Math.trunc(Number(item.price) || 0)),
    }))
    .filter((item) => item.menuId.length > 0 && item.qty > 0);

  if (customer.length < 1) {
    return NextResponse.json(
      { error: "Nama pelanggan wajib diisi." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (items.length === 0) {
    return NextResponse.json(
      { error: "Minimal satu menu pesanan wajib diisi." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const prefix = kind === "nota" ? "NTA" : "ORD";
  const suffix = String(Date.now()).slice(-4);
  const code = `${prefix}-${suffix}`;

  const { data, error } = await ctx.supabase
    .from("orders")
    .insert({
      business_id: business.id,
      kind,
      code,
      customer,
      order_type: orderType,
      status,
      note,
      items: items as unknown as NonNullable<Json>,
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Gagal menyimpan pesanan ke server." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { order: data },
    { status: 201, headers: PRIVATE_NO_STORE_HEADERS },
  );
}
