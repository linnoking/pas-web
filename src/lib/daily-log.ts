export type Usage =
  | "dibuang"
  | "dibagikan"
  | "dipakai-sendiri"
  | "campuran";

export type StockLot = {
  id: string;
  menuId: string;
  madeLabel: string;
  sellInDays: number;
  qty: number;
};

export type DailyMenu = {
  id: string;
  name: string;
  shelfLifeDays: number;
  initialStock: number;
};

export type EntryForm = {
  menuId: string;
  made: string;
  sold: string;
  keep: string;
  usage: Usage;
  mixedDiscard: string;
  mixedOther: string;
};

export type EntryValue = {
  menuId: string;
  made: number;
  sold: number;
  available: number;
  soldFromStock: number;
  soldFromMade: number;
  stockLeft: number;
  leftover: number;
  keep: number;
  notStored: number;
  usage: Usage;
  mixedDiscard: number;
  mixedOther: number;
};

export type EntryErrors = {
  made?: string;
  sold?: string;
  keep?: string;
  usage?: string;
};

export type EntryValidation =
  | { ok: true; value: EntryValue }
  | { ok: false; errors: EntryErrors };

export const DAILY_MENUS: DailyMenu[] = [
  {
    id: "ayam-geprek",
    name: "Ayam Geprek",
    shelfLifeDays: 2,
    initialStock: 7,
  },
  {
    id: "nasi-goreng",
    name: "Nasi Goreng",
    shelfLifeDays: 2,
    initialStock: 4,
  },
  {
    id: "es-teh",
    name: "Es Teh",
    shelfLifeDays: 1,
    initialStock: 0,
  },
];

export const DEMO_LOTS: StockLot[] = [
  {
    id: "lot-ayam-1",
    menuId: "ayam-geprek",
    madeLabel: "kemarin",
    sellInDays: 0,
    qty: 4,
  },
  {
    id: "lot-ayam-2",
    menuId: "ayam-geprek",
    madeLabel: "kemarin",
    sellInDays: 1,
    qty: 3,
  },
  {
    id: "lot-nasi-1",
    menuId: "nasi-goreng",
    madeLabel: "kemarin",
    sellInDays: 0,
    qty: 4,
  },
];

export const USAGE_LABELS: Record<Usage, string> = {
  dibuang: "Dibuang",
  dibagikan: "Dibagikan",
  "dipakai-sendiri": "Dipakai sendiri",
  campuran: "Campuran",
};

export const EMPTY_ENTRY = (menuId: string): EntryForm => ({
  menuId,
  made: "",
  sold: "",
  keep: "",
  usage: "dibuang",
  mixedDiscard: "",
  mixedOther: "",
});

export function sortLotsFefo(lots: StockLot[]): StockLot[] {
  return [...lots].sort(
    (a, b) =>
      a.sellInDays - b.sellInDays ||
      a.madeLabel.localeCompare(b.madeLabel) ||
      a.id.localeCompare(b.id),
  );
}

export function consumeFefo(
  lots: StockLot[],
  quantity: number,
): { consumed: Array<{ lot: StockLot; qty: number }>; unfulfilled: number } {
  let remaining = Math.max(0, Math.trunc(quantity));
  const consumed: Array<{ lot: StockLot; qty: number }> = [];

  for (const lot of sortLotsFefo(lots)) {
    if (remaining <= 0) break;
    const take = Math.min(lot.qty, remaining);
    if (take <= 0) continue;
    consumed.push({ lot, qty: take });
    remaining -= take;
  }

  return { consumed, unfulfilled: remaining };
}

function parseWhole(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return Number.isSafeInteger(value) ? value : null;
}

function parseOptional(raw: string): number | null {
  if (raw.trim() === "") return 0;
  return parseWhole(raw);
}

export function sellByText(menu: DailyMenu, keep: number): string {
  if (keep <= 0) return "Tidak disimpan";
  const days = menu.shelfLifeDays - 1;
  if (days <= 0) return "Batas jual hari ini";
  if (days === 1) return "Batas jual besok";
  return `Batas jual ${days} hari lagi`;
}

