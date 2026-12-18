import { describe, expect, it } from "vitest";
import {
  mapRemovalReason,
  mapSupabaseRpcError,
  validateBusinessInput,
  validateDeleteDailyLogsInput,
  validateMenuInput,
  validateReviewInventoryInput,
  validateSaveDailyLogsInput,
} from "@/lib/data/validation";
import { mapLiveDashboardToBerandaData } from "@/lib/data/dashboard-mapper";
import { buildBerandaData } from "@/components/beranda/beranda-data";
import type { Tables } from "@/types/database";

const MENU_ID_1 = "11111111-1111-4111-8111-111111111111";
const MENU_ID_2 = "22222222-2222-4222-8222-222222222222";
const BIZ_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

describe("Business input validation", () => {
  it("validates onboarding business payload and applies Asia/Jakarta timezone default", () => {
    const res = validateBusinessInput({
      name: "  Warung D.ONYAM  ",
      category: "Makanan",
      address: "Surabaya, Jawa Timur",
      latitude: -7.2575,
      longitude: 112.7521,
      open_time: "08:00",
      close_time: "21:00",
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.name).toBe("Warung D.ONYAM");
      expect(res.data.timezone).toBe("Asia/Jakarta");
      expect(res.data.latitude).toBe(-7.2575);
      expect(res.data.longitude).toBe(112.7521);
    }
  });

  it("rejects short name, invalid coordinates, and malformed clock time", () => {
    expect(validateBusinessInput({ name: "A" }).ok).toBe(false);
    expect(
      validateBusinessInput({ name: "Warung Test", latitude: 120 }).ok,
    ).toBe(false);
    expect(
      validateBusinessInput({ name: "Warung Test", open_time: "25:99" }).ok,
    ).toBe(false);
  });

  it("supports partial updates for PATCH without requiring name", () => {
    const res = validateBusinessInput(
      { latitude: -7.7956, longitude: 110.3695 },
      { partial: true },
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.latitude).toBe(-7.7956);
      expect(res.data.name).toBeUndefined();
    }
  });
});

describe("Menu input validation", () => {
  it("accepts frontend alias keys from LOM-12 and syncs legacy DB price/capacity columns", () => {
    const res = validateMenuInput({
      name: "  Ayam Geprek  ",
      price: 18000,
      cost: 9000,
      shelfLifeDays: 2,
      capacity: 120,
      minBatch: 10,
      active: true,
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.name).toBe("Ayam Geprek");
      expect(res.data.selling_price).toBe(18000);
      expect(res.data.price).toBe(18000);
      expect(res.data.estimated_cost).toBe(9000);
      expect(res.data.carry_days).toBe(2);
      expect(res.data.shelf_life).toBe(48);
      expect(res.data.capacity_max).toBe(120);
      expect(res.data.capacity).toBe(120);
      expect(res.data.batch_min).toBe(10);
      expect(res.data.is_active).toBe(true);
    }
  });

  it("rejects batch_min exceeding capacity_max, negative prices, and out-of-range carry_days", () => {
    expect(
      validateMenuInput({
        name: "Es Teh",
        selling_price: -5000,
      }).ok,
    ).toBe(false);
    expect(
      validateMenuInput({
        name: "Es Teh",
        selling_price: 5000,
        capacity_max: 20,
        batch_min: 30,
      }).ok,
    ).toBe(false);
    expect(
      validateMenuInput({
        name: "Es Teh",
        selling_price: 5000,
        carry_days: 0,
      }).ok,
    ).toBe(false);
  });
});

