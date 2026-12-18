import type {
  BerandaData,
  MenuFilter,
  PlanStockRow,
  PlanStockStatus,
  PlanStockTab,
  PortionDay,
  TodayTask,
} from "@/components/beranda/beranda-data";
import type { Tables } from "@/types/database";

const WEEKDAYS_LONG = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];
const WEEKDAYS_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];
const MONTHS_LONG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function getJakartaGreeting(ownerName: string): string {
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    hour12: false,
  }).format(new Date());
  const hour = Number.parseInt(hourStr, 10);
  const period =
    Number.isFinite(hour) && hour >= 11 && hour < 15
      ? "Selamat siang"
      : Number.isFinite(hour) && hour >= 15 && hour < 18
        ? "Selamat sore"
        : Number.isFinite(hour) && (hour >= 18 || hour < 4)
          ? "Selamat malam"
          : "Selamat pagi";
  return `${period}, ${ownerName}`;
}

interface InventoryLot {
  qty?: number;
  sellThrough?: string | null;
}

interface InventoryState {
  reviewedOn?: string | null;
  lots?: InventoryLot[];
}

export interface LiveDashboardInput {
  todayDate: string;
  ownerName: string;
  business: Tables<"businesses">;
  menus: Tables<"menus">[];
  dailyLogs: Tables<"daily_logs">[];
  forecasts: Tables<"forecasts">[];
  summary7d?: Record<string, unknown> | null;
  wasteFingerprint?: Record<string, unknown> | null;
  weather?: { summary: string; tempLabel: string; note: string } | null;
}

