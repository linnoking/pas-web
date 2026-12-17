#!/usr/bin/env node

const DEFAULT_BASE_URL = "https://pas-ml-api.onrender.com";
const WARM_THRESHOLD_MS = 1000;
const WAKE_TIMEOUT_MS = 65000;
const WARM_TIMEOUT_MS = 15000;

function resolveBaseUrl() {
  const argIdx = process.argv.indexOf("--url");
  const fromArg = argIdx !== -1 ? process.argv[argIdx + 1] : undefined;
  const raw = (fromArg || process.env.ML_API_BASE_URL || DEFAULT_BASE_URL).trim();
  const parsed = new URL(raw);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Invalid ML_API_BASE_URL protocol: ${parsed.protocol}`);
  }
  return parsed.origin;
}

async function timedJsonFetch(url, options, timeoutMs) {
  const started = performance.now();
  const res = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const elapsedMs = Math.round(performance.now() - started);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, ok: res.ok, elapsedMs, json, text };
}

async function main() {
  const baseUrl = resolveBaseUrl();
  console.log(`PAS ML Service Warm-Up -> ${baseUrl}`);

  // 1. Wake up Render instance (tolerates free-tier cold start up to 65s)
  const wake = await timedJsonFetch(`${baseUrl}/health`, {}, WAKE_TIMEOUT_MS);
  if (!wake.ok || wake.json?.status !== "ok") {
    throw new Error(
      `Health wake check failed (HTTP ${wake.status}): ${wake.text.slice(0, 200)}`,
    );
  }
  console.log(
    `[PASS] GET /health (wake) -> HTTP ${wake.status} (${wake.elapsedMs} ms, version=${wake.json.version})`,
  );

  // 2. Verify warm /health response time < 1s
  const warmHealth = await timedJsonFetch(
    `${baseUrl}/health`,
    {},
    WARM_TIMEOUT_MS,
  );
  if (!warmHealth.ok || warmHealth.json?.status !== "ok") {
    throw new Error(`Warm health check failed (HTTP ${warmHealth.status})`);
  }
  const healthFast = warmHealth.elapsedMs < WARM_THRESHOLD_MS;
  console.log(
    `[${healthFast ? "PASS" : "WARN"}] GET /health (warm) -> HTTP ${warmHealth.status} (${warmHealth.elapsedMs} ms, target < ${WARM_THRESHOLD_MS} ms)`,
  );

  // 3. Warm weather cache (Surabaya coordinates)
  const weather = await timedJsonFetch(
    `${baseUrl}/weather/today?latitude=-7.2575&longitude=112.7521`,
    {},
    WARM_TIMEOUT_MS,
  );
  if (!weather.ok || !weather.json?.weather_category) {
    throw new Error(
      `Weather check failed (HTTP ${weather.status}): ${weather.text.slice(0, 200)}`,
    );
  }
  const weatherSource = weather.json.source || "unknown";
  const weatherTag =
    weatherSource === "fallback-offline-engine" ? "WARN" : "PASS";
  console.log(
    `[${weatherTag}] GET /weather/today -> HTTP ${weather.status} (${weather.elapsedMs} ms, source=${weatherSource}, category=${weather.json.weather_category})`,
  );

  // 4. Warm POST /forecast/recommend with synthetic prior payload
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const samplePayload = {
    business_id: "11111111-1111-4111-8111-111111111111",
    target_date: tomorrow,
    latitude: -7.2575,
    longitude: 112.7521,
    menus: [
      {
        menu_id: "22222222-2222-4222-8222-222222222222",
        name: "Menu Warmup",
        selling_price: 15000,
        estimated_cost: 8000,
        shelf_life: 1.0,
        batch_min: 5,
        capacity_max: 100,
        demand_prior: 40,
        current_inventory_qty: 0,
        recent_history: [],
      },
    ],
  };

  const recommend = await timedJsonFetch(
    `${baseUrl}/forecast/recommend`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(samplePayload),
    },
    WARM_TIMEOUT_MS,
  );
  if (
    !recommend.ok ||
    !Array.isArray(recommend.json?.menu_recommendations) ||
    recommend.json.menu_recommendations.length !== 1
  ) {
    throw new Error(
      `Recommend probe failed (HTTP ${recommend.status}): ${recommend.text.slice(0, 200)}`,
    );
  }
  const recFast = recommend.elapsedMs < WARM_THRESHOLD_MS;
  console.log(
    `[${recFast ? "PASS" : "WARN"}] POST /forecast/recommend (warm prior) -> HTTP ${recommend.status} (${recommend.elapsedMs} ms, model=${recommend.json.model_version})`,
  );

  if (!healthFast || !recFast) {
    console.warn(
      "Warm-up selesai, tetapi ada endpoint yang melewati target 1000 ms. Jalankan ulang sebelum demo.",
    );
  } else {
    console.log("ML service siap digunakan untuk demo (warm < 1 detik).");
  }
}

main().catch((err) => {
  console.error("[FAIL] Warm-up gagal:", err instanceof Error ? err.message : err);
  process.exit(1);
});
