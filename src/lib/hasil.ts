import type { Tables } from "@/types/database";

export type HasilPeriod = 7 | 14;

export type HasilLiveMenu = Pick<
  Tables<"menus">,
  "id" | "name" | "estimated_cost"
>;

export type HasilLiveDailyLog = Pick<
  Tables<"daily_logs">,
  | "log_date"
  | "menu_id"
  | "opening_stock_qty"
  | "portion_made"
  | "portion_sold"
  | "portion_wasted"
  | "produced_qty"
  | "sold_qty"
  | "leftover_qty"
  | "kept_qty"
  | "removed_qty"
  | "removal_reason"
  | "stockout"
>;

export type HasilMenuCost = {
  id: string;
  name: string;
  unitCost: number;
  wastedPortions: number;
};

export type HasilDaySale = {
  id: string;
  label: string;
  sold: number | null;
  made: number | null;
  soldOutEarly: boolean;
};

export type HasilAchievement = {
  id: string;
  title: string;
  desc: string;
  unlocked: boolean;
};

export type HasilSnapshot = {
  period: HasilPeriod;
  currentComplete: boolean;
  previousComplete: boolean;
  recordedDays: number;
  totalDays: number;
  utilization: {
    shared: number;
    self: number;
    stored: number;
    wasted: number;
  };
  previousWasted: number;
  menuCosts: HasilMenuCost[];
  dailySales: HasilDaySale[];
  streakDays: number;
  achievements: HasilAchievement[];
};

export type PeriodComparison = {
  canCompare: boolean;
  currentWasted: number;
  previousWasted: number;
  deltaPortions: number;
  deltaPercent: number | null;
  reason?: string;
};

export type SalesSummary = {
  recordedDays: number;
  totalDays: number;
  missingDays: number;
  totalSold: number;
  averagePerRecordedDay: number | null;
  earlySellOutCount: number;
};

export function computeWastedCostEstimate(menus: HasilMenuCost[]): number {
  return menus.reduce((sum, menu) => {
    const cost =
      Number.isFinite(menu.unitCost) && menu.unitCost > 0 ? menu.unitCost : 0;
    const wasted =
      Number.isFinite(menu.wastedPortions) && menu.wastedPortions > 0
        ? menu.wastedPortions
        : 0;
    return sum + Math.round(cost * wasted);
  }, 0);
}

export function computePeriodComparison(
  snapshot: HasilSnapshot,
): PeriodComparison {
  const currentWasted = snapshot.utilization.wasted;
  const previousWasted = snapshot.previousWasted;

  if (!snapshot.currentComplete || !snapshot.previousComplete) {
    return {
      canCompare: false,
      currentWasted,
      previousWasted,
      deltaPortions: 0,
      deltaPercent: null,
      reason:
        "Perbandingan periode menunggu kedua periode memiliki catatan lengkap.",
    };
  }

  const deltaPortions = previousWasted - currentWasted;
  const deltaPercent =
    previousWasted > 0
      ? Math.round((deltaPortions / previousWasted) * 100)
      : null;

  return {
    canCompare: true,
    currentWasted,
    previousWasted,
    deltaPortions,
    deltaPercent,
  };
}

export function summarizeDailySales(days: HasilDaySale[]): SalesSummary {
  const recorded = days.filter((day) => day.sold !== null);
  const totalSold = recorded.reduce((sum, day) => sum + (day.sold ?? 0), 0);
  const recordedDays = recorded.length;
  const totalDays = days.length;

  return {
    recordedDays,
    totalDays,
    missingDays: totalDays - recordedDays,
    totalSold,
    averagePerRecordedDay:
      recordedDays > 0 ? Math.round(totalSold / recordedDays) : null,
    earlySellOutCount: recorded.filter((day) => day.soldOutEarly).length,
  };
}

export function formatRupiahId(value: number): string {
  return `Rp${Math.round(value).toLocaleString("id-ID")}`;
}

function dateWindow(endDate: string, days: number): string[] {
  const end = new Date(`${endDate}T00:00:00.000Z`);
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(end);
    date.setUTCDate(end.getUTCDate() - (days - index - 1));
    return date.toISOString().slice(0, 10);
  });
}

function logRemoved(log: HasilLiveDailyLog): number {
  return Math.max(
    0,
    log.removed_qty ?? log.leftover_qty - (log.kept_qty ?? 0),
  );
}

function logWasted(log: HasilLiveDailyLog): number {
  const reason = log.removal_reason?.toLowerCase();
  if (reason === "donated" || reason === "personal") return 0;
  if (log.removed_qty !== null) return Math.max(0, log.removed_qty);
  if (log.portion_wasted > 0) return log.portion_wasted;
  return logRemoved(log);
}

