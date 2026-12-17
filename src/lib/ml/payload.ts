import {
  forecastRequestSchema,
  type ForecastRequest,
  type HistoricalLogInput,
  type MenuForecastInput,
  type WeatherRecord,
} from "@/lib/ml/schemas";
import type { Json, Tables } from "@/types/database";

interface InventoryLotLike {
  qty?: unknown;
  producedOn?: unknown;
  sellThrough?: unknown;
}

/**
 * Menghitung stok layak jual terkonfirmasi pada targetDate dari JSONB inventory
 * (mengikuti aturan inventory_lifecycle: producedOn <= targetDate <= sellThrough).
 */
export function computeUsableInventoryQty(
  menu: Pick<Tables<"menus">, "inventory" | "opening_stock">,
  targetDate: string,
): number {
  const state = menu.inventory as Record<string, Json | undefined> | null;
  if (state && typeof state === "object" && Array.isArray(state.lots)) {
    let total = 0;
    for (const rawLot of state.lots) {
      if (!rawLot || typeof rawLot !== "object") continue;
      const lot = rawLot as InventoryLotLike;
      const qty = typeof lot.qty === "number" ? Math.trunc(lot.qty) : 0;
      if (qty <= 0) continue;

      const producedOn =
        typeof lot.producedOn === "string" ? lot.producedOn : null;
      const sellThrough =
        typeof lot.sellThrough === "string" ? lot.sellThrough : null;

      // Hanya lot bertanggal & dalam batas jual yang mengurangi produksi targetDate.
      if (producedOn && sellThrough) {
        if (producedOn <= targetDate && sellThrough >= targetDate) {
          total += qty;
        }
      }
    }
    return Math.max(0, total);
  }

  return Math.max(0, Math.trunc(menu.opening_stock ?? 0));
}

function clampShelfLife(menu: Pick<Tables<"menus">, "carry_days" | "shelf_life">): number {
  const candidate = menu.carry_days ?? menu.shelf_life ?? 1;
  const num = Number(candidate);
  if (!Number.isFinite(num)) return 1.0;
  return Math.min(7.0, Math.max(0.5, num));
}

function normalizeHistoryForMenu(
  logs: ReadonlyArray<Tables<"daily_logs">>,
  menuId: string,
  targetDate: string,
): HistoricalLogInput[] {
  const byDate = new Map<string, HistoricalLogInput>();

  for (const row of logs) {
    if (row.menu_id !== menuId) continue;
    if (!row.log_date || row.log_date >= targetDate) continue;

    const opening = Math.max(0, Math.trunc(row.opening_stock_qty ?? 0));
    const produced = Math.max(0, Math.trunc(row.produced_qty ?? row.portion_made ?? 0));
    const available = opening + produced;
    const rawSold = Math.max(0, Math.trunc(row.sold_qty ?? row.portion_sold ?? 0));
    const sold = Math.min(available, rawSold);
    const rawLeftover = Math.max(
      0,
      Math.trunc(row.leftover_qty ?? row.portion_wasted ?? available - sold),
    );
    const leftover = Math.min(Math.max(0, available - sold), rawLeftover);

    byDate.set(row.log_date, {
      log_date: row.log_date,
      produced_qty: produced,
      sold_qty: sold,
      leftover_qty: leftover,
      stockout: Boolean(row.stockout),
      opening_stock_qty: opening,
    });
  }

  return Array.from(byDate.values())
    .sort((a, b) => a.log_date.localeCompare(b.log_date))
    .slice(-730);
}

export interface BuildRecommendPayloadParams {
  business: Tables<"businesses">;
  menus: ReadonlyArray<Tables<"menus">>;
  dailyLogs: ReadonlyArray<Tables<"daily_logs">>;
  targetDate: string;
  weather?: WeatherRecord | null;
}

/**
 * Merakit payload POST /forecast/recommend dari data Supabase secara murni
 * (read-only: tidak pernah memutasi daily_logs atau plan_snapshot tersimpan).
 */
export function buildRecommendPayload({
  business,
  menus,
  dailyLogs,
  targetDate,
  weather = null,
}: BuildRecommendPayloadParams): ForecastRequest {
  const activeMenus = menus.filter((m) => m.is_active).slice(0, 50);

  const menuInputs: MenuForecastInput[] = activeMenus.map((menu) => {
    const sellingPrice = Math.max(0, Number(menu.selling_price ?? menu.price ?? 0));
    const estimatedCost = Math.max(0, Number(menu.estimated_cost ?? 0));
    const batchMin = Math.max(1, Math.trunc(menu.batch_min ?? 1));
    const capacityMax = Math.max(
      batchMin,
      Math.trunc(menu.capacity_max ?? menu.capacity ?? 150),
    );

    return {
      menu_id: menu.id,
      name: menu.name,
      category: menu.category ?? null,
      selling_price: sellingPrice,
      estimated_cost: estimatedCost,
      shelf_life: clampShelfLife(menu),
      batch_min: batchMin,
      capacity_max: capacityMax,
      demand_prior:
        menu.demand_prior == null ? null : Math.max(0, Number(menu.demand_prior)),
      current_inventory_qty: computeUsableInventoryQty(menu, targetDate),
      stockout_cost: 0,
      waste_cost_per_unit: null,
      recent_history: normalizeHistoryForMenu(dailyLogs, menu.id, targetDate),
    };
  });

  const hasCoords =
    typeof business.latitude === "number" &&
    Number.isFinite(business.latitude) &&
    typeof business.longitude === "number" &&
    Number.isFinite(business.longitude);

  const payload: ForecastRequest = {
    business_id: business.id,
    target_date: targetDate,
    weather,
    latitude: hasCoords ? business.latitude : null,
    longitude: hasCoords ? business.longitude : null,
    menus: menuInputs,
  };

  return forecastRequestSchema.parse(payload);
}
