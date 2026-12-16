import test from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_ORDERS,
  DEMO_NOTAS,
  formatOrderItems,
  nextOrderCode,
  nextOrderStatus,
  orderPortions,
  orderTotal,
  validateSaleForm,
  type SaleFormValues,
} from "./order.ts";

function form(overrides: Partial<SaleFormValues> = {}): SaleFormValues {
  return {
    customer: "Meja 2",
    type: "dine-in",
    note: "",
    items: [{ id: "i1", menuId: "ayam-geprek", qty: "2" }],
    ...overrides,
  };
}

test("order valid menyimpan harga dari menu dan total dihitung", () => {
  const result = validateSaleForm(
    form({
      items: [
        { id: "i1", menuId: "ayam-geprek", qty: "2" },
        { id: "i2", menuId: "es-teh", qty: "3" },
      ],
    }),
    { requireCustomer: true },
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.customer, "Meja 2");
  assert.equal(result.value.items[0].price, 15000);
  assert.equal(orderTotal(result.value.items), 45000);
  assert.equal(orderPortions(result.value.items), 5);
  assert.equal(
    formatOrderItems(result.value.items),
    "2× Ayam Geprek · 3× Es Teh",
  );
});

test("order tanpa pelanggan ditolak", () => {
  const result = validateSaleForm(form({ customer: " " }), {
    requireCustomer: true,
  });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.errors.customer ?? "", /nama pelanggan/i);
});

test("menu ganda dan jumlah tidak wajar ditolak", () => {
  const result = validateSaleForm(
    form({
      items: [
        { id: "i1", menuId: "ayam-geprek", qty: "2" },
        { id: "i2", menuId: "ayam-geprek", qty: "1" },
        { id: "i3", menuId: "es-teh", qty: "0" },
      ],
    }),
    { requireCustomer: true },
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.errors.items.i2 ?? "", /sudah dipakai/);
  assert.match(result.errors.items.i3 ?? "", /1 sampai 99/);
});

test("status order berjalan baru, disiapkan, selesai", () => {
  assert.equal(nextOrderStatus("baru"), "disiapkan");
  assert.equal(nextOrderStatus("disiapkan"), "selesai");
  assert.equal(nextOrderStatus("selesai"), null);
});

test("kode order mengikuti nomor tertinggi", () => {
  assert.equal(nextOrderCode(DEMO_ORDERS), "#026");
  assert.equal(nextOrderCode(DEMO_NOTAS, "#N-"), "#N-013");
});

test("data contoh punya lima pre-order besok", () => {
  const preorders = DEMO_ORDERS.filter((order) => order.type === "preorder");
  assert.equal(preorders.length, 5);
  const notesToCheck = DEMO_NOTAS.filter((note) => note.status === "baru");
  assert.equal(notesToCheck.length, 2);
});
