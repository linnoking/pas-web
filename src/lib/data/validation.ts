import type { Json } from "@/types/database";

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type RemovalReason = "waste" | "personal" | "donated" | "other";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK_TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

const REMOVAL_REASON_MAP: Record<string, RemovalReason> = {
  waste: "waste",
  personal: "personal",
  donated: "donated",
  other: "other",
  dibuang: "waste",
  "dipakai-sendiri": "personal",
  dibagikan: "donated",
  campuran: "other",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isClockTime(value: unknown): value is string {
  return typeof value === "string" && CLOCK_TIME_REGEX.test(value.trim());
}

export function mapRemovalReason(raw: unknown): RemovalReason | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toLowerCase();
  return REMOVAL_REASON_MAP[normalized] ?? null;
}

function parseOptionalNumber(raw: unknown): number | null | "invalid" {
  if (raw === undefined || raw === null || raw === "") return null;
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num)) return "invalid";
  return num;
}

function parseStrictInteger(raw: unknown): number | null {
  if (typeof raw !== "number" || !Number.isFinite(raw) || !Number.isInteger(raw)) {
    return null;
  }
  return raw;
}

export interface ValidatedBusinessInput {
  name?: string;
  category?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  open_time?: string | null;
  close_time?: string | null;
  timezone?: string;
  usage_purpose?: string | null;
}

export function validateBusinessInput(
  raw: unknown,
  options?: { partial?: boolean },
): ValidationResult<ValidatedBusinessInput> {
  if (!isRecord(raw)) {
    return { ok: false, error: "Body request profil usaha harus berupa objek JSON." };
  }

  const partial = options?.partial ?? false;
  const fieldErrors: Record<string, string> = {};
  const data: ValidatedBusinessInput = {};

  if (!partial || raw.name !== undefined) {
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    if (name.length < 2) {
      fieldErrors.name = "Nama usaha minimal 2 karakter.";
    } else if (name.length > 80) {
      fieldErrors.name = "Nama usaha maksimal 80 karakter.";
    } else {
      data.name = name;
    }
  }

  if (raw.category !== undefined) {
    if (raw.category === null || raw.category === "") {
      data.category = null;
    } else if (typeof raw.category === "string") {
      data.category = raw.category.trim().slice(0, 120) || null;
    } else {
      fieldErrors.category = "Kategori usaha tidak valid.";
    }
  }

  if (raw.address !== undefined) {
    if (raw.address === null || raw.address === "") {
      data.address = null;
    } else if (typeof raw.address === "string") {
      data.address = raw.address.trim().slice(0, 200) || null;
    } else {
      fieldErrors.address = "Alamat usaha tidak valid.";
    }
  }

  if (raw.latitude !== undefined) {
    const lat = parseOptionalNumber(raw.latitude);
    if (lat === "invalid" || (lat !== null && (lat < -90 || lat > 90))) {
      fieldErrors.latitude = "Latitude harus berada di antara -90 hingga 90.";
    } else {
      data.latitude = lat;
    }
  }

  if (raw.longitude !== undefined) {
    const lon = parseOptionalNumber(raw.longitude);
    if (lon === "invalid" || (lon !== null && (lon < -180 || lon > 180))) {
      fieldErrors.longitude = "Longitude harus berada di antara -180 hingga 180.";
    } else {
      data.longitude = lon;
    }
  }

  const rawOpen = raw.open_time ?? raw.open;
  if (rawOpen !== undefined) {
    if (rawOpen === null || rawOpen === "") {
      data.open_time = null;
    } else if (isClockTime(rawOpen)) {
      data.open_time = rawOpen.trim();
    } else {
      fieldErrors.open_time = "Format jam buka harus HH:mm (contoh 08:00).";
    }
  }

  const rawClose = raw.close_time ?? raw.close;
  if (rawClose !== undefined) {
    if (rawClose === null || rawClose === "") {
      data.close_time = null;
    } else if (isClockTime(rawClose)) {
      data.close_time = rawClose.trim();
    } else {
      fieldErrors.close_time = "Format jam tutup harus HH:mm (contoh 20:00).";
    }
  }

  if (raw.timezone !== undefined) {
    if (typeof raw.timezone === "string" && raw.timezone.trim().length > 0) {
      data.timezone = raw.timezone.trim().slice(0, 64);
    } else {
      fieldErrors.timezone = "Timezone tidak valid.";
    }
  } else if (!partial) {
    data.timezone = "Asia/Jakarta";
  }

  if (raw.usage_purpose !== undefined) {
    if (raw.usage_purpose === null || raw.usage_purpose === "") {
      data.usage_purpose = null;
    } else if (typeof raw.usage_purpose === "string") {
      data.usage_purpose = raw.usage_purpose.trim().slice(0, 120) || null;
    } else {
      fieldErrors.usage_purpose = "Tujuan penggunaan tidak valid.";
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: "Data profil usaha tidak valid.",
      fieldErrors,
    };
  }

  if (partial && Object.keys(data).length === 0) {
    return {
      ok: false,
      error: "Minimal satu kolom profil usaha harus diubah.",
    };
  }

  return { ok: true, data };
}

