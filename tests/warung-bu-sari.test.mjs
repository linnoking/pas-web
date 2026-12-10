import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEMO_ANCHOR_DATE,
  DEMO_BUSINESS,
  DEMO_MENUS,
  buildDemoRecommendations,
  generateWarungBuSariHistory,
  getWarungBuSariDemo,
  toMlForecastRequestPayload,
} from "../src/lib/demo/warung-bu-sari.ts";

describe("Warung Bu Sari 180-day deterministic demo dataset", () => {
  it("defines Warung Bu Sari with 5 menus and no real PII", () => {
    assert.equal(DEMO_BUSINESS.name, "Warung Bu Sari");
    assert.equal(DEMO_MENUS.length, 5);
    assert.equal(DEMO_BUSINESS.isSyntheticDemo, true);

    const serialized = JSON.stringify({ DEMO_BUSINESS, DEMO_MENUS });
    assert.equal(
      /@gmail\.com|@yahoo\.com|\+62\d{8,}|08\d{8,}/i.test(serialized),
      false,
    );
  });

  it("generates 180 days of logs across 5 menus (900 rows) with weather, leftovers, and stockouts", () => {
    const history = generateWarungBuSariHistory(DEMO_ANCHOR_DATE, 180);

    assert.equal(history.days, 180);
    assert.equal(history.weather.length, 180);
    assert.equal(history.logs.length, 180 * 5);

    const weatherCategories = new Set(
      history.weather.map((w) => w.weatherCategory),
    );
    assert.equal(weatherCategories.has("cerah"), true);
    assert.equal(weatherCategories.has("ringan"), true);
    assert.equal(weatherCategories.has("deras"), true);

    const leftoverRows = history.logs.filter((row) => row.leftoverQty > 0);
    const stockoutRows = history.logs.filter((row) => row.stockout);
    assert.ok(leftoverRows.length > 0, "must include leftover events");
    assert.ok(stockoutRows.length > 0, "must include stockout events");

    for (const row of history.logs) {
      assert.equal(
        row.soldQty + row.leftoverQty,
        row.openingStockQty + row.producedQty,
        `quantity balance must hold on ${row.logDate} (${row.menuId})`,
      );
      assert.equal(
        row.keptQty + row.removedQty,
        row.leftoverQty,
        `disposition balance must hold on ${row.logDate} (${row.menuId})`,
      );
    }
  });

  it("is deterministic for the same anchor date", () => {
    const first = generateWarungBuSariHistory("2026-12-10", 180);
    const second = generateWarungBuSariHistory("2026-12-10", 180);
    assert.deepEqual(first, second);
  });

  it("produces offline fallback recommendations with weather scenarios and respects batchMin/capacity", () => {
    const demo = getWarungBuSariDemo("2026-12-10");
    assert.equal(demo.recommendations.length, 5);
    assert.equal(demo.fallbackActive, true);
    assert.equal(demo.source, "demo-fallback-cache");

    for (const rec of demo.recommendations) {
      const menu = DEMO_MENUS.find((m) => m.id === rec.menuId);
      assert.ok(menu);
      assert.ok(rec.recommendedProduction >= 0);
      assert.ok(rec.recommendedProduction <= menu.capacityMax);
      assert.equal(rec.recommendedProduction % menu.batchMin, 0);
      assert.ok(rec.scenarios.cerah >= rec.scenarios.ringan);
      assert.ok(rec.scenarios.ringan >= rec.scenarios.deras);
      assert.ok(rec.keyFactors.length >= 2);
      assert.ok(rec.explanationText.length > 10);
    }
  });

  it("handles unavailable weather honestly without fabricating weather impact", () => {
    const recs = buildDemoRecommendations("2026-12-10", "unavailable");
    assert.equal(recs.weather.source, "unavailable");
    assert.match(recs.weather.weatherCondition, /belum diperhitungkan/i);
    assert.equal(recs.recommendations.length, 5);
  });

  it("builds a valid ML /forecast/recommend payload with 180 unique dates per menu", () => {
    const payload = toMlForecastRequestPayload("2026-12-10");
    assert.equal(payload.menus.length, 5);
    assert.equal(payload.target_date, "2026-12-10");

    for (const menu of payload.menus) {
      assert.equal(menu.recent_history.length, 180);
      assert.ok(menu.shelf_life >= 0.5 && menu.shelf_life <= 7.0);
      const uniqueDates = new Set(menu.recent_history.map((h) => h.log_date));
      assert.equal(uniqueDates.size, 180);
      for (const h of menu.recent_history) {
        assert.ok(h.sold_qty + h.leftover_qty <= h.opening_stock_qty + h.produced_qty);
      }
    }
  });
});
