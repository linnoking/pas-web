export interface SecurityHeader {
  key: string;
  value: string;
}

export interface SecurityHeadersOptions {
  isDev?: boolean;
}

function resolveSupabaseOrigins(supabaseUrl?: string): string[] {
  const trimmed = supabaseUrl?.trim();
  if (!trimmed) {
    return ["https://*.supabase.co", "wss://*.supabase.co"];
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return ["https://*.supabase.co", "wss://*.supabase.co"];
    }
    const httpOrigin = parsed.origin;
    const wsOrigin = httpOrigin.replace(/^http/i, "ws");
    return [httpOrigin, wsOrigin];
  } catch {
    return ["https://*.supabase.co", "wss://*.supabase.co"];
  }
}

export function buildContentSecurityPolicy(
  supabaseUrl?: string,
  options?: SecurityHeadersOptions,
): string {
  const isDev = options?.isDev ?? process.env.NODE_ENV === "development";
  const supabaseOrigins = resolveSupabaseOrigins(supabaseUrl);

  const scriptSrc = isDev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'"
    : "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'";

  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' blob: data: ${supabaseOrigins.join(" ")} https://api.open-meteo.com`,
    "worker-src 'self' blob:",
  ];

  if (!isDev) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

export function buildSecurityHeaders(
  supabaseUrl?: string,
  options?: SecurityHeadersOptions,
): SecurityHeader[] {
  return [
    {
      key: "Content-Security-Policy",
      value: buildContentSecurityPolicy(supabaseUrl, options),
    },
    {
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    },
    {
      key: "X-Content-Type-Options",
      value: "nosniff",
    },
    {
      key: "Referrer-Policy",
      value: "strict-origin-when-cross-origin",
    },
    {
      key: "X-Frame-Options",
      value: "DENY",
    },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(self), interest-cohort=()",
    },
    {
      key: "X-DNS-Prefetch-Control",
      value: "off",
    },
  ];
}