export interface ValidatedMenuInput {
  name?: string;
  category?: string | null;
  selling_price?: number;
  price?: number;
  estimated_cost?: number | null;
  carry_days?: number;
  shelf_life?: number;
  capacity_max?: number;
  capacity?: number;
  batch_min?: number;
  demand_prior?: number | null;
  is_active?: boolean;
  photo_url?: string | null;
}

export function validateMenuInput(
  raw: unknown,
  options?: { partial?: boolean },
): ValidationResult<ValidatedMenuInput> {
  if (!isRecord(raw)) {
    return { ok: false, error: "Body request menu harus berupa objek JSON." };
  }

  const partial = options?.partial ?? false;
  const fieldErrors: Record<string, string> = {};
  const data: ValidatedMenuInput = {};

  if (!partial || raw.name !== undefined) {
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    if (name.length < 1) {
      fieldErrors.name = "Nama menu wajib diisi.";
    } else if (name.length > 80) {
      fieldErrors.name = "Nama menu maksimal 80 karakter.";
    } else {
      data.name = name;
    }
  }

  if (raw.category !== undefined) {
    if (raw.category === null || raw.category === "") {
      data.category = null;
    } else if (typeof raw.category === "string") {
      data.category = raw.category.trim().slice(0, 120) || null;
    } else {
      fieldErrors.category = "Kategori menu tidak valid.";
    }
  }

  const rawPrice = raw.selling_price ?? raw.price;
  if (!partial || rawPrice !== undefined) {
    const parsed = parseOptionalNumber(rawPrice);
    if (parsed === "invalid" || parsed === null || parsed < 0 || parsed > 100_000_000) {
      fieldErrors.selling_price = "Harga jual harus berupa angka 0 atau lebih.";
    } else {
      data.selling_price = Math.round(parsed);
      data.price = Math.round(parsed);
    }
  }

  const rawCost = raw.estimated_cost ?? raw.cost;
  if (rawCost !== undefined) {
    const parsed = parseOptionalNumber(rawCost);
    if (parsed === "invalid" || (parsed !== null && (parsed < 0 || parsed > 100_000_000))) {
      fieldErrors.estimated_cost = "Biaya per porsi harus berupa angka 0 atau lebih.";
    } else {
      data.estimated_cost = parsed === null ? null : Math.round(parsed);
    }
  }

  const rawCarry = raw.carry_days ?? raw.shelfLifeDays;
  if (rawCarry !== undefined) {
    const parsed = parseOptionalNumber(rawCarry);
    if (
      parsed === "invalid" ||
      parsed === null ||
      !Number.isInteger(parsed) ||
      parsed < 1 ||
      parsed > 30
    ) {
      fieldErrors.carry_days = "Batas simpan (hari) harus bilangan bulat 1 sampai 30.";
    } else {
      data.carry_days = parsed;
      if (raw.shelf_life === undefined) {
        data.shelf_life = parsed * 24;
      }
    }
  } else if (!partial) {
    data.carry_days = 1;
    if (raw.shelf_life === undefined) {
      data.shelf_life = 24;
    }
  }

  if (raw.shelf_life !== undefined) {
    const parsed = parseOptionalNumber(raw.shelf_life);
    if (parsed === "invalid" || parsed === null || parsed < 1 || parsed > 720) {
      fieldErrors.shelf_life = "Umur simpan (jam) harus antara 1 sampai 720.";
    } else {
      data.shelf_life = Math.round(parsed);
    }
  }

  const rawCap = raw.capacity_max ?? raw.capacity;
  if (rawCap !== undefined) {
    const parsed = parseOptionalNumber(rawCap);
    if (
      parsed === "invalid" ||
      parsed === null ||
      !Number.isInteger(parsed) ||
      parsed < 1 ||
      parsed > 99_999
    ) {
      fieldErrors.capacity_max = "Kapasitas harian harus bilangan bulat 1 sampai 99999.";
    } else {
      data.capacity_max = parsed;
      data.capacity = parsed;
    }
  } else if (!partial) {
    data.capacity_max = 100;
    data.capacity = 100;
  }

  const rawBatch = raw.batch_min ?? raw.minBatch;
  if (rawBatch !== undefined) {
    const parsed = parseOptionalNumber(rawBatch);
    if (
      parsed === "invalid" ||
      parsed === null ||
      !Number.isInteger(parsed) ||
      parsed < 1 ||
      parsed > 99_999
    ) {
      fieldErrors.batch_min = "Minimal sekali buat harus bilangan bulat 1 atau lebih.";
    } else {
      data.batch_min = parsed;
    }
  } else if (!partial) {
    data.batch_min = 5;
  }

  if (
    data.batch_min !== undefined &&
    data.capacity_max !== undefined &&
    data.batch_min > data.capacity_max
  ) {
    fieldErrors.batch_min = "Minimal sekali buat tidak boleh melebihi kapasitas harian.";
  }

  if (raw.demand_prior !== undefined) {
    const parsed = parseOptionalNumber(raw.demand_prior);
    if (parsed === "invalid" || (parsed !== null && (parsed < 0 || parsed > 99_999))) {
      fieldErrors.demand_prior = "Perkiraan permintaan awal tidak valid.";
    } else {
      data.demand_prior = parsed === null ? null : Math.round(parsed);
    }
  }

  const rawActive = raw.is_active ?? raw.active;
  if (rawActive !== undefined) {
    if (typeof rawActive !== "boolean") {
      fieldErrors.is_active = "Status aktif menu harus boolean.";
    } else {
      data.is_active = rawActive;
    }
  } else if (!partial) {
    data.is_active = true;
  }

  if (raw.photo_url !== undefined) {
    if (raw.photo_url === null || raw.photo_url === "") {
      data.photo_url = null;
    } else if (typeof raw.photo_url === "string") {
      data.photo_url = raw.photo_url.trim().slice(0, 500) || null;
    } else {
      fieldErrors.photo_url = "URL foto tidak valid.";
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: "Data menu tidak valid.",
      fieldErrors,
    };
  }

  if (partial && Object.keys(data).length === 0) {
    return {
      ok: false,
      error: "Minimal satu kolom menu harus diubah.",
    };
  }

  return { ok: true, data };
}

