import { DEMO_MENUS } from "./menu.ts";

export type OrderType = "dine-in" | "takeaway" | "preorder";

export type OrderStatus = "baru" | "disiapkan" | "selesai";

export type OrderItem = {
  menuId: string;
  qty: number;
  price: number;
};

export type Order = {
  id: string;
  code: string;
  customer: string;
  type: OrderType;
  items: OrderItem[];
  status: OrderStatus;
  note: string;
  timeLabel: string;
  source: "manual" | "nota";
  demo?: boolean;
};

export type DraftItem = {
  id: string;
  menuId: string;
  qty: string;
};

export type SaleFormValues = {
  customer: string;
  type: OrderType;
  note: string;
  items: DraftItem[];
};

export type SaleFormErrors = {
  customer?: string;
  note?: string;
  general?: string;
  items: Record<string, string>;
};

export type SaleValidation =
  | {
      ok: true;
      value: {
        customer: string;
        type: OrderType;
        note: string;
        items: OrderItem[];
      };
    }
  | { ok: false; errors: SaleFormErrors };

export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  "dine-in": "Makan di tempat",
  takeaway: "Bungkus",
  preorder: "Pre-order",
};

export const ORDER_TYPE_SHORT: Record<OrderType, string> = {
  "dine-in": "Dine-in",
  takeaway: "Bungkus",
  preorder: "Pre-order",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  baru: "Baru",
  disiapkan: "Disiapkan",
  selesai: "Selesai",
};

export const ORDER_STATUS_TONES: Record<OrderStatus, string> = {
  baru: "is-new",
  disiapkan: "is-prep",
  selesai: "is-done",
};

export const ORDER_TYPES: OrderType[] = ["dine-in", "takeaway", "preorder"];

export const ORDER_STATUSES: OrderStatus[] = [
  "baru",
  "disiapkan",
  "selesai",
];

export function menuById(menuId: string) {
  return DEMO_MENUS.find((menu) => menu.id === menuId);
}

export function menuName(menuId: string): string {
  return menuById(menuId)?.name ?? "Menu";
}

export function menuPrice(menuId: string): number {
  return menuById(menuId)?.price ?? 0;
}