function parseIsoUtc(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

function addDaysIso(dateStr: string, deltaDays: number): string {
  const dt = parseIsoUtc(dateStr);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function formatLongIndonesianDate(dateStr: string): string {
  const dt = parseIsoUtc(dateStr);
  return `${WEEKDAYS_LONG[dt.getUTCDay()]}, ${dt.getUTCDate()} ${MONTHS_LONG[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
}

function formatShortDay(dateStr: string): { dateLabel: string; shortLabel: string } {
  const dt = parseIsoUtc(dateStr);
  const dayNum = dt.getUTCDate();
  const mon = MONTHS_SHORT[dt.getUTCMonth()];
  return {
    dateLabel: `${WEEKDAYS_SHORT[dt.getUTCDay()]}, ${dayNum} ${mon}`,
    shortLabel: `${dayNum} ${mon}`,
  };
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "MN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function parseInventoryState(raw: unknown): InventoryState | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  return raw as InventoryState;
}

function readNumericField(
  obj: Record<string, unknown> | null | undefined,
  key: string,
): number | null {
  if (!obj) return null;
  const val = obj[key];
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function buildDateWindow(endDate: string, count: number): string[] {
  const dates: string[] = [];
  for (let offset = -(count - 1); offset <= 0; offset += 1) {
    dates.push(addDaysIso(endDate, offset));
  }
  return dates;
}

function buildPortionSeries(
  dates: string[],
  logs: Tables<"daily_logs">[],
  forecasts: Tables<"forecasts">[],
  fallbackDailyPlan: number,
  menuIdFilter?: string,
): PortionDay[] {
  const soldByDate = new Map<string, number>();
  const recByDate = new Map<string, number>();

  for (const log of logs) {
    if (menuIdFilter && log.menu_id !== menuIdFilter) continue;
    const prev = soldByDate.get(log.log_date) ?? 0;
    soldByDate.set(log.log_date, prev + (log.sold_qty ?? log.portion_sold ?? 0));
    if (typeof log.recommended_qty === "number") {
      recByDate.set(
        log.log_date,
        (recByDate.get(log.log_date) ?? 0) + log.recommended_qty,
      );
    }
  }

  for (const fc of forecasts) {
    if (menuIdFilter && fc.menu_id !== menuIdFilter) continue;
    if (!recByDate.has(fc.forecast_date)) {
      recByDate.set(
        fc.forecast_date,
        (recByDate.get(fc.forecast_date) ?? 0) + fc.recommended_production,
      );
    }
  }

  return dates.map((dateStr, idx) => {
    const labels = formatShortDay(dateStr);
    const hasSold = soldByDate.has(dateStr);
    const suggested = recByDate.get(dateStr) ?? fallbackDailyPlan;
    return {
      id: `day-${dates.length}-${idx + 1}`,
      dateLabel: labels.dateLabel,
      shortLabel: labels.shortLabel,
      sold: hasSold ? (soldByDate.get(dateStr) ?? 0) : null,
      suggested: Math.max(0, Math.round(suggested)),
    };
  });
}

export function mapLiveDashboardToBerandaData(
  input: LiveDashboardInput,
): BerandaData {
  const activeMenus = input.menus.filter((m) => m.is_active);
  const yesterdayDate = addDaysIso(input.todayDate, -1);

  const todayForecastByMenu = new Map<string, Tables<"forecasts">>();
  const yesterdayForecastByMenu = new Map<string, Tables<"forecasts">>();
  for (const fc of input.forecasts) {
    if (fc.forecast_date === input.todayDate) {
      todayForecastByMenu.set(fc.menu_id, fc);
    } else if (fc.forecast_date === yesterdayDate) {
      yesterdayForecastByMenu.set(fc.menu_id, fc);
    }
  }

  const todayLogByMenu = new Map<string, Tables<"daily_logs">>();
  let yesterdayProducedTotal = 0;
  const yesterdayProducedByMenu = new Map<string, number>();
  for (const log of input.dailyLogs) {
    if (log.log_date === input.todayDate) {
      todayLogByMenu.set(log.menu_id, log);
    } else if (log.log_date === yesterdayDate) {
      const produced = log.produced_qty ?? log.portion_made ?? 0;
      yesterdayProducedTotal += produced;
      yesterdayProducedByMenu.set(
        log.menu_id,
        (yesterdayProducedByMenu.get(log.menu_id) ?? 0) + produced,
      );
    }
  }

  let planTodayTotal = 0;
  let stockCheckCount = 0;
  let sellableCount = 0;
  let expiredCount = 0;
  let menusWithCost = 0;

  const planStockRows: PlanStockRow[] = activeMenus.map((menu) => {
    const fc = todayForecastByMenu.get(menu.id);
    const logToday = todayLogByMenu.get(menu.id);
    const planQty = Math.max(
      0,
      Math.round(
        fc?.recommended_production ??
          menu.demand_prior ??
          menu.batch_min ??
          0,
      ),
    );
    planTodayTotal += planQty;

    if (typeof menu.estimated_cost === "number" && menu.estimated_cost > 0) {
      menusWithCost += 1;
    }

    const inv = parseInventoryState(menu.inventory);
    const lots = Array.isArray(inv?.lots) ? inv.lots : [];
    const hasExpiredLot = lots.some(
      (lot) =>
        (lot.qty ?? 0) > 0 &&
        typeof lot.sellThrough === "string" &&
        lot.sellThrough < input.todayDate,
    );
    const needsStockCheck =
      menu.opening_stock > 0 && inv?.reviewedOn !== input.todayDate;

    const tabs: PlanStockTab[] = ["today"];
    let status: PlanStockStatus = "Belum dicatat";

    if (hasExpiredLot) {
      status = "Lewat batas";
      tabs.push("expired");
      expiredCount += 1;
    } else if (needsStockCheck) {
      status = "Perlu diperiksa";
      tabs.push("check");
      stockCheckCount += 1;
    } else if (logToday || menu.opening_stock > 0) {
      status = "Layak jual";
      tabs.push("sellable");
      sellableCount += 1;
    } else {
      status = "Belum dicatat";
      tabs.push("sellable");
      sellableCount += 1;
    }

    const carryDays = Math.max(1, menu.carry_days ?? 1);
    const earliestSellThrough =
      lots
        .map((l) => l.sellThrough)
        .filter((d): d is string => typeof d === "string" && d.length === 10)
        .sort()[0] ?? addDaysIso(input.todayDate, carryDays - 1);

    return {
      id: menu.id,
      menu: menu.name,
      initials: getInitials(menu.name),
      planQty,
      madeQty: logToday ? (logToday.produced_qty ?? logToday.portion_made) : null,
      sellBy: formatShortDay(earliestSellThrough).shortLabel,
      status,
      tabs,
    };
  });

  const yesterdayPlanTotal =
    yesterdayProducedTotal > 0
      ? yesterdayProducedTotal
      : Array.from(yesterdayForecastByMenu.values()).reduce(
          (sum, fc) => sum + fc.recommended_production,
          0,
        );
  const planDelta = planTodayTotal - yesterdayPlanTotal;
  const planChip =
    yesterdayPlanTotal === 0
      ? `${activeMenus.length} menu aktif`
      : planDelta >= 0
        ? `+${planDelta} dari kemarin`
        : `${planDelta} dari kemarin`;

  const leftover7dVal =
    readNumericField(input.summary7d, "total_wasted") ??
    input.dailyLogs
      .filter((l) => l.log_date >= addDaysIso(input.todayDate, -6))
      .reduce((sum, l) => sum + (l.leftover_qty ?? 0), 0);

  const wasteReducedPct =
    readNumericField(input.summary7d, "waste_reduced_vs_prev_week_pct") ?? 0;
  const leftoverChip =
    wasteReducedPct > 0
      ? `-${Math.round(wasteReducedPct)}%`
      : wasteReducedPct < 0
        ? `+${Math.abs(Math.round(wasteReducedPct))}%`
        : "Stabil";

  const dates7 = buildDateWindow(input.todayDate, 7);
  const dates14 = buildDateWindow(input.todayDate, 14);
  const dates30 = buildDateWindow(input.todayDate, 30);

  const allSeries7 = buildPortionSeries(
    dates7,
    input.dailyLogs,
    input.forecasts,
    planTodayTotal,
  );
  const allSeries14 = buildPortionSeries(
    dates14,
    input.dailyLogs,
    input.forecasts,
    planTodayTotal,
  );
  const allSeries30 = buildPortionSeries(
    dates30,
    input.dailyLogs,
    input.forecasts,
    planTodayTotal,
  );

  const defaultInsight =
    typeof input.wasteFingerprint?.insight_text === "string" &&
    input.wasteFingerprint.insight_text.trim().length > 0
      ? input.wasteFingerprint.insight_text.trim()
      : activeMenus.length > 0
        ? "Catat produksi dan penjualan harian untuk mempertajam saran porsi."
        : "Tambahkan menu usaha pertamamu untuk mulai mendapatkan saran porsi.";

  const insights: Record<MenuFilter, string> = {
    "Semua menu": defaultInsight,
  };
  const series7d: Record<MenuFilter, PortionDay[]> = {
    "Semua menu": allSeries7,
  };
  const series14d: Record<MenuFilter, PortionDay[]> = {
    "Semua menu": allSeries14,
  };
  const series30d: Record<MenuFilter, PortionDay[]> = {
    "Semua menu": allSeries30,
  };
  const menuOptions: MenuFilter[] = ["Semua menu"];

  for (const menu of activeMenus) {
    const label = menu.name.trim();
    if (!label || label in series7d) continue;
    menuOptions.push(label);
    const menuPlan = Math.round(
      todayForecastByMenu.get(menu.id)?.recommended_production ??
        menu.demand_prior ??
        0,
    );
    insights[label] = `Pantauan 30 hari terakhir untuk ${label}.`;
    series7d[label] = buildPortionSeries(
      dates7,
      input.dailyLogs,
      input.forecasts,
      menuPlan,
      menu.id,
    );
    series14d[label] = buildPortionSeries(
      dates14,
      input.dailyLogs,
      input.forecasts,
      menuPlan,
      menu.id,
    );
    series30d[label] = buildPortionSeries(
      dates30,
      input.dailyLogs,
      input.forecasts,
      menuPlan,
      menu.id,
    );
  }

  const totalMenus = activeMenus.length;
  const loggedTodayCount = todayLogByMenu.size;
  const logPercent =
    totalMenus > 0 ? Math.round((loggedTodayCount / totalMenus) * 100) : 0;
  const costPercent =
    totalMenus > 0 ? Math.round((menusWithCost / totalMenus) * 100) : 0;
  const hasTodayPlan = todayForecastByMenu.size > 0;

  const tasks: TodayTask[] = [
    {
      id: "t1",
      title: "Catat hari ini",
      meta: `${loggedTodayCount}/${totalMenus} menu`,
      desc:
        totalMenus === 0
          ? "Tambahkan menu aktif terlebih dahulu"
          : `${loggedTodayCount} dari ${totalMenus} menu sudah dicatat`,
      percent: logPercent,
      href: "/catat",
      highlight: true,
    },
    {
      id: "t2",
      title: "Periksa stok",
      meta: stockCheckCount === 0 ? "Selesai" : `0/${stockCheckCount} stok`,
      desc:
        stockCheckCount === 0
          ? "Semua stok awal hari ini sudah diperiksa"
          : `${stockCheckCount} stok perlu diperiksa sebelum mencatat`,
      percent: stockCheckCount === 0 ? 100 : 0,
      href: "/stok",
    },
    {
      id: "t3",
      title: "Isi biaya per porsi",
      meta: `${menusWithCost}/${totalMenus} menu`,
      desc:
        totalMenus === 0
          ? "Belum ada menu terdaftar"
          : `${menusWithCost} dari ${totalMenus} menu sudah diisi`,
      percent: costPercent,
      href: "/usaha",
    },
    {
      id: "t4",
      title: "Lihat rencana besok",
      meta: hasTodayPlan ? "Siap" : "0/1 rencana",
      desc: hasTodayPlan
        ? "Rekomendasi produksi terbaru sudah tersedia"
        : "Siap setelah catatan hari ini disimpan",
      percent: hasTodayPlan ? 100 : 0,
      href: "/prediksi",
    },
  ];

  const primaryRow = planStockRows.reduce<PlanStockRow | undefined>(
    (best, row) => (!best || row.planQty > best.planQty ? row : best),
    undefined,
  );
  const otherMenus = planStockRows
    .filter((row) => row.id !== primaryRow?.id)
    .slice(0, 3)
    .map((row) => ({
      id: row.id,
      name: row.menu,
      portions: row.planQty,
      unit: "porsi",
      note:
        row.status === "Layak jual" ? "Stok masih layak jual" : "Siap diproduksi",
    }));
  const recordedDaysSet = new Set(input.dailyLogs.map((l) => l.log_date));
  let streakCursor = recordedDaysSet.has(input.todayDate)
    ? input.todayDate
    : yesterdayDate;
  let streakDays = 0;
  while (recordedDaysSet.has(streakCursor)) {
    streakDays += 1;
    streakCursor = addDaysIso(streakCursor, -1);
  }
  const yesterdayHeroQty = primaryRow
    ? (yesterdayForecastByMenu.get(primaryRow.id)?.recommended_production ??
      yesterdayProducedByMenu.get(primaryRow.id) ??
      0)
    : 0;
  const heroDelta = (primaryRow?.planQty ?? 0) - yesterdayHeroQty;
  const heroContext =
    primaryRow && yesterdayHeroQty > 0
      ? heroDelta < 0
        ? `${Math.abs(heroDelta)} porsi lebih sedikit dari kemarin`
        : heroDelta > 0
          ? `${heroDelta} porsi lebih banyak dari kemarin`
          : "Sama seperti kemarin"
      : "Rekomendasi awal hari ini";

  return {
    dateLabel: formatLongIndonesianDate(input.todayDate),
    greeting: getJakartaGreeting(input.ownerName),
    ownerName: input.ownerName,
    businessName: input.business.name,
    businessId: input.business.id,
    targetDate: input.todayDate,
    hasCurrentRecommendation: hasTodayPlan,
    weather: input.weather ?? {
      summary: "Cuaca belum diperhitungkan",
      tempLabel: "",
      note: "Prakiraan lokasi usaha belum tersedia",
    },
    streakDays,
    recordedDaysCount: recordedDaysSet.size,
    isExampleData: false,
    recommendationNotice:
      todayForecastByMenu.size > 0
        ? null
        : "Belum ada rekomendasi tersimpan hari ini. Angka memakai perkiraan awal menu, bukan hasil prediksi terbaru.",
    heroPlan: {
      menuName: primaryRow ? primaryRow.menu : "Menu utama",
      portions: primaryRow ? primaryRow.planQty : planTodayTotal,
      unit: "porsi",
      context: heroContext,
      otherMenus,
    },
    metrics: {
      planToday: {
        value: planTodayTotal,
        chip: planChip,
        compare:
          yesterdayPlanTotal > 0
            ? `Kemarin ${yesterdayPlanTotal}`
            : "Belum ada catatan kemarin",
      },
      leftover7d: {
        value: Math.max(0, Math.round(leftover7dVal)),
        chip: leftoverChip,
        compare: "7 hari terakhir",
      },
      stockCheck: {
        value: stockCheckCount,
        compare: `${sellableCount} stok layak jual`,
      },
    },
    chart: {
      menuOptions,
      insights,
      series7d,
      series14d,
      series30d,
    },
    planStockTabs: [
      { id: "today", label: "Hari ini", count: planStockRows.length },
      { id: "check", label: "Perlu diperiksa", count: stockCheckCount },
      { id: "sellable", label: "Layak jual", count: sellableCount },
      { id: "expired", label: "Lewat batas", count: expiredCount },
    ],
    planStockRows,
    tasks,
  };
}