export interface DailyLogSaveRow {
  menu_id: string;
  opening_stock_qty: number;
  produced_qty: number;
  sold_qty: number;
  leftover_qty: number;
  kept_qty: number;
  removal_reason: RemovalReason;
  stockout: boolean;
  recommended_qty?: number | null;
  plan_snapshot?: Json | null;
  expected_version?: string | null;
  expected_inventory?: Json | null;
  expected_stock_version?: string | null;
}

export interface ValidatedSaveDailyLogsInput {
  businessId?: string;
  logDate: string;
  rows: DailyLogSaveRow[];
}

export function validateSaveDailyLogsInput(
  raw: unknown,
): ValidationResult<ValidatedSaveDailyLogsInput> {
  if (!isRecord(raw)) {
    return { ok: false, error: "Body request catatan harian harus berupa objek JSON." };
  }

  const logDate = raw.logDate ?? raw.log_date;
  if (!isIsoDate(logDate)) {
    return { ok: false, error: "Tanggal catatan (logDate) harus berformat YYYY-MM-DD." };
  }

  const rawBusinessId = raw.businessId ?? raw.business_id;
  if (rawBusinessId !== undefined && !isUuid(rawBusinessId)) {
    return { ok: false, error: "businessId tidak valid." };
  }

  if (!Array.isArray(raw.rows) || raw.rows.length < 1 || raw.rows.length > 50) {
    return { ok: false, error: "Isi antara 1 sampai 50 baris catatan menu." };
  }

  const seenMenus = new Set<string>();
  const rows: DailyLogSaveRow[] = [];

  for (let i = 0; i < raw.rows.length; i += 1) {
    const item = raw.rows[i];
    if (!isRecord(item)) {
      return { ok: false, error: `Baris catatan ke-${i + 1} tidak valid.` };
    }

    const menuId = item.menu_id ?? item.menuId;
    if (!isUuid(menuId)) {
      return { ok: false, error: `menu_id pada baris ke-${i + 1} tidak valid.` };
    }
    if (seenMenus.has(menuId)) {
      return { ok: false, error: "Menu duplikat ditemukan di dalam satu simpanan." };
    }
    seenMenus.add(menuId);

    const opening = parseStrictInteger(item.opening_stock_qty ?? item.openingStockQty);
    const produced = parseStrictInteger(item.produced_qty ?? item.producedQty);
    const sold = parseStrictInteger(item.sold_qty ?? item.soldQty);
    const leftover = parseStrictInteger(item.leftover_qty ?? item.leftoverQty);
    const kept = parseStrictInteger(item.kept_qty ?? item.keptQty);

    if (
      opening === null ||
      produced === null ||
      sold === null ||
      leftover === null ||
      kept === null
    ) {
      return {
        ok: false,
        error: `Jumlah pada baris ke-${i + 1} harus berupa bilangan bulat.`,
      };
    }

    if (
      opening < 0 ||
      produced < 0 ||
      sold < 0 ||
      leftover < 0 ||
      kept < 0 ||
      produced > 99_999 ||
      sold > 99_999 ||
      leftover > 99_999
    ) {
      return {
        ok: false,
        error: `Nilai stok/produksi/penjualan pada baris ke-${i + 1} di luar rentang 0-99999.`,
      };
    }

    if (opening + produced - sold !== leftover) {
      return {
        ok: false,
        error: `Baris ke-${i + 1}: stok awal + produksi - terjual harus sama dengan sisa.`,
      };
    }

    if (kept > leftover) {
      return {
        ok: false,
        error: `Baris ke-${i + 1}: jumlah disimpan tidak boleh melebihi sisa.`,
      };
    }

    const rawReason = item.removal_reason ?? item.usage ?? "other";
    const reason = mapRemovalReason(rawReason);
    if (!reason) {
      return {
        ok: false,
        error: `Penggunaan sisa pada baris ke-${i + 1} tidak valid.`,
      };
    }

    const row: DailyLogSaveRow = {
      menu_id: menuId,
      opening_stock_qty: opening,
      produced_qty: produced,
      sold_qty: sold,
      leftover_qty: leftover,
      kept_qty: kept,
      removal_reason: reason,
      stockout: Boolean(item.stockout),
    };

    if (item.recommended_qty !== undefined) {
      if (item.recommended_qty === null) {
        row.recommended_qty = null;
      } else {
        const rec = parseStrictInteger(item.recommended_qty);
        if (rec === null || rec < 0) {
          return { ok: false, error: `recommended_qty baris ke-${i + 1} tidak valid.` };
        }
        row.recommended_qty = rec;
      }
    }

    if (item.plan_snapshot !== undefined) {
      row.plan_snapshot = (item.plan_snapshot ?? null) as Json | null;
    }
    if (item.expected_version !== undefined) {
      row.expected_version =
        typeof item.expected_version === "string" ? item.expected_version : null;
    }
    if (item.expected_inventory !== undefined) {
      row.expected_inventory = (item.expected_inventory ?? null) as Json | null;
    }
    if (item.expected_stock_version !== undefined) {
      row.expected_stock_version =
        typeof item.expected_stock_version === "string"
          ? item.expected_stock_version
          : null;
    }

    rows.push(row);
  }

  return {
    ok: true,
    data: {
      businessId: rawBusinessId as string | undefined,
      logDate,
      rows,
    },
  };
}