export function newDraftItem(menuId = DEMO_MENUS[0]?.id ?? ""): DraftItem {
  return {
    id: `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    menuId,
    qty: "1",
  };
}

export function parseQuantity(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < 1 || value > 99) return null;
  return value;
}

export function draftSubtotal(item: DraftItem): number {
  const qty = parseQuantity(item.qty) ?? 0;
  return qty * menuPrice(item.menuId);
}

export function draftTotal(items: DraftItem[]): number {
  return items.reduce((total, item) => total + draftSubtotal(item), 0);
}

export function orderTotal(items: OrderItem[]): number {
  return items.reduce((total, item) => total + item.qty * item.price, 0);
}

export function orderPortions(items: OrderItem[]): number {
  return items.reduce((total, item) => total + item.qty, 0);
}

export function formatOrderItems(items: OrderItem[]): string {
  return items
    .map((item) => `${item.qty}× ${menuName(item.menuId)}`)
    .join(" · ");
}

export function validateSaleForm(
  values: SaleFormValues,
  options: { requireCustomer: boolean },
): SaleValidation {
  const errors: SaleFormErrors = { items: {} };
  const customer = values.customer.trim();
  const note = values.note.trim();
  const items: OrderItem[] = [];
  const seen = new Set<string>();

  if (options.requireCustomer) {
    if (!customer) {
      errors.customer = "Isi nama pelanggan atau nomor meja.";
    } else if (customer.length < 2) {
      errors.customer = "Nama pelanggan minimal 2 huruf.";
    }
  }

  if (customer.length > 40) {
    errors.customer = "Nama pelanggan maksimal 40 huruf.";
  }

  if (note.length > 120) {
    errors.note = "Catatan maksimal 120 huruf.";
  }

  if (values.items.length === 0) {
    errors.general = "Tambahkan minimal satu menu ke pesanan.";
  }

  for (const item of values.items) {
    if (seen.has(item.menuId)) {
      errors.items[item.id] = "Menu ini sudah dipakai di baris lain.";
      continue;
    }
    seen.add(item.menuId);

    const qty = parseQuantity(item.qty);
    if (qty === null) {
      errors.items[item.id] = "Isi jumlah 1 sampai 99 porsi.";
      continue;
    }

    items.push({
      menuId: item.menuId,
      qty,
      price: menuPrice(item.menuId),
    });
  }

  if (items.length === 0 && !errors.general) {
    errors.general = "Belum ada menu yang bisa disimpan.";
  }

  if (Object.keys(errors.items).length > 0 || errors.customer || errors.note || errors.general) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      customer,
      type: values.type,
      note,
      items,
    },
  };
}

export function nextOrderStatus(status: OrderStatus): OrderStatus | null {
  if (status === "baru") return "disiapkan";
  if (status === "disiapkan") return "selesai";
  return null;
}

export function nextOrderCode(orders: Order[], prefix = "#"): string {
  const highest = orders.reduce((max, order) => {
    const numeric = Number(order.code.replace(/\D/g, ""));
    return Number.isFinite(numeric) ? Math.max(max, numeric) : max;
  }, 0);
  return `${prefix}${String(highest + 1).padStart(3, "0")}`;
}

function line(menuId: string, qty: number): OrderItem {
  return { menuId, qty, price: menuPrice(menuId) };
}

export const DEMO_ORDERS: Order[] = [
  {
    id: "ord-025",
    code: "#025",
    customer: "Meja 2",
    type: "dine-in",
    items: [line("ayam-geprek", 1), line("es-teh", 1)],
    status: "baru",
    note: "Sambal dipisah.",
    timeLabel: "12:18",
    source: "manual",
    demo: true,
  },
  {
    id: "ord-024",
    code: "#024",
    customer: "Bungkus",
    type: "takeaway",
    items: [line("nasi-goreng", 2), line("es-teh", 2)],
    status: "disiapkan",
    note: "Bungkus terpisah.",
    timeLabel: "12:10",
    source: "manual",
    demo: true,
  },
  {
    id: "ord-023",
    code: "#023",
    customer: "Meja 5",
    type: "dine-in",
    items: [line("ayam-geprek", 1), line("nasi-goreng", 2), line("es-teh", 3)],
    status: "selesai",
    note: "",
    timeLabel: "11:32",
    source: "manual",
    demo: true,
  },
  {
    id: "ord-022",
    code: "#022",
    customer: "Bu Rina",
    type: "preorder",
    items: [line("ayam-geprek", 5), line("nasi-goreng", 5)],
    status: "baru",
    note: "Ambil besok jam 11.00. Sudah DP.",
    timeLabel: "Besok 11:00",
    source: "manual",
    demo: true,
  },
  {
    id: "ord-021",
    code: "#021",
    customer: "Pak Joko",
    type: "preorder",
    items: [line("nasi-goreng", 3), line("es-teh", 2)],
    status: "baru",
    note: "Ambil besok jam 12.30. Sudah DP.",
    timeLabel: "Besok 12:30",
    source: "manual",
    demo: true,
  },
  {
    id: "ord-020",
    code: "#020",
    customer: "Bu Tini",
    type: "preorder",
    items: [line("es-teh", 4)],
    status: "baru",
    note: "Menunggu konfirmasi.",
    timeLabel: "Besok 13:00",
    source: "manual",
    demo: true,
  },
  {
    id: "ord-019",
    code: "#019",
    customer: "Mas Andi",
    type: "preorder",
    items: [line("ayam-geprek", 2), line("es-teh", 1)],
    status: "baru",
    note: "Ambil besok jam 16.00.",
    timeLabel: "Besok 16:00",
    source: "manual",
    demo: true,
  },
  {
    id: "ord-018",
    code: "#018",
    customer: "Mbak Sari",
    type: "preorder",
    items: [line("nasi-goreng", 1), line("es-teh", 2)],
    status: "baru",
    note: "Menunggu konfirmasi.",
    timeLabel: "Besok 17:30",
    source: "manual",
    demo: true,
  },
];

export const DEMO_NOTAS: Order[] = [
  {
    id: "nota-012",
    code: "#N-012",
    customer: "Meja 1",
    type: "dine-in",
    items: [line("ayam-geprek", 1), line("es-teh", 2)],
    status: "baru",
    note: "Dari nota tulis tangan.",
    timeLabel: "Hari ini · 11:20",
    source: "nota",
    demo: true,
  },
  {
    id: "nota-011",
    code: "#N-011",
    customer: "Bungkus",
    type: "takeaway",
    items: [line("nasi-goreng", 2), line("es-teh", 2)],
    status: "baru",
    note: "Pelanggan minta tanpa kerupuk.",
    timeLabel: "Hari ini · 10:55",
    source: "nota",
    demo: true,
  },
  {
    id: "nota-010",
    code: "#N-010",
    customer: "Meja 3",
    type: "dine-in",
    items: [line("ayam-geprek", 2), line("es-teh", 2)],
    status: "selesai",
    note: "Sudah dicatat ke order.",
    timeLabel: "Hari ini · 10:10",
    source: "nota",
    demo: true,
  },
];
