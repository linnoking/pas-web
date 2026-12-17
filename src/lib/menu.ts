export type Menu = {
  id: string;
  name: string;
  price: number;
  cost: number;
  shelfLifeDays: number;
  capacity: number;
  minBatch: number;
  active: boolean;
};

export type MenuApiRecord = {
  id: string;
  name: string;
  selling_price: number;
  price: number;
  estimated_cost: number | null;
  carry_days: number | null;
  shelf_life: number | null;
  capacity_max: number | null;
  capacity: number | null;
  batch_min: number | null;
  is_active: boolean;
};

export type MenuApiPayload = Omit<MenuApiRecord, "id">;

export function menuFromApi(record: MenuApiRecord): Menu {
  return {
    id: record.id,
    name: record.name,
    price: record.selling_price ?? record.price,
    cost: record.estimated_cost ?? 0,
    shelfLifeDays: record.carry_days ?? 1,
    capacity: record.capacity_max ?? record.capacity ?? 100,
    minBatch: record.batch_min ?? 1,
    active: record.is_active,
  };
}

export function menuToApiPayload(menu: Omit<Menu, "id">): MenuApiPayload {
  return {
    name: menu.name,
    selling_price: menu.price,
    price: menu.price,
    estimated_cost: menu.cost,
    carry_days: menu.shelfLifeDays,
    shelf_life: menu.shelfLifeDays * 24,
    capacity_max: menu.capacity,
    capacity: menu.capacity,
    batch_min: menu.minBatch,
    is_active: menu.active,
  };
}

export type MenuFormValues = {
  name: string;
  price: string;
  cost: string;
  shelfLifeDays: string;
  capacity: string;
  minBatch: string;
  active: boolean;
};

export type MenuField = keyof MenuFormValues;

export type MenuErrors = Partial<Record<MenuField, string>>;

export type MenuValidationResult =
  | { ok: true; value: Omit<Menu, "id"> }
  | { ok: false; errors: MenuErrors };

export const DEMO_MENUS: Menu[] = [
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
  {
    id: "nasi-goreng",
    name: "Nasi Goreng",
    price: 14000,
    cost: 7000,
    shelfLifeDays: 2,
    capacity: 100,
    minBatch: 10,
    active: true,
  },
  {
    id: "es-teh",
    name: "Es Teh",
    price: 5000,
    cost: 1500,
    shelfLifeDays: 1,
    capacity: 150,
    minBatch: 15,
    active: true,
  },
];

export const EMPTY_MENU_FORM: MenuFormValues = {
  name: "",
  price: "",
  cost: "",
  shelfLifeDays: "2",
  capacity: "",
  minBatch: "",
  active: true,
};

export function menuToForm(menu: Menu): MenuFormValues {
  return {
    name: menu.name,
    price: String(menu.price),
    cost: String(menu.cost),
    shelfLifeDays: String(menu.shelfLifeDays),
    capacity: String(menu.capacity),
    minBatch: String(menu.minBatch),
    active: menu.active,
  };
}

function parsePositiveInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value <= 0) return null;
  return value;
}

export function validateMenu(
  values: MenuFormValues,
  options: { menus?: Menu[]; editingId?: string } = {},
): MenuValidationResult {
  const errors: MenuErrors = {};
  const name = values.name.trim();
  const others = (options.menus ?? []).filter(
    (menu) => menu.id !== options.editingId,
  );

  if (!name) {
    errors.name = "Isi nama menu.";
  } else if (name.length < 2) {
    errors.name = "Nama menu minimal 2 huruf.";
  } else if (name.length > 60) {
    errors.name = "Nama menu maksimal 60 huruf.";
  } else if (
    others.some((menu) => menu.name.toLocaleLowerCase("id-ID") === name.toLocaleLowerCase("id-ID"))
  ) {
    errors.name = "Nama menu ini sudah ada.";
  }

  const price = parsePositiveInteger(values.price);
  if (price === null) {
    errors.price = "Harga jual harus lebih dari 0.";
  }

  const cost = parsePositiveInteger(values.cost);
  if (cost === null) {
    errors.cost = "Estimasi modal harus lebih dari 0.";
  }

  const shelfLifeDays = parsePositiveInteger(values.shelfLifeDays);
  if (shelfLifeDays === null || shelfLifeDays > 7) {
    errors.shelfLifeDays = "Masa jual harus 1 sampai 7 hari.";
  }

  const capacity = parsePositiveInteger(values.capacity);
  if (capacity === null) {
    errors.capacity = "Kapasitas produksi harus lebih dari 0.";
  }

  const minBatch = parsePositiveInteger(values.minBatch);
  if (minBatch === null) {
    errors.minBatch = "Batch minimum harus lebih dari 0.";
  } else if (capacity !== null && minBatch > capacity) {
    errors.minBatch = "Batch minimum tidak boleh lebih besar dari kapasitas.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      name,
      price: price as number,
      cost: cost as number,
      shelfLifeDays: shelfLifeDays as number,
      capacity: capacity as number,
      minBatch: minBatch as number,
      active: values.active,
    },
  };
}

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(value: number): string {
  return rupiah.format(value).replace(/\u00a0/g, " ");
}
