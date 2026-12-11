import { NextResponse, type NextRequest } from "next/server";
import {
  buildRateLimitHeaders,
  extractClientKey,
  weatherRateLimiter,
} from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { fetchWeatherForecast } from "@/lib/weather/service";

function parseCoord(raw: string | null, min: number, max: number): number | null {
  if (raw == null || raw.trim() === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan untuk memuat prakiraan cuaca." },
      { status: 401 },
    );
  }

  const rateLimit = weatherRateLimiter.check(
    extractClientKey(userId, request.headers),
  );
  const rateLimitHeaders = buildRateLimitHeaders(rateLimit);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: "Terlalu banyak permintaan prakiraan cuaca. Coba lagi sebentar lagi.",
        retryAfterSeconds: rateLimit.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          "Cache-Control": "private, no-store",
          ...rateLimitHeaders,
        },
      },
    );
  }

  const { searchParams } = request.nextUrl;
  let lat = parseCoord(searchParams.get("latitude"), -90, 90);
  let lon = parseCoord(searchParams.get("longitude"), -180, 180);
  const rawDays = Number(searchParams.get("days") ?? "7");
  const days = Number.isFinite(rawDays)
    ? Math.min(14, Math.max(1, Math.trunc(rawDays)))
    : 7;
  let businessId: string | undefined;

  if (lat == null || lon == null) {
    const { data: businesses } = await supabase
      .from("businesses")
      .select("id, latitude, longitude")
      .order("created_at", { ascending: true })
      .limit(1);
    const biz = businesses?.[0];
    if (biz && typeof biz.latitude === "number" && typeof biz.longitude === "number") {
      lat = biz.latitude;
      lon = biz.longitude;
      businessId = biz.id;
    }
  }

  if (lat == null || lon == null) {
    return NextResponse.json(
      {
        status: "unavailable",
        data: null,
        reason: "Lokasi usaha belum diatur.",
      },
      { status: 200, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const result = await fetchWeatherForecast(
    { latitude: lat, longitude: lon },
    days,
    { businessId },
  );

  return NextResponse.json(result, {
    status: 200,
    headers: {
      "Cache-Control": "private, no-store",
      ...rateLimitHeaders,
    },
  });
}
