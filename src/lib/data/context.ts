import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";

export const PRIVATE_NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
} as const;

export type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export interface AuthenticatedContext {
  supabase: ServerSupabaseClient;
  userId: string;
  email: string | null;
  ownerName: string;
}

export function getJakartaIsoDate(now: Date = new Date()): string {
  const wibMs = now.getTime() + 7 * 60 * 60 * 1000;
  return new Date(wibMs).toISOString().slice(0, 10);
}

function deriveOwnerName(claims: Record<string, unknown>): string {
  const meta = claims.user_metadata;
  if (meta && typeof meta === "object" && !Array.isArray(meta)) {
    const rec = meta as Record<string, unknown>;
    const full = rec.full_name ?? rec.name;
    if (typeof full === "string" && full.trim().length > 0) {
      return full.trim();
    }
  }
  const email = claims.email;
  if (typeof email === "string" && email.includes("@")) {
    return email.split("@")[0];
  }
  return "Pemilik Usaha";
}

export async function getAuthenticatedContext(): Promise<AuthenticatedContext | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = (data?.claims as Record<string, unknown> | undefined) ?? null;
  const userId = typeof claims?.sub === "string" ? claims.sub : null;

  if (!claims || !userId) {
    return null;
  }

  return {
    supabase,
    userId,
    email: typeof claims.email === "string" ? claims.email : null,
    ownerName: deriveOwnerName(claims),
  };
}

export async function getPrimaryBusiness(
  supabase: ServerSupabaseClient,
  businessId?: string,
): Promise<{ business: Tables<"businesses"> | null; error: string | null }> {
  const baseQuery = supabase
    .from("businesses")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1);

  const { data, error } = businessId
    ? await baseQuery.eq("id", businessId)
    : await baseQuery;

  if (error) {
    return { business: null, error: error.message };
  }

  return { business: data?.[0] ?? null, error: null };
}

export async function getBusinessTradingDate(
  supabase: ServerSupabaseClient,
  businessId: string,
): Promise<string> {
  const { data, error } = await supabase.rpc("pas_trading_date", {
    bid: businessId,
  });
  if (!error && typeof data === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data)) {
    return data;
  }
  return getJakartaIsoDate();
}
