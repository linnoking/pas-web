export type PortionDay = {
  id: string;
  dateLabel: string;
  shortLabel: string;
  sold: number | null;
  suggested: number;
};

export type MenuFilter = "Semua menu" | "Ayam Geprek" | "Nasi Goreng" | "Es Teh";

export type PlanStockTab =
  | "today"
  | "check"
  | "sellable"
  | "expired";

export type PlanStockStatus =
  | "Layak jual"
  | "Perlu diperiksa"
  | "Lewat batas"
  | "Belum dicatat";

export type PlanStockRow = {
  id: string;
  menu: string;
  initials: string;
  planQty: number;
  madeQty: number | null;
  sellBy: string;
  status: PlanStockStatus;
  tabs: PlanStockTab[];
};

export type TodayTask = {
  id: string;
  title: string;
  meta: string;
  desc: string;
  percent: number;
  href: string;
  highlight?: boolean;
};

export type HeroMenuItem = {
  id: string;
  name: string;
  portions: number;
  unit: string;
  note: string;
};

export type BerandaData = {
  dateLabel: string;
  greeting: string;
  ownerName: string;
  businessName: string;
  weather: {
    summary: string;
    tempLabel: string;
    note: string;
  };
  streakDays: number;
  recordedDaysCount: number;
  businessId?: string | null;
  targetDate?: string;
  hasCurrentRecommendation?: boolean;
  isExampleData?: boolean;
  recommendationNotice?: string | null;
  heroPlan: {
    menuName: string;
    portions: number;
    unit: string;
    context: string;
    otherMenus: HeroMenuItem[];
  };
  metrics: {
    planToday: {
      value: number;
      chip: string;
      compare: string;
    };
    leftover7d: {
      value: number;
      chip: string;
      compare: string;
    };
    stockCheck: {
      value: number;
      compare: string;
    };
  };
  chart: {
    insights: Record<MenuFilter, string>;
    series7d: Record<MenuFilter, PortionDay[]>;
    series14d: Record<MenuFilter, PortionDay[]>;
    series30d: Record<MenuFilter, PortionDay[]>;
  };
  planStockTabs: {
    id: PlanStockTab;
    label: string;
    count: number;
  }[];
  planStockRows: PlanStockRow[];
  tasks: TodayTask[];
};

const SERIES_7D_ALL: PortionDay[] = [
  { id: "d1", dateLabel: "Sen, 30 Nov", shortLabel: "30 Nov", sold: 58, suggested: 65 },
  { id: "d2", dateLabel: "Sel, 1 Des", shortLabel: "1 Des", sold: 52, suggested: 60 },
  { id: "d3", dateLabel: "Rab, 2 Des", shortLabel: "2 Des", sold: 68, suggested: 72 },
  { id: "d4", dateLabel: "Kam, 3 Des", shortLabel: "3 Des", sold: 64, suggested: 70 },
  { id: "d5", dateLabel: "Jum, 4 Des", shortLabel: "4 Des", sold: 75, suggested: 80 },
  { id: "d6", dateLabel: "Sab, 5 Des", shortLabel: "5 Des", sold: 82, suggested: 86 },
  { id: "d7", dateLabel: "Min, 6 Des", shortLabel: "6 Des", sold: 79, suggested: 86 },
];

const SERIES_14D_ALL: PortionDay[] = [
  { id: "w1", dateLabel: "Min, 23 Nov", shortLabel: "23 Nov", sold: null, suggested: 70 },
  { id: "w2", dateLabel: "Sen, 24 Nov", shortLabel: "24 Nov", sold: 54, suggested: 60 },
  { id: "w3", dateLabel: "Sel, 25 Nov", shortLabel: "25 Nov", sold: 50, suggested: 58 },
  { id: "w4", dateLabel: "Rab, 26 Nov", shortLabel: "26 Nov", sold: 63, suggested: 68 },
  { id: "w5", dateLabel: "Kam, 27 Nov", shortLabel: "27 Nov", sold: 60, suggested: 66 },
  { id: "w6", dateLabel: "Jum, 28 Nov", shortLabel: "28 Nov", sold: 72, suggested: 76 },
  { id: "w7", dateLabel: "Sab, 29 Nov", shortLabel: "29 Nov", sold: 78, suggested: 84 },
  ...SERIES_7D_ALL,
];

