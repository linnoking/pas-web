import { NextResponse, type NextRequest } from "next/server";
import {
  PRIVATE_NO_STORE_HEADERS,
  getAuthenticatedContext,
} from "@/lib/data/context";
import {
  isUuid,
  mapSupabaseRpcError,
  validateMenuInput,
} from "@/lib/data/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "ID menu tidak valid." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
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

  const parsed = validateMenuInput(body, { partial: true });
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, fieldErrors: parsed.fieldErrors },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { data: existing, error: findErr } = await ctx.supabase
    .from("menus")
    .select("id, batch_min, capacity_max")
    .eq("id", id)
    .maybeSingle();

  if (findErr) {
    return NextResponse.json(
      { error: "Gagal memeriksa menu." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (!existing) {
    return NextResponse.json(
      { error: "Menu tidak ditemukan." },
      { status: 404, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const nextBatch = parsed.data.batch_min ?? existing.batch_min ?? 1;
  const nextCap = parsed.data.capacity_max ?? existing.capacity_max ?? 100;
  if (nextBatch > nextCap) {
    return NextResponse.json(
      {
        error: "Minimal sekali buat tidak boleh melebihi kapasitas harian.",
        fieldErrors: {
          batch_min: "Minimal sekali buat tidak boleh melebihi kapasitas harian.",
        },
      },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { data, error } = await ctx.supabase
    .from("menus")
    .update(parsed.data)
    .eq("id", id)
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
    { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
  );
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "ID menu tidak valid." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const hardDelete = request.nextUrl.searchParams.get("hard") === "true";

  if (hardDelete) {
    const { data, error } = await ctx.supabase
      .from("menus")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      const mapped = mapSupabaseRpcError(error);
      return NextResponse.json(
        { error: mapped.message },
        { status: mapped.status, headers: PRIVATE_NO_STORE_HEADERS },
      );
    }
    if (!data) {
      return NextResponse.json(
        { error: "Menu tidak ditemukan." },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { deletedId: data.id, archived: false },
      { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  // Default: soft-archive agar riwayat daily_logs & forecasts tetap utuh.
  const { data, error } = await ctx.supabase
    .from("menus")
    .update({ is_active: false })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    const mapped = mapSupabaseRpcError(error);
    return NextResponse.json(
      { error: mapped.message },
      { status: mapped.status, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (!data) {
    return NextResponse.json(
      { error: "Menu tidak ditemukan." },
      { status: 404, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { menu: data, archived: true },
    { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
  );
}
