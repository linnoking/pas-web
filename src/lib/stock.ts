import { DEMO_MENUS } from "./menu.ts";

export type StockStatus = "Habis" | "Layak jual" | "Perlu dihabiskan";

export type StockMenu = {
  menuId: string;
  name: string;
  shelfLifeDays: number;
  initialStock: number;
  planQty: number;
};

export type StockForm = {
  start: string;
  made: string;
  left: string;
  waste: string;
};

export type StockFormMap = Record<string, StockForm>;

export type StockField = keyof StockForm;

export type StockErrors = Partial<Record<StockField, string>>;

export type StockValue = {
  menuId: string;
  start: number;
  made: number;
  left: number;
  waste: number;
  status: StockStatus;
  sellBy: string;
};

export type StockRecord = {
  id: string;
  label: string;
  timeLabel: string;
  values: StockValue[];
  demo?: boolean;
};

export type StockValidation =
  | { ok: true; value: StockValue }
  | { ok: false; errors: StockErrors };

function fromMenu(
  menuId: string,
  initialStock: number,
  planQty: number,
): StockMenu {
  const menu = DEMO_MENUS.find((item) => item.id === menuId);
  return {
    menuId,
    name: menu?.name ?? "Menu",
    shelfLifeDays: menu?.shelfLifeDays ?? 1,
    initialStock,
    planQty,
  };
}

export const STOCK_MENUS: StockMenu[] = [
  fromMenu("ayam-geprek", 7, 86),
  fromMenu("nasi-goreng", 4, 42),
  fromMenu("es-teh", 0, 60),
];

export function initialStockForms(): StockFormMap {
  return Object.fromEntries(
    STOCK_MENUS.map((menu) => [
      menu.menuId,
      {
        start: String(menu.initialStock),
        made: String(menu.planQty),
        left: "",
        waste: "0",
      },
    ]),
  );
}

function parseWhole(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return Number.isSafeInteger(value) ? value : null;
}

export type StockPreview = {
  start: number;
  made: number;
  left: number;
  waste: number;
  sold: number;
  hasLeft: boolean;
};

/**
 * Angka sementara untuk ringkasan saat pengguna masih mengetik.
 * Nilai yang belum valid dianggap 0, bukan disimpan.
 */
export function previewStockForm(form: StockForm): StockPreview {
  const start = parseWhole(form.start) ?? 0;
  const made = parseWhole(form.made) ?? 0;
  const left = parseWhole(form.left) ?? 0;
  const waste = parseWhole(form.waste) ?? 0;
  return {
    start,
    made,
    left,
    waste,
    sold: Math.max(0, start + made - left - waste),
    hasLeft: form.left.trim() !== "",
  };
}

export function sellByLabel(menu: StockMenu): string {
  if (menu.shelfLifeDays <= 1) return "Batas jual hari ini";
  if (menu.shelfLifeDays === 2) return "Batas jual besok";
  return `Batas jual ${menu.shelfLifeDays - 1} hari lagi`;
}

export function stockStatus(menu: StockMenu, left: number): StockStatus {
  if (left <= 0) return "Habis";
  if (menu.shelfLifeDays <= 1) return "Perlu dihabiskan";
  return "Layak jual";
}

export function validateStockForm(
  menu: StockMenu,
  form: StockForm,
): StockValidation {
  const errors: StockErrors = {};
  const start = parseWhole(form.start);
  const made = parseWhole(form.made);
  const left = parseWhole(form.left);
  const waste =
    form.waste.trim() === "" ? 0 : parseWhole(form.waste);

  if (start === null) {
    errors.start = "Isi stok awal dengan angka.";
  }
  if (made === null) {
    errors.made = "Isi jumlah yang dibuat dengan angka.";
  }
  if (left === null) {
    errors.left = "Isi sisa fisik dengan angka.";
  }
  if (waste === null) {
    errors.waste = "Isi jumlah terbuang dengan angka.";
  }

  if (
    start !== null &&
    made !== null &&
    left !== null &&
    waste !== null &&
    left + waste > start + made
  ) {
    errors.left = `Sisa + terbuang tidak boleh lebih dari ${
      start + made
    } porsi.`;
  }

  if (
    Object.keys(errors).length > 0 ||
    start === null ||
    made === null ||
    left === null ||
    waste === null
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      menuId: menu.menuId,
      start,
      made,
      left,
      waste,
      status: stockStatus(menu, left),
      sellBy: sellByLabel(menu),
    },
  };
}

function looseNumber(raw: string): number {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return 0;
  const value = Number(trimmed);
  return Number.isSafeInteger(value) ? value : 0;
}

export function summarizeStockForms(forms: StockFormMap) {
  return STOCK_MENUS.reduce(
    (total, menu) => {
      const form = forms[menu.menuId];
      if (!form) return total;
      const start = looseNumber(form.start);
      const made = looseNumber(form.made);
      const left = looseNumber(form.left);
      const waste = looseNumber(form.waste);
      return {
        start: total.start + start,
        made: total.made + made,
        left: total.left + left,
        waste: total.waste + waste,
      };
    },
    { start: 0, made: 0, left: 0, waste: 0 },
  );
}

export function summarizeStockValues(values: StockValue[]) {
  return values.reduce(
    (total, value) => ({
      start: total.start + value.start,
      made: total.made + value.made,
      left: total.left + value.left,
      waste: total.waste + value.waste,
      sellable: total.sellable + (value.status === "Layak jual" ? 1 : 0),
    }),
    { start: 0, made: 0, left: 0, waste: 0, sellable: 0 },
  );
}

export const DEMO_STOCK_HISTORY: StockRecord[] = [
  {
    id: "stok-contoh",
    label: "Kemarin",
    timeLabel: "Contoh catatan",
    demo: true,
    values: [
      {
        menuId: "ayam-geprek",
        start: 7,
        made: 86,
        left: 5,
        waste: 1,
        status: "Layak jual",
        sellBy: "Batas jual besok",
      },
      {
        menuId: "nasi-goreng",
        start: 4,
        made: 42,
        left: 2,
        waste: 0,
        status: "Layak jual",
        sellBy: "Batas jual besok",
      },
      {
        menuId: "es-teh",
        start: 0,
        made: 54,
        left: 0,
        waste: 2,
        status: "Habis",
        sellBy: "Batas jual hari ini",
      },
    ],
  },
];

export function stockMenuById(menuId: string): StockMenu | undefined {
  return STOCK_MENUS.find((menu) => menu.menuId === menuId);
}
