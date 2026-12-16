import test from "node:test";
import assert from "node:assert/strict";
import {
  STOCK_MENUS,
  initialStockForms,
  previewStockForm,
  stockStatus,
  summarizeStockForms,
  validateStockForm,
} from "./stock.ts";

const ayam = STOCK_MENUS.find((menu) => menu.menuId === "ayam-geprek");
const esTeh = STOCK_MENUS.find((menu) => menu.menuId === "es-teh");

test("isian awal stok mengikuti rencana 188 porsi", () => {
  const forms = initialStockForms();
  const total = summarizeStockForms(forms);
  assert.equal(total.start, 11);
  assert.equal(total.made, 188);
  assert.equal(forms["ayam-geprek"].start, "7");
  assert.equal(forms["es-teh"].made, "60");
});

test("pratinjau menghitung terjual dari awal, produksi, sisa, dan terbuang", () => {
  const preview = previewStockForm({
    start: "7",
    made: "86",
    left: "5",
    waste: "1",
  });
  assert.equal(preview.sold, 87);
  assert.equal(preview.hasLeft, true);
});

test("stok kosong dianggap belum dicek saat sisa belum diisi", () => {
  const preview = previewStockForm({ start: "7", made: "86", left: "", waste: "0" });
  assert.equal(preview.hasLeft, false);
  assert.equal(preview.left, 0);
});

test("validasi menolak sisa dan terbuang melebihi persediaan", () => {
  assert.ok(ayam);
  const result = validateStockForm(ayam, {
    start: "7",
    made: "10",
    left: "12",
    waste: "6",
  });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.errors.left ?? "", /tidak boleh lebih dari 17/);
});

test("validasi menghitung status layak jual dan perlu dihabiskan", () => {
  assert.ok(ayam);
  assert.ok(esTeh);
  const ayamResult = validateStockForm(ayam, {
    start: "7",
    made: "86",
    left: "5",
    waste: "1",
  });
  const esResult = validateStockForm(esTeh, {
    start: "0",
    made: "60",
    left: "3",
    waste: "0",
  });
  assert.equal(ayamResult.ok, true);
  assert.equal(esResult.ok, true);
  if (!ayamResult.ok || !esResult.ok) return;
  assert.equal(ayamResult.value.status, "Layak jual");
  assert.equal(esResult.value.status, "Perlu dihabiskan");
  assert.equal(esResult.value.sellBy, "Batas jual hari ini");
});

test("stok nol berstatus habis dan isian kosong ditolak", () => {
  assert.ok(ayam);
  assert.equal(stockStatus(ayam, 0), "Habis");
  const result = validateStockForm(ayam, {
    start: "",
    made: "",
    left: "",
    waste: "",
  });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.start);
  assert.ok(result.errors.made);
  assert.ok(result.errors.left);
});