const SERIES_30D_ALL: PortionDay[] = [
  { id: "m0", dateLabel: "Jum, 7 Nov", shortLabel: "7 Nov", sold: 36, suggested: 42 },
  { id: "m1", dateLabel: "Sab, 8 Nov", shortLabel: "8 Nov", sold: 32, suggested: 40 },
  { id: "m2", dateLabel: "Min, 9 Nov", shortLabel: "9 Nov", sold: 48, suggested: 55 },
  { id: "m3", dateLabel: "Sen, 10 Nov", shortLabel: "10 Nov", sold: 41, suggested: 45 },
  { id: "m4", dateLabel: "Sel, 11 Nov", shortLabel: "11 Nov", sold: 33, suggested: 40 },
  { id: "m5", dateLabel: "Rab, 12 Nov", shortLabel: "12 Nov", sold: 22, suggested: 30 },
  { id: "m6", dateLabel: "Kam, 13 Nov", shortLabel: "13 Nov", sold: 49, suggested: 55 },
  { id: "m7", dateLabel: "Jum, 14 Nov", shortLabel: "14 Nov", sold: 31, suggested: 40 },
  { id: "m8", dateLabel: "Sab, 15 Nov", shortLabel: "15 Nov", sold: 33, suggested: 40 },
  { id: "m9", dateLabel: "Min, 16 Nov", shortLabel: "16 Nov", sold: 69, suggested: 75 },
  { id: "m10", dateLabel: "Sen, 17 Nov", shortLabel: "17 Nov", sold: 42, suggested: 50 },
  { id: "m11", dateLabel: "Sel, 18 Nov", shortLabel: "18 Nov", sold: 49, suggested: 55 },
  { id: "m12", dateLabel: "Rab, 19 Nov", shortLabel: "19 Nov", sold: 31, suggested: 40 },
  { id: "m13", dateLabel: "Kam, 20 Nov", shortLabel: "20 Nov", sold: 78, suggested: 84 },
  { id: "m14", dateLabel: "Jum, 21 Nov", shortLabel: "21 Nov", sold: 89, suggested: 92 },
  { id: "m15", dateLabel: "Sab, 22 Nov", shortLabel: "22 Nov", sold: 32, suggested: 40 },
  ...SERIES_14D_ALL,
];

function scaleSeries(days: PortionDay[], factor: number): PortionDay[] {
  return days.map((day) => ({
    ...day,
    sold: day.sold === null ? null : Math.max(10, Math.round(day.sold * factor)),
    suggested: Math.max(12, Math.round(day.suggested * factor)),
  }));
}