describe("Daily log & inventory review validation", () => {
  it("maps Indonesian UI usage labels and native DB removal reasons", () => {
    expect(mapRemovalReason("dibuang")).toBe("waste");
    expect(mapRemovalReason("dibagikan")).toBe("donated");
    expect(mapRemovalReason("dipakai-sendiri")).toBe("personal");
    expect(mapRemovalReason("campuran")).toBe("other");
    expect(mapRemovalReason("waste")).toBe("waste");
    expect(mapRemovalReason("invalid-reason")).toBeNull();
  });

  it("validates balanced inventory-aware daily log rows", () => {
    const res = validateSaveDailyLogsInput({
      logDate: "2026-12-13",
      rows: [
        {
          menu_id: MENU_ID_1,
          opening_stock_qty: 5,
          produced_qty: 40,
          sold_qty: 38,
          leftover_qty: 7,
          kept_qty: 4,
          removal_reason: "dibuang",
          stockout: false,
        },
      ],
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.rows[0].removal_reason).toBe("waste");
      expect(res.data.rows[0].leftover_qty).toBe(7);
    }
  });

  it("rejects unbalanced stock equation, duplicate menus, or kept_qty > leftover_qty", () => {
    expect(
      validateSaveDailyLogsInput({
        logDate: "2026-12-13",
        rows: [
          {
            menu_id: MENU_ID_1,
            opening_stock_qty: 5,
            produced_qty: 40,
            sold_qty: 38,
            leftover_qty: 10, // wrong: 5 + 40 - 38 = 7
            kept_qty: 2,
            removal_reason: "waste",
          },
        ],
      }).ok,
    ).toBe(false);

    expect(
      validateSaveDailyLogsInput({
        logDate: "2026-12-13",
        rows: [
          {
            menu_id: MENU_ID_1,
            opening_stock_qty: 0,
            produced_qty: 20,
            sold_qty: 15,
            leftover_qty: 5,
            kept_qty: 6, // exceeds leftover
            removal_reason: "waste",
          },
        ],
      }).ok,
    ).toBe(false);

    expect(
      validateSaveDailyLogsInput({
        logDate: "2026-12-13",
        rows: [
          {
            menu_id: MENU_ID_1,
            opening_stock_qty: 0,
            produced_qty: 10,
            sold_qty: 10,
            leftover_qty: 0,
            kept_qty: 0,
            removal_reason: "other",
          },
          {
            menu_id: MENU_ID_1, // duplicate
            opening_stock_qty: 0,
            produced_qty: 10,
            sold_qty: 10,
            leftover_qty: 0,
            kept_qty: 0,
            removal_reason: "other",
          },
        ],
      }).ok,
    ).toBe(false);
  });

  it("validates delete daily logs and menu inventory review payloads", () => {
    const delOk = validateDeleteDailyLogsInput({
      logDate: "2026-12-13",
      rows: [{ menu_id: MENU_ID_1, updated_at: "2026-12-13T08:00:00.000Z" }],
    });
    expect(delOk.ok).toBe(true);

    const revOk = validateReviewInventoryInput({
      date: "2026-12-13",
      expected: null,
      stockUpdatedAt: "2026-12-12T10:00:00.000Z",
      reason: "dibuang",
      lots: [
        {
          id: "production:2026-12-12",
          qty: 4,
          producedOn: "2026-12-12",
          sellThrough: "2026-12-13",
        },
      ],
    });
    expect(revOk.ok).toBe(true);
    if (revOk.ok) {
      expect(revOk.data.reason).toBe("waste");
    }

    const revBad = validateReviewInventoryInput({
      date: "2026-12-13",
      expected: null,
      stockUpdatedAt: null,
      reason: "waste",
      lots: [
        {
          id: "lot-1",
          qty: 3,
          producedOn: "2026-12-15", // future date invalid
          sellThrough: "2026-12-16",
        },
      ],
    });
    expect(revBad.ok).toBe(false);
  });

  it("maps Postgres RPC error codes to proper HTTP statuses", () => {
    expect(mapSupabaseRpcError({ code: "42501", message: "Akses ditolak" }).status).toBe(403);
    expect(
      mapSupabaseRpcError({ code: "40001", message: "Catatan berubah" }).status,
    ).toBe(409);
    expect(
      mapSupabaseRpcError({ code: "P0001", message: "Produksi, terjual dan sisa tidak seimbang" }).status,
    ).toBe(400);
  });
});

