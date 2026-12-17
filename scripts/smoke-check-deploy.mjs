#!/usr/bin/env node
/**
 * Post-deploy smoke test for PAS Web (Preview or Production on Vercel).
 * Zero external dependencies (Node.js 24 native fetch).
 *
 * Usage:
 *   node scripts/smoke-check-deploy.mjs https://your-app.vercel.app
 *   node scripts/smoke-check-deploy.mjs https://your-app.vercel.app --require-all-routes
 */

const targetArg = process.argv[2];
const requireAllRoutes = process.argv.includes("--require-all-routes");

if (!targetArg || !/^https?:\/\//i.test(targetArg)) {
  console.error(
    "Usage: node scripts/smoke-check-deploy.mjs <base-url> [--require-all-routes]",
  );
  process.exit(2);
}

const baseUrl = targetArg.replace(/\/+$/, "");

const REQUIRED_SECURITY_HEADERS = [
  "content-security-policy",
  "strict-transport-security",
  "x-content-type-options",
  "referrer-policy",
  "x-frame-options",
];

let failures = 0;
let warnings = 0;

function pass(label, detail) {
  console.log(`[PASS] ${label}: ${detail}`);
}

function warn(label, detail) {
  warnings += 1;
  console.warn(`[WARN] ${label}: ${detail}`);
}

function fail(label, detail) {
  failures += 1;
  console.error(`[FAIL] ${label}: ${detail}`);
}

async function checkHomeAndHeaders() {
  const start = Date.now();
  const res = await fetch(`${baseUrl}/`, { redirect: "manual" });
  const elapsed = Date.now() - start;

  if (res.status === 200) {
    pass("GET /", `HTTP 200 (${elapsed}ms)`);
  } else {
    fail("GET /", `Expected HTTP 200, got ${res.status} (${elapsed}ms)`);
  }

  for (const headerName of REQUIRED_SECURITY_HEADERS) {
    const val = res.headers.get(headerName);
    if (val) {
      pass(`Header ${headerName}`, val.slice(0, 80));
    } else if (requireAllRoutes) {
      fail(`Header ${headerName}`, "Missing (pastikan PR LOM-26 sudah di-merge)");
    } else {
      warn(`Header ${headerName}`, "Belum ada (akan aktif setelah PR LOM-26 di-merge)");
    }
  }
}

async function checkOptionalRoute(path, expectedStatus, note) {
  const res = await fetch(`${baseUrl}${path}`, { redirect: "manual" });
  if (res.status === expectedStatus) {
    pass(`GET ${path}`, `HTTP ${res.status}`);
    return res;
  }
  if (!requireAllRoutes && res.status === 404) {
    warn(`GET ${path}`, `HTTP 404 (${note})`);
    return null;
  }
  fail(`GET ${path}`, `Expected HTTP ${expectedStatus}, got ${res.status}`);
  return null;
}

async function checkRecommendAuthGuard() {
  const res = await fetch(`${baseUrl}/api/forecast/recommend`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ targetDate: "2026-12-12" }),
  });

  if (res.status === 401) {
    pass("POST /api/forecast/recommend (anon)", "HTTP 401 Unauthorized (guard aktif)");
  } else if (!requireAllRoutes && res.status === 404) {
    warn(
      "POST /api/forecast/recommend (anon)",
      "HTTP 404 (akan aktif setelah PR LOM-17 di-merge)",
    );
  } else {
    fail(
      "POST /api/forecast/recommend (anon)",
      `Expected HTTP 401, got ${res.status}`,
    );
  }
}

async function main() {
  console.log(`Running PAS Web deploy smoke test against: ${baseUrl}`);
  await checkHomeAndHeaders();
  await checkOptionalRoute("/login", 200, "akan aktif setelah PR LOM-9 di-merge");
  await checkOptionalRoute("/demo", 200, "akan aktif setelah PR LOM-15 di-merge");

  const demoRes = await checkOptionalRoute(
    "/api/demo",
    200,
    "akan aktif setelah PR LOM-15 di-merge",
  );
  if (demoRes) {
    try {
      const json = await demoRes.json();
      const menuCount = Array.isArray(json?.menus) ? json.menus.length : 0;
      if (menuCount >= 5) {
        pass("GET /api/demo payload", `${menuCount} menus loaded`);
      } else {
        fail("GET /api/demo payload", `Expected >= 5 menus, got ${menuCount}`);
      }
    } catch (err) {
      fail("GET /api/demo payload", `Invalid JSON: ${String(err)}`);
    }
  }

  await checkRecommendAuthGuard();

  console.log(
    `\nSummary: ${failures} failure(s), ${warnings} warning(s) against ${baseUrl}`,
  );
  if (failures > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`Smoke test crashed: ${String(err)}`);
  process.exit(1);
});
