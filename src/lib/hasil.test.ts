import { describe, expect, it } from "vitest";
import {
  buildDemoHasilSnapshot,
  computePeriodComparison,
  computeWastedCostEstimate,
  summarizeDailySales,
} from "./hasil";

describe("LOM-22 Hasil calculation helpers", () => {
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
