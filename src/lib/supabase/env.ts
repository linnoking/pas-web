export interface SupabasePublicEnv {
  url: string;
  publishableKey: string;
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const json =
      typeof Buffer !== "undefined"
        ? Buffer.from(padded, "base64").toString("utf8")
        : atob(padded);
    const parsed: unknown = JSON.parse(json);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function assertPublicKey(key: string): void {
  if (key.startsWith("sb_secret_")) {
    throw new Error(
      "Supabase secret key (sb_secret_*) tidak boleh digunakan di environment NEXT_PUBLIC_*.",
    );
  }

  const payload = decodeJwtPayload(key);
  if (payload?.role === "service_role") {
    throw new Error(
      "Supabase service_role key tidak boleh digunakan di environment NEXT_PUBLIC_*.",
    );
  }
}

export function getSupabaseEnv(): SupabasePublicEnv {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!rawUrl) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL. Set it in .env.local or deployment environment.",
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new Error(
      "Invalid NEXT_PUBLIC_SUPABASE_URL. Gunakan origin Supabase yang valid (https://<ref>.supabase.co).",
    );
  }

  if (
    (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") ||
    parsedUrl.pathname !== "/"
  ) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL harus berupa origin Supabase tanpa path tambahan (tanpa /rest/v1).",
    );
  }

  const rawKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!rawKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (atau fallback NEXT_PUBLIC_SUPABASE_ANON_KEY).",
    );
  }

  assertPublicKey(rawKey);

  return {
    url: parsedUrl.origin,
    publishableKey: rawKey,
  };
}
