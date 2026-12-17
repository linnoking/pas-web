import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { buildLocalFallbackForecast } from "@/lib/ml/fallback";
import { buildRecommendPayload } from "@/lib/ml/payload";
import { requestRecommendations } from "@/lib/ml/recommend-client";
import {
  forecastRequestSchema,
  forecastResponseSchema,
  type ForecastRequest,
} from "@/lib/ml/schemas";
import type { Tables } from "@/types/database";

const BIZ_ID = "11111111-1111-4111-8111-111111111111";
const MENU_A = "11111111-1111-4111-8111-111111111101";
const MENU_B = "11111111-1111-4111-8111-111111111102";

function makeBusiness(
  overrides: Partial<Tables<"businesses">> = {},
): Tables<"businesses"> {
  return {
    id: BIZ_ID,
    owner_id: "22222222-2222-4222-8222-222222222222",
    name: "Warung Test",
    category: "Makanan",
    address: "Surabaya",
    latitude: -7.2575,
    longitude: 112.7521,
    timezone: "Asia/Jakarta",
    open_time: "08:00:00",
    close_time: "20:00:00",
    usage_purpose: "Efisiensi",
    created_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-11-01T00:00:00Z",
    ...overrides,
  };
}

function makeMenu(overrides: Partial<Tables<"menus">> = {}): Tables<"menus"> {
  return {
    id: MENU_A,
    business_id: BIZ_ID,
    name: "Ayam Geprek",
    category: "Makanan",
    price: 20000,
    selling_price: 20000,
    estimated_cost: 9000,
    is_active: true,
    shelf_life: 1,
    carry_days: 2,
    batch_min: 5,
    capacity: 150,
    capacity_max: 150,
    photo_url: null,
    opening_stock: 0,
    demand_prior: 50,
    stock_updated_at: null,
    inventory: null,
    created_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-11-01T00:00:00Z",
    ...overrides,
  };
}

