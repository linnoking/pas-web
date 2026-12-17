import { describe, expect, it } from "vitest";
import {
  buildDemoHasilSnapshot,
  buildLiveHasilSnapshot,
  computePeriodComparison,
  computeWastedCostEstimate,
  summarizeDailySales,
} from "./hasil";

const liveMenu = {
  id: "menu-a",
  name: "Menu A",
  estimated_cost: 5000,
};

function liveLog(
  date: string,
  overrides: Partial<Parameters<typeof buildLiveHasilSnapshot>[2][number]> = {},
) {
  return {
    log_date: date,
    menu_id: liveMenu.id,
    opening_stock_qty: 0,
    portion_made: 4,
    portion_sold: 2,
    portion_wasted: 1,
    produced_qty: 4,
    sold_qty: 2,
    leftover_qty: 2,
    kept_qty: 0,
    removed_qty: 2,
    removal_reason: "waste",
    stockout: false,
    ...overrides,
  };
}

describe("LOM-22 Hasil calculation helpers", () => {
  it("builds live totals from logs and keeps unrecorded days distinct from zero sales", () => {
    const snapshot = buildLiveHasilSnapshot(
      7,
      "2026-12-07",
      [
        liveLog("2026-12-06", {
          kept_qty: 1,
          removed_qty: 1,
          removal_reason: "donated",
          portion_wasted: 0,
        }),
        liveLog("2026-12-07", {
          kept_qty: 0,
          removed_qty: 2,
          removal_reason: "personal",
          portion_wasted: 0,
          stockout: true,
        }),
      ],
      [liveMenu],
    );

    expect(snapshot.recordedDays).toBe(2);
    expect(snapshot.currentComplete).toBe(false);
    expect(snapshot.dailySales[4].sold).toBeNull();
    expect(snapshot.dailySales[5].sold).toBe(2);
    expect(snapshot.dailySales[6].soldOutEarly).toBe(true);
    expect(snapshot.utilization).toEqual({
      shared: 1,
      self: 2,
      stored: 1,
      wasted: 0,
    });
    expect(snapshot.menuCosts[0]).toEqual({
      id: liveMenu.id,
      name: liveMenu.name,
      unitCost: 5000,
      wastedPortions: 0,
    });
  });

  it("unlocks live streak and complete-week achievements only from consecutive records", () => {
    const completeWeek = Array.from({ length: 8 }, (_, index) =>
      liveLog(
        new Date(
          Date.UTC(2026, 10, 30 + index),
        )
          .toISOString()
          .slice(0, 10),
        { kept_qty: 1, removed_qty: 1 },
      ),
    );
    const snapshot = buildLiveHasilSnapshot(
      7,
      "2026-12-07",
      completeWeek,
      [liveMenu],
    );

    expect(snapshot.streakDays).toBe(8);
    expect(snapshot.achievements.map((item) => item.unlocked)).toEqual([
      true,
      true,
      true,
    ]);

    const brokenWeek = buildLiveHasilSnapshot(
      7,
      "2026-12-07",
      completeWeek.filter((log) => log.log_date !== "2026-12-04"),
      [liveMenu],
    );
    expect(brokenWeek.streakDays).toBe(3);
    expect(brokenWeek.achievements[2].unlocked).toBe(false);
  });

  it("mengubah biaya per satuan memperbarui estimasi biaya terbuang tanpa mengubah porsi terbuang", () => {
    const snapshot = buildDemoHasilSnapshot(7);
    const initialCost = computeWastedCostEstimate(snapshot.menuCosts);
    const updated = snapshot.menuCosts.map((item) =>
      item.id === "ayam-geprek" ? { ...item, unitCost: 12000 } : item,
    );
    const nextCost = computeWastedCostEstimate(updated);

    expect(initialCost).toBe(5 * 9500 + 4 * 8500 + 6 * 1500);
    expect(nextCost).toBe(5 * 12000 + 4 * 8500 + 6 * 1500);
    expect(updated.reduce((s, item) => s + item.wastedPortions, 0)).toBe(
      snapshot.menuCosts.reduce((s, item) => s + item.wastedPortions, 0),
    );
  });

  it("perbandingan periode hanya aktif jika kedua periode lengkap", () => {
    const complete = computePeriodComparison(buildDemoHasilSnapshot(7));
    expect(complete.canCompare).toBe(true);
    expect(complete.deltaPortions).toBe(7);
    expect(complete.deltaPercent).toBe(32);

    const incomplete = computePeriodComparison(buildDemoHasilSnapshot(14));
    expect(incomplete.canCompare).toBe(false);
    expect(incomplete.deltaPercent).toBeNull();
  });

  it("perbandingan tetap tersedia dengan delta negatif saat terbuang naik", () => {
    const base = buildDemoHasilSnapshot(7);
    const comparison = computePeriodComparison({
      ...base,
      utilization: { ...base.utilization, wasted: 30 },
    });

    expect(comparison.canCompare).toBe(true);
    expect(comparison.deltaPortions).toBe(-8);
    expect(comparison.deltaPercent).toBe(-36);
  });

  it("persentase perbandingan null saat periode sebelumnya nol terbuang", () => {
    const base = buildDemoHasilSnapshot(7);
    const comparison = computePeriodComparison({
      ...base,
      previousWasted: 0,
      utilization: { ...base.utilization, wasted: 5 },
    });

    expect(comparison.canCompare).toBe(true);
    expect(comparison.deltaPortions).toBe(-5);
    expect(comparison.deltaPercent).toBeNull();
  });

  it("hari kosong tidak dianggap penjualan nol saat menghitung rata-rata harian", () => {
    const snapshot14 = buildDemoHasilSnapshot(14);
    const summary = summarizeDailySales(snapshot14.dailySales);

    expect(summary.recordedDays).toBe(13);
    expect(summary.missingDays).toBe(1);
    expect(summary.earlySellOutCount).toBe(3);
    expect(summary.averagePerRecordedDay).toBe(
      Math.round(summary.totalSold / 13),
    );
  });
});