export function buildLiveHasilSnapshot(
  period: HasilPeriod,
  tradingDate: string,
  logs: HasilLiveDailyLog[],
  menus: HasilLiveMenu[],
): HasilSnapshot {
  const currentDates = dateWindow(tradingDate, period);
  const previousDates = dateWindow(
    new Date(
      new Date(`${tradingDate}T00:00:00.000Z`).getTime() -
        period * 86_400_000,
    )
      .toISOString()
      .slice(0, 10),
    period,
  );
  const byDate = new Map<string, HasilLiveDailyLog[]>();
  for (const log of logs) {
    const day = byDate.get(log.log_date) ?? [];
    day.push(log);
    byDate.set(log.log_date, day);
  }
  const currentLogs = currentDates.flatMap((date) => byDate.get(date) ?? []);
  const previousLogs = previousDates.flatMap((date) => byDate.get(date) ?? []);
  const recordedDays = currentDates.filter((date) => byDate.has(date)).length;
  const previousRecordedDays = previousDates.filter((date) =>
    byDate.has(date),
  ).length;
  const datesWithLogs = new Set(logs.map((log) => log.log_date));
  let streakDays = 0;
  const streakDate = new Date(`${tradingDate}T00:00:00.000Z`);
  while (datesWithLogs.has(streakDate.toISOString().slice(0, 10))) {
    streakDays += 1;
    streakDate.setUTCDate(streakDate.getUTCDate() - 1);
  }

  const utilization = currentLogs.reduce(
    (total, log) => {
      const reason = log.removal_reason?.toLowerCase();
      const removed = logRemoved(log);
      total.stored += Math.max(0, log.kept_qty ?? 0);
      if (reason === "donated") total.shared += removed;
      else if (reason === "personal") total.self += removed;
      else total.wasted += logWasted(log);
      return total;
    },
    { shared: 0, self: 0, stored: 0, wasted: 0 },
  );

  const dailySales = currentDates.map((date) => {
    const dayLogs = byDate.get(date) ?? [];
    const label = new Date(`${date}T00:00:00.000Z`).toLocaleDateString(
      "id-ID",
      { day: "numeric", month: "short", timeZone: "UTC" },
    );
    if (dayLogs.length === 0) {
      return { id: date, label, sold: null, made: null, soldOutEarly: false };
    }
    return {
      id: date,
      label,
      sold: dayLogs.reduce(
        (sum, log) => sum + (log.sold_qty ?? log.portion_sold),
        0,
      ),
      made: dayLogs.reduce(
        (sum, log) => sum + (log.produced_qty ?? log.portion_made),
        0,
      ),
      soldOutEarly: dayLogs.some((log) => log.stockout),
    };
  });
  const wastedByMenu = new Map<string, number>();
  for (const log of currentLogs) {
    wastedByMenu.set(
      log.menu_id,
      (wastedByMenu.get(log.menu_id) ?? 0) + logWasted(log),
    );
  }

  const consecutiveFullWeek = dateWindow(tradingDate, 7).every((date) =>
    datesWithLogs.has(date),
  );
  const allLeftoversAccounted =
    currentLogs.length > 0 &&
    currentLogs.every(
      (log) =>
        (log.kept_qty ?? 0) + logRemoved(log) === Math.max(0, log.leftover_qty),
    );

  return {
    period,
    currentComplete: recordedDays === period,
    previousComplete: previousRecordedDays === period,
    recordedDays,
    totalDays: period,
    utilization,
    previousWasted: previousLogs.reduce(
      (sum, log) => sum + logWasted(log),
      0,
    ),
    menuCosts: menus.map((menu) => ({
      id: menu.id,
      name: menu.name,
      unitCost: Math.max(0, menu.estimated_cost ?? 0),
      wastedPortions: wastedByMenu.get(menu.id) ?? 0,
    })),
    dailySales,
    streakDays,
    achievements: [
      {
        id: "streak-3",
        title: "3 hari konsisten",
        desc: "Mencatat produksi dan sisa 3 hari berturut-turut.",
        unlocked: streakDays >= 3,
      },
      {
        id: "sisa-tercatat",
        title: "Sisa terkelola",
        desc: "Semua sisa tercatat penggunaannya (dibagikan, disimpan, atau dipakai sendiri).",
        unlocked: allLeftoversAccounted,
      },
      {
        id: "lengkap-7",
        title: "Catatan 7 hari penuh",
        desc: "Seluruh hari dalam 1 minggu tercatat tanpa bolong.",
        unlocked: consecutiveFullWeek,
      },
    ],
  };
}

export const DEFAULT_MENU_COSTS: HasilMenuCost[] = [
  { id: "ayam-geprek", name: "Ayam Geprek", unitCost: 9500, wastedPortions: 5 },
  { id: "nasi-goreng", name: "Nasi Goreng", unitCost: 8500, wastedPortions: 4 },
  { id: "es-teh", name: "Es Teh", unitCost: 1500, wastedPortions: 6 },
];