describe("Live Supabase dashboard mapper", () => {
  it("transforms live business, menus, logs, and RPC summaries into BerandaData", () => {
    const data = mapLiveDashboardToBerandaData({
      todayDate: "2026-12-13",
      ownerName: "Fahmi",
      business: {
        id: BIZ_ID,
        name: "D.ONYAM Kitchen",
        owner_id: "user-1",
        category: "Makanan",
        address: "Surabaya",
        latitude: -7.2575,
        longitude: 112.7521,
        open_time: "08:00",
        close_time: "21:00",
        timezone: "Asia/Jakarta",
        usage_purpose: null,
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
      menus: [
        {
          id: MENU_ID_1,
          business_id: BIZ_ID,
          name: "Ayam Geprek",
          category: "Makanan",
          selling_price: 20000,
          price: 20000,
          estimated_cost: 9000,
          shelf_life: 24,
          carry_days: 2,
          batch_min: 10,
          capacity: 150,
          capacity_max: 150,
          demand_prior: 70,
          opening_stock: 6,
          inventory: {
            version: 1,
            reviewedOn: "2026-12-12",
            lots: [
              {
                id: "production:2026-12-12",
                qty: 6,
                producedOn: "2026-12-12",
                sellThrough: "2026-12-13",
              },
            ],
          },
          is_active: true,
          photo_url: null,
          stock_updated_at: "2026-12-12T12:00:00Z",
          created_at: "2026-12-01T00:00:00Z",
          updated_at: "2026-12-12T12:00:00Z",
        },
        {
          id: MENU_ID_2,
          business_id: BIZ_ID,
          name: "Es Teh",
          category: "Minuman",
          selling_price: 5000,
          price: 5000,
          estimated_cost: null,
          shelf_life: 12,
          carry_days: 1,
          batch_min: 10,
          capacity: 150,
          capacity_max: 150,
          demand_prior: 50,
          opening_stock: 0,
          inventory: null,
          is_active: true,
          photo_url: null,
          stock_updated_at: null,
          created_at: "2026-12-01T00:00:00Z",
          updated_at: "2026-12-01T00:00:00Z",
        },
      ],
      dailyLogs: [
        {
          id: "log-1",
          business_id: BIZ_ID,
          menu_id: MENU_ID_1,
          log_date: "2026-12-12",
          opening_stock_qty: 0,
          produced_qty: 60,
          sold_qty: 54,
          leftover_qty: 6,
          portion_made: 60,
          portion_sold: 54,
          portion_wasted: 6,
          kept_qty: 6,
          removed_qty: 0,
          removal_reason: "other",
          waste_reason: null,
          stockout: false,
          recommended_qty: 65,
          plan_snapshot: null,
          inventory_before: null,
          inventory_after: null,
          production_sell_through: "2026-12-13",
          created_at: "2026-12-12T12:00:00Z",
          updated_at: "2026-12-12T12:00:00Z",
        },
      ],
      forecasts: [
        {
          id: "fc-1",
          business_id: BIZ_ID,
          menu_id: MENU_ID_1,
          forecast_date: "2026-12-13",
          predicted_sales: 68,
          recommended_production: 72,
          min_production: 10,
          max_production: 150,
          uncertainty_lower: 62,
          uncertainty_upper: 80,
          waste_risk_percentage: 8,
          estimated_money_saved: 45000,
          model_metadata: null,
          created_at: "2026-12-13T00:00:00Z",
        },
      ],
      summary7d: {
        total_wasted: 14,
        waste_reduced_vs_prev_week_pct: 12.5,
      },
      wasteFingerprint: {
        insight_text: "Ayam Geprek menyumbang 60% dari total sisa makanan Anda.",
      },
    });

    expect(data.businessName).toBe("D.ONYAM Kitchen");
    expect(data.businessId).toBe(BIZ_ID);
    expect(data.targetDate).toBe("2026-12-13");
    expect(data.hasCurrentRecommendation).toBe(true);
    expect(data.ownerName).toBe("Fahmi");
    expect(data.metrics.planToday.value).toBe(122); // 72 forecast + 50 demand_prior
    expect(data.metrics.leftover7d.value).toBe(14);
    expect(data.metrics.stockCheck.value).toBe(1); // Ayam Geprek reviewedOn != todayDate
    expect(data.chart.series7d["Semua menu"]).toHaveLength(7);
    expect(data.chart.series14d["Semua menu"]).toHaveLength(14);
    expect(data.chart.series30d["Semua menu"]).toHaveLength(30);
    expect(data.chart.insights["Semua menu"]).toContain("Ayam Geprek");
    expect(data.planStockRows).toHaveLength(2);
    expect(data.tasks).toHaveLength(4);
    expect(data.streakDays).toBe(1);
    expect(data.recordedDaysCount).toBe(1);
    expect(data.isExampleData).toBe(false);
    expect(data.recommendationNotice).toBeNull();
    expect(data.heroPlan.menuName).toBe("Ayam Geprek");
    expect(data.heroPlan.portions).toBe(72);
    expect(data.heroPlan.context).toBe("12 porsi lebih banyak dari kemarin");
    expect(data.heroPlan.otherMenus).toHaveLength(1);
    expect(data.heroPlan.otherMenus[0]?.name).toBe("Es Teh");
    expect(data.heroPlan.otherMenus[0]?.portions).toBe(50);
    expect(data.weather.summary).toBe("Cuaca belum diperhitungkan");
  });

  it("handles brand-new empty business safely without NaN or undefined series", () => {
    const data = mapLiveDashboardToBerandaData({
      todayDate: "2026-12-13",
      ownerName: "Pemilik",
      business: {
        id: BIZ_ID,
        name: "Warung Baru",
        owner_id: "user-1",
        category: null,
        address: null,
        latitude: null,
        longitude: null,
        open_time: null,
        close_time: null,
        timezone: "Asia/Jakarta",
        usage_purpose: null,
        created_at: "2026-12-13T00:00:00Z",
        updated_at: "2026-12-13T00:00:00Z",
      },
      menus: [],
      dailyLogs: [],
      forecasts: [],
      summary7d: null,
      wasteFingerprint: null,
    });

    expect(data.businessName).toBe("Warung Baru");
    expect(data.metrics.planToday.value).toBe(0);
    expect(data.metrics.leftover7d.value).toBe(0);
    expect(data.chart.series7d["Semua menu"]).toHaveLength(7);
    expect(data.chart.menuOptions).toEqual(["Semua menu"]);
    expect(data.planStockRows).toHaveLength(0);
    expect(data.streakDays).toBe(0);
    expect(data.recordedDaysCount).toBe(0);
    expect(data.heroPlan.portions).toBe(0);
    expect(data.recommendationNotice).toContain(
      "Belum ada rekomendasi tersimpan hari ini",
    );
  });

  it("counts only consecutive recorded days and picks the largest plan as hero", () => {
    const baseMenu: Tables<"menus"> = {
      id: MENU_ID_1,
      business_id: BIZ_ID,
      name: "Ayam Geprek",
      category: "Makanan",
      selling_price: 20000,
      price: 20000,
      estimated_cost: 9000,
      shelf_life: 24,
      carry_days: 2,
      batch_min: 10,
      capacity: 150,
      capacity_max: 150,
      demand_prior: 40,
      opening_stock: 0,
      inventory: null,
      is_active: true,
      photo_url: null,
      stock_updated_at: null,
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-01T00:00:00Z",
    };
    const makeLog = (
      overrides: Partial<Tables<"daily_logs">>,
    ): Tables<"daily_logs"> => ({
      id: "log-x",
      business_id: BIZ_ID,
      menu_id: MENU_ID_1,
      log_date: "2026-12-12",
      opening_stock_qty: 0,
      produced_qty: 50,
      sold_qty: 45,
      leftover_qty: 5,
      portion_made: 50,
      portion_sold: 45,
      portion_wasted: 5,
      kept_qty: 5,
      removed_qty: 0,
      removal_reason: "other",
      waste_reason: null,
      stockout: false,
      recommended_qty: null,
      plan_snapshot: null,
      inventory_before: null,
      inventory_after: null,
      production_sell_through: "2026-12-13",
      created_at: "2026-12-12T12:00:00Z",
      updated_at: "2026-12-12T12:00:00Z",
      ...overrides,
    });

    const data = mapLiveDashboardToBerandaData({
      todayDate: "2026-12-13",
      ownerName: "Fahmi",
      business: {
        id: BIZ_ID,
        name: "D.ONYAM Kitchen",
        owner_id: "user-1",
        category: "Makanan",
        address: "Surabaya",
        latitude: -7.2575,
        longitude: 112.7521,
        open_time: "08:00",
        close_time: "21:00",
        timezone: "Asia/Jakarta",
        usage_purpose: null,
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
      menus: [
        baseMenu,
        {
          ...baseMenu,
          id: MENU_ID_2,
          name: "Es Teh",
          category: "Minuman",
          demand_prior: 90,
        },
      ],
      dailyLogs: [
        makeLog({ id: "log-1", log_date: "2026-12-10" }),
        makeLog({
          id: "log-2",
          log_date: "2026-12-12",
          produced_qty: 80,
          portion_made: 80,
        }),
        makeLog({
          id: "log-3",
          menu_id: MENU_ID_2,
          log_date: "2026-12-12",
          produced_qty: 80,
          portion_made: 80,
        }),
      ],
      forecasts: [
        {
          id: "fc-1",
          business_id: BIZ_ID,
          menu_id: MENU_ID_1,
          forecast_date: "2026-12-13",
          predicted_sales: 30,
          recommended_production: 30,
          min_production: 10,
          max_production: 150,
          uncertainty_lower: 20,
          uncertainty_upper: 40,
          waste_risk_percentage: 8,
          estimated_money_saved: 0,
          model_metadata: null,
          created_at: "2026-12-13T00:00:00Z",
        },
      ],
      summary7d: null,
      wasteFingerprint: null,
    });

    expect(data.recordedDaysCount).toBe(2);
    expect(data.streakDays).toBe(1);
    expect(data.heroPlan.menuName).toBe("Es Teh");
    expect(data.heroPlan.portions).toBe(90);
    expect(data.heroPlan.context).toBe("10 porsi lebih banyak dari kemarin");
    expect(data.heroPlan.otherMenus).toHaveLength(1);
    expect(data.heroPlan.otherMenus[0]?.name).toBe("Ayam Geprek");
  });

  it("labels fallback demo data as example data", () => {
    const data = buildBerandaData();
    expect(data.isExampleData).toBe(true);
    expect(data.recommendationNotice).toContain("Data contoh");
    expect(data.recordedDaysCount).toBe(28);
    expect(data.streakDays).toBe(3);
  });
});