function makeDailyLogs(
  menuId: string,
  count: number,
  endBeforeDate = "2026-12-11",
): Tables<"daily_logs">[] {
  const end = new Date(`${endBeforeDate}T00:00:00Z`);
  const rows: Tables<"daily_logs">[] = [];
  for (let i = count; i >= 1; i -= 1) {
    const d = new Date(end.getTime() - i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const sold = 40 + (i % 7) * 2;
    rows.push({
      id: `log-${menuId}-${iso}`,
      business_id: BIZ_ID,
      menu_id: menuId,
      log_date: iso,
      opening_stock_qty: 0,
      produced_qty: sold + 5,
      portion_made: sold + 5,
      sold_qty: sold,
      portion_sold: sold,
      leftover_qty: 5,
      portion_wasted: 5,
      waste_reason: null,
      stockout: false,
      recommended_qty: sold + 5,
      plan_snapshot: { recommendedProduction: sold + 5, locked: true },
      kept_qty: 0,
      removed_qty: 5,
      removal_reason: "waste",
      inventory_before: null,
      inventory_after: null,
      production_sell_through: iso,
      created_at: `${iso}T13:00:00Z`,
      updated_at: `${iso}T13:00:00Z`,
    });
  }
  return rows;
}

function makeValidMlResponse(request: ForecastRequest) {
  return {
    business_id: request.business_id,
    target_date: request.target_date,
    generated_at: "2026-12-11T01:00:00Z",
    model_version: "pas31-extra-trees-v1-pas36",
    weather: {
      business_id: request.business_id,
      log_date: request.target_date,
      forecast_datetime: `${request.target_date}T00:00:00Z`,
      temperature: 29.0,
      temperature_min: 25.0,
      temperature_max: 32.0,
      rainfall_mm: 5.0,
      rain_likelihood: 60,
      weather_condition: "Hujan Ringan",
      weather_category: "ringan",
      source: "open-meteo",
      fetched_at: "2026-12-11T01:00:00Z",
    },
    hero_menu_id: request.menus[0]?.menu_id ?? null,
    menu_recommendations: request.menus.map((m) => ({
      menu_id: m.menu_id,
      name: m.name,
      category: m.category ?? null,
      selling_price: m.selling_price,
      estimated_cost: m.estimated_cost,
      batch_min: m.batch_min,
      capacity_max: m.capacity_max,
      shelf_life: m.shelf_life,
      current_inventory_qty: m.current_inventory_qty ?? 0,
      predicted_sales: 48,
      demand_mean: 48.2,
      recommended_production: 45,
      order_up_to_qty: 50,
      min_production: 40,
      max_production: 55,
      uncertainty_lower: 42,
      uncertainty_upper: 54,
      uncertainty_std: 4.1,
      waste_risk_percentage: 8.5,
      stockout_risk_percentage: 12.0,
      expected_leftover: 3,
      estimated_waste_cost: 27000,
      estimated_money_saved: 18000,
      critical_ratio: 0.55,
      model_name:
        m.recent_history.length >= 28 ? "extra_trees" : "prior_blended",
      model_version: "pas31-extra-trees-v1-pas36",
      explanation_text: "Saran 45 porsi tambahan setelah stok layak jual.",
      key_factors: [
        {
          factor: "weather",
          label: "Hujan ringan",
          impact: "-8%",
          direction: "negative",
          impact_pct: -8,
          evidence: "Prakiraan hujan ringan.",
        },
      ],
      scenarios: { cerah: 55, ringan: 45, deras: 35 },
    })),
    metadata: {},
  };
}

describe("buildRecommendPayload", () => {
  it("assembles valid schema payload using active menus, confirmed valid lots, and history strictly before targetDate", () => {
    const business = makeBusiness();
    const activeMenu = makeMenu({
      id: MENU_A,
      opening_stock: 15,
      inventory: {
        version: 1,
        asOfDate: "2026-12-11",
        reviewedOn: "2026-12-11",
        lots: [
          { id: "lot-valid", qty: 7, producedOn: "2026-12-10", sellThrough: "2026-12-11" },
          { id: "lot-expired", qty: 8, producedOn: "2026-12-08", sellThrough: "2026-12-09" },
        ],
        adjustments: [],
      },
    });
    const archivedMenu = makeMenu({ id: MENU_B, name: "Arsip", is_active: false });
    const logs = [
      ...makeDailyLogs(MENU_A, 30, "2026-12-11"),
      // Target-date row must not be included as prior history
      ...makeDailyLogs(MENU_A, 1, "2026-12-12"),
    ];
    const snapshotBefore = JSON.stringify(logs[0].plan_snapshot);

    const payload = buildRecommendPayload({
      business,
      menus: [activeMenu, archivedMenu],
      dailyLogs: logs,
      targetDate: "2026-12-11",
    });

    const parsed = forecastRequestSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
    expect(payload.menus).toHaveLength(1);
    expect(payload.menus[0].current_inventory_qty).toBe(7);
    expect(payload.menus[0].recent_history).toHaveLength(30);
    expect(payload.menus[0].recent_history.every((h) => h.log_date < "2026-12-11")).toBe(true);
    // Saved plan snapshot in caller's logs is never mutated
    expect(JSON.stringify(logs[0].plan_snapshot)).toBe(snapshotBefore);
  });

  it("supports empty history (prior), short history (1-27), and Extra Trees (>=28 observations)", () => {
    const business = makeBusiness();
    const menuEmpty = makeMenu({ id: MENU_A, name: "Prior Only", demand_prior: 40 });
    const menuShort = makeMenu({ id: MENU_B, name: "Short History", demand_prior: 40 });
    const menuLong = makeMenu({
      id: "11111111-1111-4111-8111-111111111103",
      name: "Extra Trees Menu",
      demand_prior: 40,
    });

    const payload = buildRecommendPayload({
      business,
      menus: [menuEmpty, menuShort, menuLong],
      dailyLogs: [
        ...makeDailyLogs(MENU_B, 10, "2026-12-11"),
        ...makeDailyLogs(menuLong.id, 30, "2026-12-11"),
      ],
      targetDate: "2026-12-11",
    });

    expect(payload.menus[0].recent_history).toHaveLength(0);
    expect(payload.menus[1].recent_history).toHaveLength(10);
    expect(payload.menus[2].recent_history).toHaveLength(30);

    const fallback = buildLocalFallbackForecast(payload, "ML timeout");
    expect(fallback.menu_recommendations[0].model_name).toBe("local_prior_estimate");
    expect(fallback.menu_recommendations[1].model_name).toBe("local_blended_estimate");
    expect(fallback.menu_recommendations[2].model_name).toBe("local_history_estimate");
    expect(forecastResponseSchema.safeParse(fallback).success).toBe(true);
  });
});

describe("requestRecommendations", () => {
  it("returns validated ML response on success", async () => {
    const payload = buildRecommendPayload({
      business: makeBusiness(),
      menus: [makeMenu()],
      dailyLogs: makeDailyLogs(MENU_A, 30, "2026-12-11"),
      targetDate: "2026-12-11",
    });
    const mlBody = makeValidMlResponse(payload);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mlBody), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await requestRecommendations(payload, {
      baseUrl: "https://pas-ml-api.onrender.com",
      fetchImpl: fetchMock,
    });

    expect(result.source).toBe("ml-api");
    expect(result.isTemporaryFallback).toBe(false);
    expect(result.canRetry).toBe(false);
    expect(result.data.menu_recommendations[0].recommended_production).toBe(45);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries once on 5xx and succeeds if retry recovers", async () => {
    const payload = buildRecommendPayload({
      business: makeBusiness(),
      menus: [makeMenu()],
      dailyLogs: [],
      targetDate: "2026-12-11",
    });
    const mlBody = makeValidMlResponse(payload);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("Service waking", { status: 503 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(mlBody), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    const result = await requestRecommendations(payload, {
      baseUrl: "https://pas-ml-api.onrender.com",
      fetchImpl: fetchMock,
      retryDelayMs: 0,
    });

    expect(result.source).toBe("ml-api");
    expect(result.isTemporaryFallback).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("falls back to marked temporary local estimate on timeout", async () => {
    const payload = buildRecommendPayload({
      business: makeBusiness(),
      menus: [makeMenu({ demand_prior: 50, opening_stock: 10 })],
      dailyLogs: [],
      targetDate: "2026-12-11",
    });
    const timeoutErr = Object.assign(new Error("The operation timed out"), {
      name: "TimeoutError",
    });
    const fetchMock = vi.fn().mockRejectedValue(timeoutErr);

    const result = await requestRecommendations(payload, {
      baseUrl: "https://pas-ml-api.onrender.com",
      fetchImpl: fetchMock,
      maxRetries: 1,
      retryDelayMs: 0,
    });

    expect(result.source).toBe("local-estimate");
    expect(result.isTemporaryFallback).toBe(true);
    expect(result.canRetry).toBe(true);
    expect(result.fallbackNotice).toMatch(/sementara|coba lagi/i);
    expect(result.data.menu_recommendations[0].recommended_production).toBe(40);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejects corrupt ML response with friendly fallback notice and does not crash", async () => {
    const payload = buildRecommendPayload({
      business: makeBusiness(),
      menus: [makeMenu()],
      dailyLogs: makeDailyLogs(MENU_A, 12, "2026-12-11"),
      targetDate: "2026-12-11",
    });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ broken: true, menu_recommendations: "nope" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await requestRecommendations(payload, {
      baseUrl: "https://pas-ml-api.onrender.com",
      fetchImpl: fetchMock,
      retryDelayMs: 0,
    });

    expect(result.source).toBe("local-estimate");
    expect(result.isTemporaryFallback).toBe(true);
    expect(result.canRetry).toBe(true);
    expect(result.fallbackNotice).toMatch(/tidak valid|sementara/i);
    expect(forecastResponseSchema.safeParse(result.data).success).toBe(true);
  });

  it("does not retry on 400 validation error from ML server", async () => {
    const payload = buildRecommendPayload({
      business: makeBusiness(),
      menus: [makeMenu()],
      dailyLogs: [],
      targetDate: "2026-12-11",
    });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Bad payload" }), { status: 400 }),
    );

    const result = await requestRecommendations(payload, {
      baseUrl: "https://pas-ml-api.onrender.com",
      fetchImpl: fetchMock,
      maxRetries: 1,
      retryDelayMs: 0,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.source).toBe("local-estimate");
    expect(result.isTemporaryFallback).toBe(true);
  });
});
