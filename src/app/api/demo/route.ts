import { NextResponse, type NextRequest } from "next/server";
import {
  DEMO_ANCHOR_DATE,
  generateWarungBuSariHistory,
  getWarungBuSariDemo,
  type DemoWeatherOption,
} from "@/lib/demo/warung-bu-sari";

const VALID_WEATHER: ReadonlySet<string> = new Set([
  "cerah",
  "ringan",
  "deras",
  "unavailable",
]);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const dateParam = searchParams.get("date") ?? DEMO_ANCHOR_DATE;
  const weatherParam = searchParams.get("weather");
  const includeHistory = searchParams.get("includeHistory") === "true";

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    return NextResponse.json(
      { error: "Parameter date harus berformat YYYY-MM-DD." },
      { status: 400 },
    );
  }

  if (weatherParam !== null && !VALID_WEATHER.has(weatherParam)) {
    return NextResponse.json(
      {
        error:
          "Parameter weather tidak valid. Gunakan: cerah, ringan, deras, atau unavailable.",
      },
      { status: 400 },
    );
  }

  const weatherOverride = (weatherParam ?? undefined) as
    | DemoWeatherOption
    | undefined;
  const demo = getWarungBuSariDemo(dateParam, weatherOverride);
  const responseBody = includeHistory
    ? { ...demo, history: generateWarungBuSariHistory(dateParam, 180) }
    : demo;

  return NextResponse.json(responseBody, {
    status: 200,
    headers: {
      "Cache-Control": "public, max-age=300",
    },
  });
}
