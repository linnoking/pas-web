import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  admin2?: string;
  country_code?: string;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", q);
    url.searchParams.set("count", "6");
    url.searchParams.set("language", "id");
    url.searchParams.set("format", "json");
    url.searchParams.set("countryCode", "ID");

    const response = await fetch(url.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return NextResponse.json({ results: [] }, { status: 200 });
    }

    const payload = (await response.json()) as {
      results?: GeocodingResult[];
    };

    const results = (payload.results ?? []).map((item) => {
      const regionParts = [item.admin2, item.admin1].filter(Boolean);
      const label =
        regionParts.length > 0
          ? `${item.name}, ${regionParts.join(", ")}`
          : item.name;
      return {
        id: `geo-${item.id}`,
        label,
        adm4: "",
        lat: Number(item.latitude.toFixed(4)),
        lon: Number(item.longitude.toFixed(4)),
        isSample: false,
      };
    });

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] }, { status: 200 });
  }
}
