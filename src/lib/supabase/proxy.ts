import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

export interface SessionUpdateResult {
  response: NextResponse;
  claims: Record<string, unknown> | null;
}

export async function updateSession(
  request: NextRequest,
): Promise<SessionUpdateResult> {
  const { url, publishableKey } = getSupabaseEnv();
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([key, value]) => {
          supabaseResponse.headers.set(key, value);
        });
      },
    },
  });

  // Wajib memanggil getClaims() segera setelah createServerClient untuk
  // validasi tanda tangan JWT dan refresh token sesi SSR secara aman.
  const { data } = await supabase.auth.getClaims();

  return {
    response: supabaseResponse,
    claims: (data?.claims as Record<string, unknown> | undefined) ?? null,
  };
}
