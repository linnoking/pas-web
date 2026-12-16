import test from "node:test";
import assert from "node:assert/strict";
import { getReport, formatReportNumber } from "./report.ts";

test("laporan 7 hari semua menu memakai angka contoh yang konsisten", () => {
  const report = getReport(7, "Semua menu");
  assert.equal(report.bars.length, 7);
  assert.equal(report.soldTotal, 478);
  assert.equal(report.omzet, 5535000);
  assert.equal(report.leftover, 41);
  assert.equal(report.todayOmzet, 914780);
  assert.equal(report.rate, 92);
  assert.equal(
    report.rate,
    Math.round(
      (report.soldTotal / (report.soldTotal + report.leftover)) * 100,
    ),
  );
  assert.equal(report.preorders, 5);
  assert.match(report.insight, /hujan/i);
});

test("menu terlaris membagi total porsi terjual", () => {
  const report = getReport(7, "Semua menu");
  const portions = report.topMenus.reduce((sum, row) => sum + row.portions, 0);
  const shares = report.topMenus.reduce((sum, row) => sum + row.share, 0);
  assert.equal(portions, report.soldTotal);
  assert.equal(shares, 100);
});

test("filter menu menyesuaikan omzet dan hari ini", () => {
  const all = getReport(7, "Semua menu");
  const ayam = getReport(7, "Ayam Geprek");
  const nasi = getReport(7, "Nasi Goreng");
  const esTeh = getReport(7, "Es Teh");
  assert.ok(ayam.omzet < all.omzet);
  assert.ok(ayam.todayOmzet < all.todayOmzet);
  assert.equal(ayam.bars.length, 7);
  assert.equal(ayam.omzet + nasi.omzet + esTeh.omzet, all.omzet);
  assert.equal(
    ayam.soldTotal + nasi.soldTotal + esTeh.soldTotal,
    all.soldTotal,
  );
  assert.equal(
    all.topMenus.find((row) => row.name === "Ayam Geprek")?.portions,
    ayam.soldTotal,
  );
});

test("periode 14 dan 30 hari memakai deret yang lebih panjang", () => {
  const twoWeeks = getReport(14, "Semua menu");
  const month = getReport(30, "Semua menu");
  assert.equal(twoWeeks.bars.length, 14);
  assert.equal(month.bars.length, 30);
  assert.ok(month.omzet > twoWeeks.omzet);
  assert.equal(twoWeeks.bars[0].sold, null);
});

test("format angka laporan memakai pemisah ribuan Indonesia", () => {
  assert.equal(formatReportNumber(1985), "1.985");
  assert.equal(formatReportNumber(478), "478");
});