export interface ValidatedDeleteDailyLogsInput {
  businessId?: string;
  logDate: string;
  rows: { menu_id: string; updated_at: string }[];
}

export function validateDeleteDailyLogsInput(
  raw: unknown,
): ValidationResult<ValidatedDeleteDailyLogsInput> {
  if (!isRecord(raw)) {
    return { ok: false, error: "Body request hapus catatan harus berupa objek JSON." };
  }

  const logDate = raw.logDate ?? raw.log_date;
  if (!isIsoDate(logDate)) {
    return { ok: false, error: "logDate harus berformat YYYY-MM-DD." };
  }

  const rawBusinessId = raw.businessId ?? raw.business_id;
  if (rawBusinessId !== undefined && !isUuid(rawBusinessId)) {
    return { ok: false, error: "businessId tidak valid." };
  }

  if (!Array.isArray(raw.rows) || raw.rows.length < 1 || raw.rows.length > 500) {
    return { ok: false, error: "Pilih 1 sampai 500 catatan yang akan dihapus." };
  }

  const seen = new Set<string>();
  const rows: { menu_id: string; updated_at: string }[] = [];

  for (let i = 0; i < raw.rows.length; i += 1) {
    const item = raw.rows[i];
    if (!isRecord(item)) {
      return { ok: false, error: `Baris hapus ke-${i + 1} tidak valid.` };
    }
    const menuId = item.menu_id ?? item.menuId;
    const updatedAt = item.updated_at ?? item.updatedAt;
    if (!isUuid(menuId) || typeof updatedAt !== "string" || updatedAt.trim() === "") {
      return {
        ok: false,
        error: `Baris hapus ke-${i + 1} wajib menyertakan menu_id valid dan updated_at.`,
      };
    }
    if (seen.has(menuId)) {
      return { ok: false, error: "Menu duplikat pada permintaan hapus catatan." };
    }
    seen.add(menuId);
    rows.push({ menu_id: menuId, updated_at: updatedAt.trim() });
  }

  return {
    ok: true,
    data: {
      businessId: rawBusinessId as string | undefined,
      logDate,
      rows,
    },
  };
}

