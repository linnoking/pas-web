import test from "node:test";
import assert from "node:assert/strict";
import {
  BASE_PLAN_TOTAL,
  DEFAULT_FORECAST,
  computeForecast,
  forecastErrors,
  forecastInputError,
} from "./forecast.ts";

test("isian awal menghasilkan total yang sama dengan rencana 188", () => {
  const result = computeForecast(DEFAULT_FORECAST);
  assert.equal(result.total, BASE_PLAN_TOTAL);
  assert.equal(result.delta, 0);
  assert.equal(result.rows.length, 3);
  assert.equal(result.rows[0].suggested, 86);
  assert.equal(result.rows[2].suggested, 60);
});

test("mode hemat menurunkan saran, mode aman menaikkan saran", () => {
  const hemat = computeForecast({ ...DEFAULT_FORECAST, mode: "hemat" });
  const aman = computeForecast({ ...DEFAULT_FORECAST, mode: "aman" });
  assert.ok(hemat.total < BASE_PLAN_TOTAL);
  assert.ok(aman.total > BASE_PLAN_TOTAL);
});

test("cuaca hujan mengurangi saran dibanding cerah", () => {
  const cerah = computeForecast({ ...DEFAULT_FORECAST, weather: "cerah" });
  const hujan = computeForecast({ ...DEFAULT_FORECAST, weather: "hujan" });
  assert.ok(hujan.total < cerah.total);
});

test("pre-order menambah dan sisa layak jual mengurangi saran", () => {
  const base = computeForecast({
    ...DEFAULT_FORECAST,
    preorders: "0",
    leftover: "0",
  });
  const withPreorder = computeForecast({
    ...DEFAULT_FORECAST,
    preorders: "20",
    leftover: "0",
  });
  const withLeftover = computeForecast({
    ...DEFAULT_FORECAST,
    preorders: "0",
    leftover: "20",
  });
  assert.ok(withPreorder.total > base.total);
  assert.ok(withLeftover.total < base.total);
});

test("validasi menolak isian bukan angka dan di atas 500", () => {
  const errors = forecastErrors({
    ...DEFAULT_FORECAST,
    sold: "banyak",
    preorders: "501",
  });
  assert.match(errors.sold ?? "", /angka/);
  assert.match(errors.preorders ?? "", /maksimal 500/);
  assert.equal(forecastInputError({ ...DEFAULT_FORECAST, leftover: "2,5" }), "Sisa layak jual harus berupa angka.");
});

test("isian kosong dianggap nol dan tidak dianggap salah", () => {
  assert.deepEqual(
    forecastErrors({ ...DEFAULT_FORECAST, sold: "", preorders: "", leftover: "" }),
    {},
  );
  const result = computeForecast({
    ...DEFAULT_FORECAST,
    sold: "",
    preorders: "",
    leftover: "",
  });
  assert.equal(result.sold, 0);
  assert.equal(result.preorders, 0);
});
