import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  isWeatherUnavailable,
  mapWmoCodeToWeather,
  recoverDirectOpenMeteoWeather,
} from "@/lib/weather/open-meteo";
import {
  fetchTodayWeatherWithRecovery,
  fetchWeatherForecast,
  requestRecommendationsWithWeatherRecovery,
} from "@/lib/weather/service";
import type { ForecastRequest } from "@/lib/ml/schemas";

const COORDS = { latitude: -7.2575, longitude: 112.7521 };
const BIZ_ID = "11111111-1111-4111-8111-111111111111";
const MENU_ID = "11111111-1111-4111-8111-111111111101";

function makeRequest(targetDate = "2026-12-11"): ForecastRequest {
  return {
    business_id: BIZ_ID,
    target_date: targetDate,
    latitude: COORDS.latitude,
    longitude: COORDS.longitude,
    weather: null,
    menus: [
      {
        menu_id: MENU_ID,
        name: "Es Susu",
        category: "Minuman",
        selling_price: 12000,
        estimated_cost: 5000,
        shelf_life: 1,
        batch_min: 5,
        capacity_max: 100,
        demand_prior: 20,
        current_inventory_qty: 0,
        stockout_cost: 0,
        waste_cost_per_unit: null,
        recent_history: [],
      },
    ],
  };
}

function makeMlRecommendPayload(
  source: string,
  category: "cerah" | "berawan" | "ringan" | "sedang" | "deras",
  recommendedQty: number,
) {
  return {
    business_id: BIZ_ID,
    target_date: "2026-12-11",
    generated_at: "2026-12-11T01:00:00Z",
    model_version: "pas31-extra-trees-v1-pas36",
    weather: {
      business_id: BIZ_ID,
      log_date: "2026-12-11",
      forecast_datetime: "2026-12-11T00:00:00Z",
      temperature: source === "fallback-offline-engine" ? null : 31,
      temperature_min: null,
      temperature_max: null,
      rainfall_mm: null,
      rain_likelihood: null,
      weather_condition:
        source === "fallback-offline-engine" ? "Cuaca belum tersedia" : "Cerah",
      weather_category: category,
      source,
      fetched_at: "2026-12-11T01:00:00Z",
    },
    hero_menu_id: MENU_ID,
    menu_recommendations: [
      {
        menu_id: MENU_ID,
        name: "Es Susu",
        category: "Minuman",
        selling_price: 12000,
        estimated_cost: 5000,
        batch_min: 5,
        capacity_max: 100,
        shelf_life: 1,
        current_inventory_qty: 0,
        predicted_sales: recommendedQty,
        demand_mean: recommendedQty,
        recommended_production: recommendedQty,
        order_up_to_qty: recommendedQty,
        min_production: recommendedQty - 5,
        max_production: recommendedQty + 5,
        uncertainty_lower: recommendedQty - 3,
        uncertainty_upper: recommendedQty + 3,
        uncertainty_std: 2,
        waste_risk_percentage: 5,
        stockout_risk_percentage: 5,
        expected_leftover: 1,
        estimated_waste_cost: 5000,
        estimated_money_saved: 5000,
        critical_ratio: 0.58,
        model_name: "prior_blended",
        model_version: "pas31-extra-trees-v1-pas36",
        explanation_text: "Rekomendasi berdasarkan cuaca dan perkiraan awal.",
        key_factors: [],
        scenarios: { cerah: 25, ringan: 20, deras: 15 },
      },
    ],
    metadata: {},
  };
}

describe("Open-Meteo WMO mapping & recovery validation", () => {
  it("maps valid WMO codes and rejects unknown codes", () => {
    expect(mapWmoCodeToWeather(0)).toEqual({
      category: "cerah",
      condition: "Cerah",
    });
    expect(mapWmoCodeToWeather(61)).toEqual({
      category: "ringan",
      condition: "Hujan ringan",
    });
    expect(mapWmoCodeToWeather(95)).toEqual({
      category: "deras",
      condition: "Hujan deras",
    });
    expect(mapWmoCodeToWeather(999)).toBeNull();
    expect(isWeatherUnavailable("fallback-offline-engine")).toBe(true);
    expect(isWeatherUnavailable("open-meteo")).toBe(false);
  });

  it("rejects Open-Meteo response when target date is missing or WMO code is unknown", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          daily: { time: ["2026-12-12"], weather_code: [999] },
        }),
        { status: 200 },
      ),
    );

    const recovered = await recoverDirectOpenMeteoWeather(
      COORDS.latitude,
      COORDS.longitude,
      "2026-12-11",
      { fetchImpl: fetchMock, todayIso: "2026-12-11" },
    );

    expect(recovered).toBeNull();
  });
});