export function buildDemoHasilSnapshot(period: HasilPeriod): HasilSnapshot {
  if (period === 7) {
    return {
      period: 7,
      currentComplete: true,
      previousComplete: true,
      recordedDays: 7,
      totalDays: 7,
      utilization: {
        shared: 14,
        self: 8,
        stored: 10,
        wasted: 15,
      },
      previousWasted: 22,
      menuCosts: DEFAULT_MENU_COSTS,
      dailySales: [
        { id: "h1", label: "30 Nov", sold: 58, made: 65, soldOutEarly: false },
        { id: "h2", label: "1 Des", sold: 52, made: 60, soldOutEarly: false },
        { id: "h3", label: "2 Des", sold: 68, made: 70, soldOutEarly: true },
        { id: "h4", label: "3 Des", sold: 64, made: 70, soldOutEarly: false },
        { id: "h5", label: "4 Des", sold: 75, made: 78, soldOutEarly: false },
        { id: "h6", label: "5 Des", sold: 82, made: 82, soldOutEarly: true },
        { id: "h7", label: "6 Des", sold: 79, made: 84, soldOutEarly: false },
      ],
      streakDays: 3,
      achievements: [
        {
          id: "streak-3",
          title: "3 hari konsisten",
          desc: "Mencatat produksi dan sisa 3 hari berturut-turut.",
          unlocked: true,
        },
        {
          id: "sisa-tercatat",
          title: "Sisa terkelola",
          desc: "Semua sisa tercatat penggunaannya (dibagikan, disimpan, atau dipakai sendiri).",
          unlocked: true,
        },
        {
          id: "lengkap-7",
          title: "Catatan 7 hari penuh",
          desc: "Seluruh hari dalam 1 minggu tercatat tanpa bolong.",
          unlocked: true,
        },
      ],
    };
  }

  return {
    period: 14,
    currentComplete: false,
    previousComplete: false,
    recordedDays: 13,
    totalDays: 14,
    utilization: {
      shared: 24,
      self: 15,
      stored: 19,
      wasted: 28,
    },
    previousWasted: 34,
    menuCosts: [
      {
        id: "ayam-geprek",
        name: "Ayam Geprek",
        unitCost: 9500,
        wastedPortions: 10,
      },
      {
        id: "nasi-goreng",
        name: "Nasi Goreng",
        unitCost: 8500,
        wastedPortions: 8,
      },
      { id: "es-teh", name: "Es Teh", unitCost: 1500, wastedPortions: 10 },
    ],
    dailySales: [
      { id: "w1", label: "23 Nov", sold: null, made: null, soldOutEarly: false },
      { id: "w2", label: "24 Nov", sold: 54, made: 60, soldOutEarly: false },
      { id: "w3", label: "25 Nov", sold: 50, made: 58, soldOutEarly: false },
      { id: "w4", label: "26 Nov", sold: 63, made: 68, soldOutEarly: false },
      { id: "w5", label: "27 Nov", sold: 60, made: 66, soldOutEarly: false },
      { id: "w6", label: "28 Nov", sold: 72, made: 76, soldOutEarly: true },
      { id: "w7", label: "29 Nov", sold: 74, made: 78, soldOutEarly: false },
      { id: "w8", label: "30 Nov", sold: 58, made: 65, soldOutEarly: false },
      { id: "w9", label: "1 Des", sold: 52, made: 60, soldOutEarly: false },
      { id: "w10", label: "2 Des", sold: 68, made: 70, soldOutEarly: true },
      { id: "w11", label: "3 Des", sold: 64, made: 70, soldOutEarly: false },
      { id: "w12", label: "4 Des", sold: 75, made: 78, soldOutEarly: false },
      { id: "w13", label: "5 Des", sold: 82, made: 82, soldOutEarly: true },
      { id: "w14", label: "6 Des", sold: 79, made: 84, soldOutEarly: false },
    ],
    streakDays: 3,
    achievements: [
      {
        id: "streak-3",
        title: "3 hari konsisten",
        desc: "Mencatat produksi dan sisa 3 hari berturut-turut.",
        unlocked: true,
      },
      {
        id: "sisa-tercatat",
        title: "Sisa terkelola",
        desc: "Semua sisa tercatat penggunaannya (dibagikan, disimpan, atau dipakai sendiri).",
        unlocked: true,
      },
      {
        id: "lengkap-7",
        title: "Catatan 7 hari penuh",
        desc: "Seluruh hari dalam 1 minggu tercatat tanpa bolong.",
        unlocked: true,
      },
    ],
  };
}