export interface InventoryLotInput {
  id: string;
  qty: number;
  producedOn: string | null;
  sellThrough: string | null;
}

export interface ValidatedReviewInventoryInput {
  date: string;
  expected: Json | null;
  stockUpdatedAt: string | null;
  reason: RemovalReason;
  lots: InventoryLotInput[];
}

export function validateReviewInventoryInput(
  raw: unknown,
): ValidationResult<ValidatedReviewInventoryInput> {
  if (!isRecord(raw)) {
    return { ok: false, error: "Body request pemeriksaan stok harus berupa objek JSON." };
  }

  if (!isIsoDate(raw.date)) {
    return { ok: false, error: "Tanggal pemeriksaan stok (date) harus YYYY-MM-DD." };
  }

  const reason = mapRemovalReason(raw.reason ?? "waste");
  if (!reason) {
    return { ok: false, error: "Alasan penyesuaian stok tidak valid." };
  }

  if (!Array.isArray(raw.lots)) {
    return { ok: false, error: "Daftar lots stok harus berupa array." };
  }

  const seenIds = new Set<string>();
  const lots: InventoryLotInput[] = [];

  for (let i = 0; i < raw.lots.length; i += 1) {
    const item = raw.lots[i];
    if (!isRecord(item) || typeof item.id !== "string" || item.id.trim() === "") {
      return { ok: false, error: `Lot stok ke-${i + 1} wajib memiliki id.` };
    }
    const id = item.id.trim();
    if (seenIds.has(id)) {
      return { ok: false, error: "Lot stok duplikat tidak diperbolehkan." };
    }
    seenIds.add(id);

    const qty = parseStrictInteger(item.qty);
    if (qty === null || qty < 0 || qty > 99_999) {
      return { ok: false, error: `Jumlah stok lot ke-${i + 1} harus bilangan bulat 0-99999.` };
    }

    const producedOn = typeof item.producedOn === "string" ? item.producedOn : null;
    const sellThrough = typeof item.sellThrough === "string" ? item.sellThrough : null;

    if (qty > 0) {
      if (!isIsoDate(producedOn) || !isIsoDate(sellThrough)) {
        return {
          ok: false,
          error: `Lot stok ke-${i + 1} wajib menyertakan tanggal producedOn dan sellThrough valid.`,
        };
      }
      if (producedOn > raw.date || sellThrough < raw.date) {
        return {
          ok: false,
          error: `Lot stok ke-${i + 1} memiliki tanggal produksi/batas jual di luar tanggal hari ini.`,
        };
      }
    }

    lots.push({ id, qty, producedOn, sellThrough });
  }

  const stockUpdatedAt =
    typeof raw.stockUpdatedAt === "string" && raw.stockUpdatedAt.trim() !== ""
      ? raw.stockUpdatedAt.trim()
      : null;

  return {
    ok: true,
    data: {
      date: raw.date,
      expected: (raw.expected ?? null) as Json | null,
      stockUpdatedAt,
      reason,
      lots,
    },
  };
}

export function mapSupabaseRpcError(error: {
  code?: string;
  message?: string;
}): { status: number; message: string } {
  const code = error.code ?? "";
  const message = error.message?.trim() || "Gagal memproses permintaan database.";

  if (code === "42501") {
    return { status: 403, message };
  }
  if (code === "40001" || code === "23505") {
    return { status: 409, message };
  }
  if (code === "P0001" || code === "22P02" || code === "23503" || code === "23514") {
    return { status: 400, message };
  }
  return { status: 500, message };
}
