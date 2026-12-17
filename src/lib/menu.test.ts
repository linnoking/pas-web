import { it } from "vitest";
import assert from "node:assert/strict";
import {
  formatRupiah,
  menuFromApi,
  menuToApiPayload,
  validateMenu,
  type Menu,
  type MenuFormValues,
} from "./menu";

function form(overrides: Partial<MenuFormValues> = {}): MenuFormValues {
  return {
    name: "Ayam Geprek",
    price: "15000",
    cost: "8000",
    shelfLifeDays: "2",
    capacity: "120",
    minBatch: "10",
    active: true,
    ...overrides,
  };
}

const EXISTING: Menu[] = [
  {
    id: "ayam-geprek",
    name: "Ayam Geprek",
    price: 15000,
    cost: 8000,
    shelfLifeDays: 2,
    capacity: 120,
    minBatch: 10,
    active: true,
  },
];

it("menerima menu yang valid dan mengubah angka menjadi number", () => {
  const result = validateMenu(form());
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.value.name, "Ayam Geprek");
  assert.equal(result.value.price, 15000);
  assert.equal(result.value.cost, 8000);
  assert.equal(result.value.shelfLifeDays, 2);
  assert.equal(result.value.capacity, 120);
  assert.equal(result.value.minBatch, 10);
  assert.equal(result.value.active, true);
});

it("menolak harga dan modal nol atau negatif", () => {
  const zero = validateMenu(form({ price: "0", cost: "0" }));
  assert.equal(zero.ok, false);
  if (!zero.ok) {
    assert.equal(zero.errors.price, "Harga jual harus lebih dari 0.");
    assert.equal(zero.errors.cost, "Estimasi modal harus lebih dari 0.");
  }

  const negative = validateMenu(form({ price: "-5000", cost: "-1" }));
  assert.equal(negative.ok, false);
});

it("menolak masa jual di luar 1 sampai 7 hari", () => {
  const zero = validateMenu(form({ shelfLifeDays: "0" }));
  assert.equal(zero.ok, false);
  if (!zero.ok) {
    assert.equal(zero.errors.shelfLifeDays, "Masa jual harus 1 sampai 7 hari.");
  }

  const tooLong = validateMenu(form({ shelfLifeDays: "8" }));
  assert.equal(tooLong.ok, false);
});

it("batch minimum tidak boleh melebihi kapasitas", () => {
  const result = validateMenu(form({ capacity: "20", minBatch: "25" }));
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(
      result.errors.minBatch,
      "Batch minimum tidak boleh lebih besar dari kapasitas.",
    );
  }
});

it("menolak nama menu kosong dan nama yang sudah dipakai", () => {
  const empty = validateMenu(form({ name: "   " }));
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.equal(empty.errors.name, "Isi nama menu.");

  const duplicate = validateMenu(form({ name: "ayam geprek" }), {
    menus: EXISTING,
  });
  assert.equal(duplicate.ok, false);
  if (!duplicate.ok) assert.equal(duplicate.errors.name, "Nama menu ini sudah ada.");
});

it("menu yang sedang diedit boleh memakai namanya sendiri", () => {
  const result = validateMenu(form({ name: "Ayam Geprek" }), {
    menus: EXISTING,
    editingId: "ayam-geprek",
  });
  assert.equal(result.ok, true);
});

it("format rupiah memakai pemisah ribuan Indonesia", () => {
  const text = formatRupiah(15000);
  assert.match(text, /15\.000/);
  assert.match(text, /^Rp/);
});

it("memetakan record API ke bentuk menu dan kembali tanpa kehilangan parameter", () => {
  const menu = menuFromApi({
    id: "menu-id",
    name: "Ayam Geprek",
    selling_price: 15000,
    price: 15000,
    estimated_cost: 8000,
    carry_days: 2,
    shelf_life: 48,
    capacity_max: 120,
    capacity: 120,
    batch_min: 10,
    is_active: false,
  });

  assert.deepEqual(menu, {
    id: "menu-id",
    name: "Ayam Geprek",
    price: 15000,
    cost: 8000,
    shelfLifeDays: 2,
    capacity: 120,
    minBatch: 10,
    active: false,
  });
  assert.deepEqual(menuToApiPayload(menu), {
    name: "Ayam Geprek",
    selling_price: 15000,
    price: 15000,
    estimated_cost: 8000,
    carry_days: 2,
    shelf_life: 48,
    capacity_max: 120,
    capacity: 120,
    batch_min: 10,
    is_active: false,
  });
});