export function validateEntry(
  form: EntryForm,
  options: { initialStock: number; shelfLifeDays: number },
): EntryValidation {
  const errors: EntryErrors = {};
  const made = parseWhole(form.made);
  const sold = parseWhole(form.sold);
  const available = options.initialStock + (made ?? 0);

  if (made === null) {
    errors.made = "Isi jumlah yang dibuat dengan angka.";
  }

  if (sold === null) {
    errors.sold = "Isi jumlah yang terjual dengan angka.";
  } else if (sold > available) {
    errors.sold = `Terjual tidak boleh lebih dari stok tersedia (${available} porsi).`;
  }

  if (made !== null && sold !== null && sold <= available) {
    const soldFromStock = Math.min(sold, options.initialStock);
    const soldFromMade = sold - soldFromStock;
    const leftover = made - soldFromMade;
    const stockLeft = options.initialStock - soldFromStock;
    const storable = options.shelfLifeDays > 1 ? leftover : 0;
    const keep = form.keep.trim() === "" ? storable : parseWhole(form.keep);

    if (keep === null) {
      errors.keep = "Isi jumlah sisa yang disimpan dengan angka.";
    } else if (keep > storable) {
      errors.keep =
        storable === 0
          ? "Masa jual menu ini 1 hari, jadi tidak ada sisa yang bisa disimpan."
          : `Sisa yang disimpan tidak boleh lebih dari ${storable} porsi.`;
    } else {
      const notStored = leftover - keep;
      let mixedDiscard = 0;
      let mixedOther = notStored;

      if (form.usage === "campuran" && notStored > 0) {
        const discard = parseOptional(form.mixedDiscard);
        if (discard === null) {
          errors.usage = "Isi jumlah yang dibuang dengan angka.";
        } else {
          const other =
            form.mixedOther.trim() === ""
              ? notStored - discard
              : parseOptional(form.mixedOther);
          if (other === null || discard + other !== notStored) {
            errors.usage = `Jumlah dibuang dan dibagikan harus ${notStored} porsi.`;
          } else if (discard < 0 || other < 0) {
            errors.usage = "Jumlah campuran tidak boleh negatif.";
          } else {
            mixedDiscard = discard;
            mixedOther = other;
          }
        }
      }

      if (Object.keys(errors).length === 0) {
        return {
          ok: true,
          value: {
            menuId: form.menuId,
            made: made as number,
            sold: sold as number,
            available,
            soldFromStock,
            soldFromMade,
            stockLeft,
            leftover,
            keep: keep as number,
            notStored,
            usage: form.usage,
            mixedDiscard,
            mixedOther,
          },
        };
      }
    }
  }

  return { ok: false, errors };
}

export type UsageBreakdown = {
  discarded: number;
  shared: number;
  isMixed: boolean;
};

export function usageBreakdown(entry: EntryValue): UsageBreakdown {
  if (entry.notStored <= 0) {
    return { discarded: 0, shared: 0, isMixed: false };
  }

  switch (entry.usage) {
    case "dibuang":
      return { discarded: entry.notStored, shared: 0, isMixed: false };
    case "dibagikan":
    case "dipakai-sendiri":
      return { discarded: 0, shared: entry.notStored, isMixed: false };
    case "campuran":
      return {
        discarded: entry.mixedDiscard,
        shared: entry.notStored - entry.mixedDiscard,
        isMixed: true,
      };
  }
}

export type SavedRecord = {
  savedAt: number;
  entries: EntryValue[];
  streak: number;
};

export function cancelRecord(
  record: SavedRecord | null,
  confirmed: boolean,
): SavedRecord | null {
  if (!record || !confirmed) return record;
  return null;
}

export function summarizeRecord(entries: EntryValue[]) {
  return entries.reduce(
    (total, entry) => ({
      made: total.made + entry.made,
      sold: total.sold + entry.sold,
      kept: total.kept + entry.keep,
      discarded: total.discarded + usageBreakdown(entry).discarded,
      shared: total.shared + usageBreakdown(entry).shared,
    }),
    { made: 0, sold: 0, kept: 0, discarded: 0, shared: 0 },
  );
}
