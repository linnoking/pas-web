import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchTodayWeatherWithRecovery } from "@/lib/weather/service";

function parseCoord(raw: string | null, min: number, max: number): number | null {
  if (raw == null || raw.trim() === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan untuk memuat cuaca usaha." },
      { status: 401 },
    );
  }

  const { searchParams } = request.nextUrl;
  let lat = parseCoord(searchParams.get("latitude"), -90, 90);
  let lon = parseCoord(searchParams.get("longitude"), -180, 180);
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
        recovered: false,
        chipLabel: "Cuaca belum diperhitungkan",
        weather: null,
        reason: "Lokasi usaha belum diatur.",
      },
      { status: 200, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const result = await fetchTodayWeatherWithRecovery(
    { latitude: lat, longitude: lon },
    { businessId },
  );

  return NextResponse.json(result, {
    status: 200,
    headers: { "Cache-Control": "private, no-store" },
  });
}