export function buildBerandaData(): BerandaData {
  return {
    dateLabel: "Minggu, 6 Desember",
    greeting: "Selamat pagi, Bu Sari",
    ownerName: "Bu Sari",
    businessName: "Warung Bu Sari",
    weather: {
      summary: "Berawan",
      tempLabel: "27°C",
      note: "Kemungkinan hujan sore",
    },
    streakDays: 3,
    recordedDaysCount: 28,
    isExampleData: true,
    recommendationNotice:
      "Data contoh Warung Bu Sari. Catat penjualan usahamu untuk melihat saran berdasarkan datamu sendiri.",
    heroPlan: {
      menuName: "Ayam Geprek",
      portions: 86,
      unit: "porsi",
      context: "6 porsi lebih sedikit dari biasanya",
      otherMenus: [
        {
          id: "nasi-goreng",
          name: "Nasi Goreng",
          portions: 42,
          unit: "porsi",
          note: "Stabil seperti akhir pekan lalu",
        },
        {
          id: "es-teh",
          name: "Es Teh",
          portions: 60,
          unit: "porsi",
          note: "Dikurangi 6 porsi karena potensi hujan sore",
        },
        {
          id: "tempe-mendoan",
          name: "Tempe Mendoan",
          portions: 45,
          unit: "porsi",
          note: "Stok kemarin masih layak jual",
        },
      ],
    },
    metrics: {
      planToday: {
        value: 188,
        chip: "+12 dari kemarin",
        compare: "Kemarin 176",
      },
      leftover7d: {
        value: 41,
        chip: "−18%",
        compare: "Periode lalu 50",
      },
      stockCheck: {
        value: 2,
        compare: "5 stok layak jual",
      },
    },
    chart: {
      insights: {
        "Semua menu":
          "Saat hujan, sisa Es Teh cenderung naik. Coba kurangi 5 sampai 8 porsi.",
        "Ayam Geprek":
          "Menjelang akhir pekan, penjualan Ayam Geprek cenderung stabil di 80 sampai 88 porsi.",
        "Nasi Goreng":
          "Saat sore hujan, pesan antar Nasi Goreng cenderung naik 4 sampai 6 porsi.",
        "Es Teh":
          "Saat cuaca mendung atau hujan, sisa Es Teh cenderung naik. Kurangi 5 sampai 8 porsi.",
      },
      series7d: {
        "Semua menu": SERIES_7D_ALL,
        "Ayam Geprek": scaleSeries(SERIES_7D_ALL, 0.92),
        "Nasi Goreng": scaleSeries(SERIES_7D_ALL, 0.56),
        "Es Teh": scaleSeries(SERIES_7D_ALL, 0.72),
      },
      series14d: {
        "Semua menu": SERIES_14D_ALL,
        "Ayam Geprek": scaleSeries(SERIES_14D_ALL, 0.92),
        "Nasi Goreng": scaleSeries(SERIES_14D_ALL, 0.56),
        "Es Teh": scaleSeries(SERIES_14D_ALL, 0.72),
      },
      series30d: {
        "Semua menu": SERIES_30D_ALL,
        "Ayam Geprek": scaleSeries(SERIES_30D_ALL, 0.92),
        "Nasi Goreng": scaleSeries(SERIES_30D_ALL, 0.56),
        "Es Teh": scaleSeries(SERIES_30D_ALL, 0.72),
      },
    },
    planStockTabs: [
      { id: "today", label: "Hari ini", count: 3 },
      { id: "check", label: "Perlu diperiksa", count: 2 },
      { id: "sellable", label: "Layak jual", count: 5 },
      { id: "expired", label: "Lewat batas", count: 1 },
    ],
    planStockRows: [
      {
        id: "ayam-geprek",
        menu: "Ayam Geprek",
        initials: "AG",
        planQty: 86,
        madeQty: 86,
        sellBy: "7 Des",
        status: "Layak jual",
        tabs: ["today", "sellable"],
      },
      {
        id: "nasi-goreng",
        menu: "Nasi Goreng",
        initials: "NG",
        planQty: 42,
        madeQty: null,
        sellBy: "7 Des",
        status: "Belum dicatat",
        tabs: ["today", "sellable"],
      },
      {
        id: "es-teh",
        menu: "Es Teh",
        initials: "ET",
        planQty: 60,
        madeQty: 54,
        sellBy: "7 Des",
        status: "Perlu diperiksa",
        tabs: ["today", "check"],
      },
      {
        id: "ayam-bakar",
        menu: "Ayam Bakar",
        initials: "AB",
        planQty: 28,
        madeQty: 26,
        sellBy: "7 Des",
        status: "Perlu diperiksa",
        tabs: ["check"],
      },
      {
        id: "nasi-uduk",
        menu: "Nasi Uduk",
        initials: "NU",
        planQty: 30,
        madeQty: 30,
        sellBy: "8 Des",
        status: "Layak jual",
        tabs: ["sellable"],
      },
      {
        id: "tempe-mendoan",
        menu: "Tempe Mendoan",
        initials: "TM",
        planQty: 45,
        madeQty: 45,
        sellBy: "7 Des",
        status: "Layak jual",
        tabs: ["sellable"],
      },
      {
        id: "sambal-korek",
        menu: "Sambal Korek",
        initials: "SK",
        planQty: 20,
        madeQty: 20,
        sellBy: "9 Des",
        status: "Layak jual",
        tabs: ["sellable"],
      },
      {
        id: "kuah-soto",
        menu: "Kuah Soto",
        initials: "KS",
        planQty: 15,
        madeQty: 12,
        sellBy: "5 Des",
        status: "Lewat batas",
        tabs: ["expired"],
      },
    ],
    tasks: [
      {
        id: "t1",
        title: "Catat hari ini",
        meta: "3/5 menu",
        desc: "3 dari 5 menu sudah dicatat",
        percent: 60,
        href: "/order",
        highlight: true,
      },
      {
        id: "t2",
        title: "Periksa stok",
        meta: "0/2 stok",
        desc: "2 stok perlu diperiksa",
        percent: 0,
        href: "/stok",
      },
      {
        id: "t3",
        title: "Isi biaya per porsi",
        meta: "1/3 menu",
        desc: "1 dari 3 menu sudah diisi",
        percent: 33,
        href: "/pengaturan",
      },
      {
        id: "t4",
        title: "Lihat rencana besok",
        meta: "0/1 rencana",
        desc: "Siap setelah catatan hari ini disimpan",
        percent: 0,
        href: "/prediksi",
      },
    ],
  };
}
