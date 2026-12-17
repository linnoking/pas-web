import type {
  ForecastRequest,
  ForecastResponse,
  KeyFactor,
  MenuForecastInput,
  MenuForecastResult,
  WeatherCategory,
  WeatherRecord,
} from "@/lib/ml/schemas";

const HEURISTIC_WEATHER_MULT: Record<WeatherCategory, number> = {
  cerah: 1.05,
  berawan: 1.0,
  ringan: 0.92,
  sedang: 0.92,
  deras: 0.8,
};

function clampToBatch(raw: number, batchMin: number, capacityMax: number): number {
  const nonNegative = Math.max(0, raw);
  const rounded = Math.round(nonNegative / batchMin) * batchMin;
  const maxBatch = Math.floor(capacityMax / batchMin) * batchMin;
  return Math.min(maxBatch, Math.max(0, rounded));
}

function dayOfWeekUtc(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function weatherMultiplier(weather: WeatherRecord): number {
  if (
    weather.source === "unavailable" ||
    weather.source === "fallback-offline-engine" ||
    weather.source === "location-required"
  ) {
    return 1.0;
  }
  return HEURISTIC_WEATHER_MULT[weather.weather_category] ?? 1.0;
}

function estimateMenuLocally(
  menu: MenuForecastInput,
  targetDate: string,
  weather: WeatherRecord,
): MenuForecastResult {
  const history = menu.recent_history;
  const n = history.length;
  const prior = menu.demand_prior ?? Math.max(menu.batch_min, 20);
  const targetDow = dayOfWeekUtc(targetDate);

  let baseDemand: number;
  let modelName: string;
  let regimeEvidence: string;

  if (n === 0) {
    baseDemand = prior;
    modelName = "local_prior_estimate";
    regimeEvidence = `Belum ada histori terjual; memakai perkiraan awal pemilik (${Math.round(prior)} porsi).`;
  } else {
    const recent14 = history.slice(-14);
    const recentMean =
      recent14.reduce((sum, row) => sum + row.sold_qty, 0) / recent14.length;

    if (n < 28) {
      const weight = n / 28;
      baseDemand = recentMean * weight + prior * (1 - weight);
      modelName = "local_blended_estimate";
      regimeEvidence = `Memadukan ${n} catatan histori (rerata ${Math.round(recentMean)}) dengan perkiraan awal (${Math.round(prior)}).`;
    } else {
      const sameDow = history
        .filter((row) => dayOfWeekUtc(row.log_date) === targetDow)
        .slice(-4);
      const sameDowMean =
        sameDow.length > 0
          ? sameDow.reduce((sum, row) => sum + row.sold_qty, 0) / sameDow.length
          : recentMean;
      baseDemand = recentMean * 0.55 + sameDowMean * 0.45;
      modelName = "local_history_estimate";
      regimeEvidence = `Estimasi sementara dari ${n} observasi (rerata 14 hari ${Math.round(recentMean)}, hari sama ${Math.round(sameDowMean)}).`;
    }
  }

  const mult = weatherMultiplier(weather);
  const demandMean = Math.max(0, baseDemand * mult);
  const predictedSales = Math.max(0, Math.round(demandMean));
  const inventoryQty = Math.max(0, menu.current_inventory_qty ?? 0);
  const netNeeded = Math.max(0, demandMean - inventoryQty);

  const recommendedProduction = clampToBatch(
    netNeeded,
    menu.batch_min,
    menu.capacity_max,
  );
  const minProduction = clampToBatch(
    netNeeded * 0.9,
    menu.batch_min,
    menu.capacity_max,
  );
  const maxProduction = clampToBatch(
    netNeeded * 1.1,
    menu.batch_min,
    menu.capacity_max,
  );
  const std = Math.max(2, Math.round(demandMean * 0.12 * 10) / 10);

  const scenarioQty = (cat: "cerah" | "ringan" | "deras") =>
    clampToBatch(
      Math.max(0, baseDemand * HEURISTIC_WEATHER_MULT[cat] - inventoryQty),
      menu.batch_min,
      menu.capacity_max,
    );

  const keyFactors: KeyFactor[] = [
    {
      factor: "local_temporary_estimate",
      label: "Perkiraan lokal sementara",
      impact: "Offline fallback",
      direction: "neutral",
      impact_pct: null,
      evidence: regimeEvidence,
    },
  ];

  if (inventoryQty > 0) {
    keyFactors.push({
      factor: "confirmed_inventory",
      label: "Stok layak jual tersedia",
      impact: `-${inventoryQty} porsi`,
      direction: "negative",
      impact_pct: null,
      evidence: `Mengurangi kebutuhan produksi sebesar ${inventoryQty} porsi stok terkonfirmasi.`,
    });
  }

  const unitMargin = Math.max(0, menu.selling_price - menu.estimated_cost);
  const denom = unitMargin + Math.max(1, menu.estimated_cost);
  const criticalRatio = Math.min(1, Math.max(0, unitMargin / denom));

  return {
    menu_id: menu.menu_id,
    name: menu.name,
    category: menu.category ?? null,
    selling_price: menu.selling_price,
    estimated_cost: menu.estimated_cost,
    batch_min: menu.batch_min,
    capacity_max: menu.capacity_max,
    shelf_life: menu.shelf_life,
    current_inventory_qty: inventoryQty,
    predicted_sales: predictedSales,
    demand_mean: Number(demandMean.toFixed(2)),
    recommended_production: recommendedProduction,
    order_up_to_qty: recommendedProduction + inventoryQty,
    min_production: minProduction,
    max_production: maxProduction,
    uncertainty_lower: Math.max(0, Math.round(demandMean - 1.28 * std)),
    uncertainty_upper: Math.max(predictedSales, Math.round(demandMean + 1.28 * std)),
    uncertainty_std: std,
    waste_risk_percentage: 10,
    stockout_risk_percentage: 10,
    expected_leftover: Math.max(0, recommendedProduction + inventoryQty - predictedSales),
    estimated_waste_cost: 0,
    estimated_money_saved: 0,
    critical_ratio: Number(criticalRatio.toFixed(3)),
    model_name: modelName,
    model_version: "local-fallback-v1",
    explanation_text: `Perkiraan lokal sementara: buat tambahan ${recommendedProduction} porsi (perkiraan terjual ${predictedSales} porsi). ML server belum terjangkau; coba lagi untuk prediksi penuh.`,
    key_factors: keyFactors,
    scenarios: {
      cerah: scenarioQty("cerah"),
      ringan: scenarioQty("ringan"),
      deras: scenarioQty("deras"),
    },
  };
}

export function buildLocalFallbackForecast(
  request: ForecastRequest,
  reason: string,
): ForecastResponse {
  const weather: WeatherRecord = request.weather ?? {
    business_id: request.business_id,
    log_date: request.target_date,
    forecast_datetime: null,
    temperature: null,
    temperature_min: null,
    temperature_max: null,
    rainfall_mm: null,
    rain_likelihood: null,
    weather_condition: "Cuaca belum diperhitungkan",
    weather_category: "berawan",
    source: "unavailable",
    fetched_at: new Date().toISOString(),
  };

  const menuRecommendations = request.menus.map((menu) =>
    estimateMenuLocally(menu, request.target_date, weather),
  );

  return {
    business_id: request.business_id,
    target_date: request.target_date,
    generated_at: new Date().toISOString(),
    model_version: "local-fallback-v1",
    weather,
    hero_menu_id: menuRecommendations[0]?.menu_id ?? null,
    menu_recommendations: menuRecommendations,
    metadata: {
      is_temporary_fallback: true,
      fallback_reason: reason,
    },
  };
}
