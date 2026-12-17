export type HasilPeriod = 7 | 14;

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
