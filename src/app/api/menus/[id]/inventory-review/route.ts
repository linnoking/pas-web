import { NextResponse, type NextRequest } from "next/server";
import {
  PRIVATE_NO_STORE_HEADERS,
  getAuthenticatedContext,
} from "@/lib/data/context";
import {
  isUuid,
  mapSupabaseRpcError,
  validateReviewInventoryInput,
} from "@/lib/data/validation";
import type { Json } from "@/types/database";

export async function POST(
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

  const parsed = validateReviewInventoryInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { data, error } = await ctx.supabase.rpc("review_menu_inventory", {
    p_menu_id: id,
    p_date: parsed.data.date,
    p_expected: parsed.data.expected,
    p_stock_updated_at: parsed.data.stockUpdatedAt as string,
    p_lots: parsed.data.lots as unknown as Json,
    p_reason: parsed.data.reason,
  });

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
