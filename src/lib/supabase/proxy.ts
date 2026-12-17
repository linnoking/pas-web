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

/** Cookie penanda mode demo (LOM-10/LOM-15), diset saat membuka /demo. */
export const DEMO_COOKIE_NAME = "pas-demo";
const DEMO_COOKIE_VALUE = "1";
const DEMO_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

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
  const isDemoVisit = pathname === "/demo" || pathname.startsWith("/demo/");
  const hasDemoCookie =
    request.cookies.get(DEMO_COOKIE_NAME)?.value === DEMO_COOKIE_VALUE;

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

    if (!hasDemoCookie) {
      const welcomeUrl = request.nextUrl.clone();
      welcomeUrl.pathname = "/";
      welcomeUrl.search = "";
      const redirectResponse = NextResponse.redirect(welcomeUrl);
      return {
        response: copyCookiesAndCacheHeaders(supabaseResponse, redirectResponse),
        claims: null,
      };
    }
    // Mode demo: halaman app boleh dibuka, API dan data asli tetap wajib login.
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

  if (isDemoVisit && !claims) {
    supabaseResponse.cookies.set(DEMO_COOKIE_NAME, DEMO_COOKIE_VALUE, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      maxAge: DEMO_COOKIE_MAX_AGE,
    });
  }

  return {
    response: supabaseResponse,
    claims,
  };
}