describe("Weather service: success, recovery, and honest unavailable fallback", () => {
  it("returns backend Open-Meteo weather directly on success", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          log_date: "2026-12-11",
          temperature: 30.2,
          rainfall_mm: 2.5,
          rain_likelihood: 65,
          weather_condition: "Hujan Ringan Sore",
          weather_category: "ringan",
          source: "open-meteo",
          fetched_at: "2026-12-11T01:00:00Z",
        }),
        { status: 200 },
      ),
    );

    const result = await fetchTodayWeatherWithRecovery(COORDS, {
      targetDate: "2026-12-11",
      todayIso: "2026-12-11",
      baseUrl: "https://pas-ml-api.onrender.com",
      fetchImpl: fetchMock,
    });

    expect(result.status).toBe("ok");
    expect(result.recovered).toBe(false);
    expect(result.weather?.source).toBe("open-meteo");
    expect(result.chipLabel).toBe("Hujan Ringan Sore");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("recovers via direct Open-Meteo when backend returns fallback-offline-engine and asks server to recalculate recommendation", async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/forecast/recommend")) {
        // First call returns unavailable weather (qty 20), second call with recovered weather returns 25
        const callCount = fetchMock.mock.calls.filter((c) =>
          String(c[0]).includes("/forecast/recommend"),
        ).length;
        if (callCount === 1) {
          return new Response(
            JSON.stringify(
              makeMlRecommendPayload("fallback-offline-engine", "berawan", 20),
            ),
            { status: 200 },
          );
        }
        return new Response(
          JSON.stringify(
            makeMlRecommendPayload("open-meteo-device", "cerah", 25),
          ),
          { status: 200 },
        );
      }

      if (url.includes("api.open-meteo.com")) {
        return new Response(
          JSON.stringify({
            daily: { time: ["2026-12-11"], weather_code: [1] },
          }),
          { status: 200 },
        );
      }

      throw new Error(`Unexpected URL: ${url}`);
    });

    const result = await requestRecommendationsWithWeatherRecovery(
      makeRequest("2026-12-11"),
      {
        baseUrl: "https://pas-ml-api.onrender.com",
        fetchImpl: fetchMock,
        todayIso: "2026-12-11",
        retryDelayMs: 0,
      },
    );

    expect(result.weatherRecovered).toBe(true);
    expect(result.weatherUnavailable).toBe(false);
    expect(result.data.weather.source).toBe("open-meteo-device");
    expect(result.data.menu_recommendations[0].recommended_production).toBe(25);
  });

  it("reports 'Cuaca belum diperhitungkan' honestly when both backend and Open-Meteo recovery fail", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("Network offline"));

    const result = await fetchTodayWeatherWithRecovery(COORDS, {
      targetDate: "2026-12-11",
      todayIso: "2026-12-11",
      baseUrl: "https://pas-ml-api.onrender.com",
      fetchImpl: fetchMock,
    });

    expect(result.status).toBe("unavailable");
    expect(result.weather).toBeNull();
    expect(result.chipLabel).toBe("Cuaca belum diperhitungkan");
  });

  it("fetches multi-day weather forecast via backend /weather/forecast", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          latitude: COORDS.latitude,
          longitude: COORDS.longitude,
          timezone: "Asia/Jakarta",
          source: "open-meteo",
          cached: false,
          daily_forecasts: [
            {
              log_date: "2026-12-11",
              weather_condition: "Cerah",
              weather_category: "cerah",
              source: "open-meteo",
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const forecast = await fetchWeatherForecast(COORDS, 3, {
      baseUrl: "https://pas-ml-api.onrender.com",
      fetchImpl: fetchMock,
    });

    expect(forecast.status).toBe("ok");
    expect(forecast.data?.daily_forecasts).toHaveLength(1);
  });
});
