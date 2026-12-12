import test from "node:test";
import assert from "node:assert/strict";
import {
  cancelRecord,
  consumeFefo,
  sortLotsFefo,
  summarizeRecord,
  usageBreakdown,
  validateEntry,
  type EntryForm,
  type SavedRecord,
  type StockLot,
} from "./daily-log.ts";

function entry(overrides: Partial<EntryForm> = {}): EntryForm {
  return {
    menuId: "ayam-geprek",
    made: "20",
    sold: "15",
    keep: "",
    usage: "dibuang",
    mixedDiscard: "",
    mixedOther: "",
    ...overrides,
  };
}

function lots(): StockLot[] {
  return [
    { id: "c", menuId: "m", madeLabel: "hari ini", sellInDays: 2, qty: 4 },
    { id: "a", menuId: "m", madeLabel: "kemarin", sellInDays: 0, qty: 4 },
    { id: "b", menuId: "m", madeLabel: "kemarin", sellInDays: 1, qty: 3 },
  ];
}

test("sisa dihitung dari produksi hari ini setelah stok lama terpakai", () => {
  const result = validateEntry(entry(), { initialStock: 7, shelfLifeDays: 2 });
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.value.available, 27);
  assert.equal(result.value.soldFromStock, 7);
  assert.equal(result.value.soldFromMade, 8);
  assert.equal(result.value.stockLeft, 0);
  assert.equal(result.value.leftover, 12);
  assert.equal(result.value.keep, 12);
  assert.equal(result.value.notStored, 0);
});

test("stok lama yang belum terjual tidak menambah sisa produksi", () => {
  const result = validateEntry(entry({ made: "5", sold: "3" }), {
    initialStock: 7,
    shelfLifeDays: 2,
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.value.soldFromStock, 3);
  assert.equal(result.value.soldFromMade, 0);
  assert.equal(result.value.stockLeft, 4);
  assert.equal(result.value.leftover, 5);
  assert.equal(result.value.keep, 5);
});

test("menolak terjual lebih besar dari stok tersedia", () => {
  const result = validateEntry(entry({ sold: "28" }), { initialStock: 7, shelfLifeDays: 2 });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.errors.sold ?? "", /stok tersedia \(27 porsi\)/);
  }
});

test("menolak sisa yang disimpan melebihi sisa", () => {
  const result = validateEntry(entry({ keep: "13" }), { initialStock: 7, shelfLifeDays: 2 });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(
      result.errors.keep,
      "Sisa yang disimpan tidak boleh lebih dari 12 porsi.",
    );
  }
});

test("campuran tidak dianggap semuanya dibuang", () => {
  const result = validateEntry(
    entry({
      made: "10",
      sold: "0",
      keep: "0",
      usage: "campuran",
      mixedDiscard: "3",
      mixedOther: "7",
    }),
    { initialStock: 0, shelfLifeDays: 2 },
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;

  const breakdown = usageBreakdown(result.value);
  assert.equal(breakdown.isMixed, true);
  assert.equal(breakdown.discarded, 3);
  assert.equal(breakdown.shared, 7);
});

test("campuran yang jumlahnya tidak pas ditolak", () => {
  const result = validateEntry(
    entry({
      made: "10",
      sold: "0",
      keep: "0",
      usage: "campuran",
      mixedDiscard: "3",
      mixedOther: "3",
    }),
    { initialStock: 0, shelfLifeDays: 2 },
  );
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(
      result.errors.usage,
      "Jumlah dibuang dan dibagikan harus 10 porsi.",
    );
  }
});

test("menu bermasa jual 1 hari tidak menyimpan sisa", () => {
  const result = validateEntry(
    entry({ made: "10", sold: "5", keep: "" }),
    { initialStock: 0, shelfLifeDays: 1 },
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.value.leftover, 5);
  assert.equal(result.value.keep, 0);
  assert.equal(result.value.notStored, 5);

  const forced = validateEntry(
    entry({ made: "10", sold: "5", keep: "3" }),
    { initialStock: 0, shelfLifeDays: 1 },
  );
  assert.equal(forced.ok, false);
  if (!forced.ok) {
    assert.equal(
      forced.errors.keep,
      "Masa jual menu ini 1 hari, jadi tidak ada sisa yang bisa disimpan.",
    );
  }
});

test("FEFO memakai stok yang paling dekat batas jual lebih dulu", () => {
  const sorted = sortLotsFefo(lots());
  assert.deepEqual(
    sorted.map((lot) => lot.id),
    ["a", "b", "c"],
  );

  const result = consumeFefo(lots(), 6);
  assert.deepEqual(
    result.consumed.map((item) => [item.lot.id, item.qty]),
    [
      ["a", 4],
      ["b", 2],
    ],
  );
  assert.equal(result.unfulfilled, 0);

  const short = consumeFefo(lots(), 12);
  assert.equal(short.unfulfilled, 1);
});

test("membatalkan catatan hanya terjadi setelah dikonfirmasi", () => {
  const record: SavedRecord = { savedAt: 1, entries: [], streak: 4 };
  assert.equal(cancelRecord(record, false), record);
  assert.equal(cancelRecord(record, true), null);
  assert.equal(cancelRecord(null, true), null);
});

test("ringkasan memisahkan sisa yang disimpan dan tidak disimpan", () => {
  const first = validateEntry(
    entry({
      made: "10",
      sold: "6",
      keep: "2",
      usage: "dibuang",
    }),
    { initialStock: 0, shelfLifeDays: 2 },
  );
  const second = validateEntry(
    entry({
      menuId: "es-teh",
      made: "20",
      sold: "15",
      keep: "",
    }),
    { initialStock: 0, shelfLifeDays: 2 },
  );

  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  if (!first.ok || !second.ok) return;

  const summary = summarizeRecord([first.value, second.value]);
  assert.deepEqual(summary, {
    made: 30,
    sold: 21,
    kept: 7,
    discarded: 2,
    shared: 0,
  });
});
