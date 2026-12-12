export type BerandaPreorder = {
  id: string;
  name: string;
  note: string;
  qty: number;
  time: string;
  status: "DP" | "Menunggu" | "Lunas";
};

export type BerandaOrder = {
  code: string;
  time: string;
  menu: string;
  customer: string;
  type: string;
  payment: string;
  totalK: number;
};

export type BerandaRevenueDay = {
  day: string;
  short: string;
  valueK: number;
};

export type BerandaData = {
  dateLabel: string;
  tomorrowLabel: string;
  recommendation: {
    menu: string;
    qty: number;
    rangeMin: number;
    rangeMax: number;
    usualQty: number;
    status: string;
    reasons: string[];
    preorderCount: number;
  };
  weather: {
    location: string;
    dayLabel: string;
    condition: string;
    temperature: string;
    rainChance: number;
    note: string;
  };
  plan: { menu: string; qty: number }[];
  planTotal: number;
  kpis: {
    revenueK: number;
    revenueChange: number;
    orders: number;
    dineIn: number;
    online: number;
    bestSeller: { menu: string; qty: number; share: number };
    leftover: { qty: number; percent: number };
  };
  impact: {
    leftover: number;
    savedK: number;
    followed: number;
  };
  revenue: BerandaRevenueDay[];
  stock: {
    initial: number;
    sold: number;
    leftover: number;
    percent: number;
  };
  preorders: BerandaPreorder[];
  preorderTotal: number;
  recentOrders: BerandaOrder[];
};

/**
 * Demo account: Warung Bu Sari.
 *
 * Figures stay consistent across the dashboard (86 porsi, 188 plan,
 * 77 porsi saved, Rp142K, 92%). The shell reads as a normal app: today's
 * summary plus tomorrow's production plan. No thousands separators, using
 * the compact number style from the landing page.
 */
export function buildBerandaData(): BerandaData {
  const plan = [
    { menu: "Ayam Geprek", qty: 86 },
    { menu: "Nasi Goreng", qty: 42 },
    { menu: "Es Teh", qty: 60 },
  ];
  const planTotal = plan.reduce((total, item) => total + item.qty, 0);
  const stock = { initial: 88, sold: 79, leftover: 9 };

  return {
    dateLabel: "Minggu, 6 Desember",
    tomorrowLabel: "Senin, 7 Desember",
    recommendation: {
      menu: "Ayam Geprek",
      qty: 86,
      rangeMin: 82,
      rangeMax: 90,
      usualQty: 92,
      status: "Prediksi awal",
      reasons: [
        "Senin, hujan sore",
        "5 pre-order masuk",
        "Sisa hari ini 9 porsi",
      ],
      preorderCount: 5,
    },
    weather: {
      location: "Sleman, Yogyakarta",
      dayLabel: "Senin, 7 Desember",
      condition: "Hujan sore",
      temperature: "24–29°C",
      rainChance: 80,
      note: "+15% order online",
    },
    plan,
    planTotal,
    kpis: {
      revenueK: 1985,
      revenueChange: 12,
      orders: 34,
      dineIn: 18,
      online: 16,
      bestSeller: { menu: "Ayam Geprek", qty: 79, share: 42 },
      leftover: { qty: stock.leftover, percent: 10 },
    },
    impact: {
      leftover: 77,
      savedK: 142,
      followed: 92,
    },
    revenue: [
      { day: "Senin", short: "S", valueK: 1350 },
      { day: "Selasa", short: "S", valueK: 1280 },
      { day: "Rabu", short: "R", valueK: 1490 },
      { day: "Kamis", short: "K", valueK: 1440 },
      { day: "Jumat", short: "J", valueK: 1610 },
      { day: "Sabtu", short: "S", valueK: 1772 },
      { day: "Minggu", short: "M", valueK: 1985 },
    ],
    stock: {
      ...stock,
      percent: Math.round((stock.leftover / stock.initial) * 100),
    },
    preorders: [
      {
        id: "PO-01",
        name: "Ibu Sari",
        note: "Arisan",
        qty: 12,
        time: "11:30",
        status: "DP",
      },
      {
        id: "PO-02",
        name: "Mas Yoga",
        note: "Rapat kantor",
        qty: 20,
        time: "12:00",
        status: "Menunggu",
      },
      {
        id: "PO-03",
        name: "Pak Gunawan",
        note: "Bawa pulang",
        qty: 8,
        time: "17:00",
        status: "Lunas",
      },
    ],
    preorderTotal: 5,
    recentOrders: [
      {
        code: "PAS-034",
        time: "19:42",
        menu: "Ayam Geprek",
        customer: "Ibu Rina",
        type: "Makan di tempat",
        payment: "QRIS",
        totalK: 42,
      },
      {
        code: "PAS-033",
        time: "19:15",
        menu: "Nasi Goreng",
        customer: "Pak Budi",
        type: "Bawa pulang",
        payment: "Tunai",
        totalK: 28,
      },
      {
        code: "PAS-032",
        time: "18:58",
        menu: "Ayam Geprek + Es Teh",
        customer: "Mas Yoga",
        type: "Online",
        payment: "Transfer",
        totalK: 55,
      },
      {
        code: "PAS-031",
        time: "18:30",
        menu: "Es Teh",
        customer: "Bu Sari",
        type: "Makan di tempat",
        payment: "Tunai",
        totalK: 12,
      },
      {
        code: "PAS-030",
        time: "17:45",
        menu: "Paket Hemat",
        customer: "Pak Gunawan",
        type: "Pesanan besar",
        payment: "Transfer",
        totalK: 120,
      },
    ],
  };
}
