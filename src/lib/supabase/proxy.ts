import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizePostLoginRedirect } from "@/lib/auth/otp";
import { isApiRoute, isLoginRoute, isPublicRoute } from "@/lib/auth/routes";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

export interface SessionUpdateResult {
  response: NextResponse;
  claims: Record<string, unknown> | null;
}

function copyCookiesAndCacheHeaders(
  from: NextResponse,
  to: NextResponse,
): NextResponse {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie);
  });
  for (const headerName of ["Cache-Control", "Pragma", "Expires"]) {
    const value = from.headers.get(headerName);
    if (value) {
      to.headers.set(headerName, value);
    }
  }
  return to;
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
  const claims = (data?.claims as Record<string, unknown> | undefined) ?? null;
  const { pathname } = request.nextUrl;

  if (!claims && !isPublicRoute(pathname)) {
    if (isApiRoute(pathname)) {
      const unauthorized = NextResponse.json(
        { error: "Autentikasi diperlukan." },
        { status: 401 },
      );
      return {
        response: copyCookiesAndCacheHeaders(supabaseResponse, unauthorized),
        claims: null,
      };
    }

    const welcomeUrl = request.nextUrl.clone();
    welcomeUrl.pathname = "/";
    welcomeUrl.search = "";
    const redirectResponse = NextResponse.redirect(welcomeUrl);
    return {
      response: copyCookiesAndCacheHeaders(supabaseResponse, redirectResponse),
      claims: null,
    };
  }

  if (claims && isLoginRoute(pathname)) {
    const nextPath = sanitizePostLoginRedirect(
      request.nextUrl.searchParams.get("next"),
      "/beranda",
    );
    const destUrl = new URL(nextPath, request.url);
    const redirectResponse = NextResponse.redirect(destUrl);
    return {
      response: copyCookiesAndCacheHeaders(supabaseResponse, redirectResponse),
      claims,
    };
  }

  return {
    response: supabaseResponse,
    claims,
  };
}
