export type DemoWeatherCategory = "cerah" | "ringan" | "deras";
export type DemoWeatherOption = DemoWeatherCategory | "unavailable";
export type DemoRemovalReason = "waste" | "donated" | "personal" | "other";

export interface DemoBusiness {
  id: string;
  name: string;
  category: string;
  location: string;
  latitude: number;
  longitude: number;
  timezone: string;
  openTime: string;
  closeTime: string;
  usagePurpose: string;
  isSyntheticDemo: true;
}

export interface DemoMenu {
  id: string;
  name: string;
  category: string;
  sellingPrice: number;
  estimatedCost: number;
  shelfLifeHours: number;
  carryDays: number;
  batchMin: number;
  capacityMax: number;
  demandPrior: number;
  openingStockQty: number;
  unit: string;
}

export interface DemoWeatherRecord {
  logDate: string;
  temperature: number | null;
  temperatureMin: number | null;
  temperatureMax: number | null;
  rainfallMm: number | null;
  rainLikelihood: number | null;
  weatherCondition: string;
  weatherCategory: DemoWeatherCategory | "berawan";
  source: "demo-open-meteo-cache" | "unavailable";
}

export interface DemoDailyLogRow {
  logDate: string;
  menuId: string;
  openingStockQty: number;
  producedQty: number;
  soldQty: number;
  leftoverQty: number;
  keptQty: number;
  removedQty: number;
  removalReason: DemoRemovalReason | null;
  stockout: boolean;
  recommendedQty: number;
  weatherCategory: DemoWeatherCategory;
}

export interface DemoKeyFactor {
  factor: string;
  label: string;
  impact: string;
  direction: "positive" | "negative" | "neutral";
  evidence: string;
}

export interface DemoMenuRecommendation {
  menuId: string;
  menuName: string;
  category: string;
  unit: string;
  openingStockQty: number;
  predictedSales: number;
  recommendedProduction: number;
  minProduction: number;
  maxProduction: number;
  scenarios: {
    cerah: number;
    ringan: number;
    deras: number;
  };
  keyFactors: DemoKeyFactor[];
  explanationText: string;
  source: "demo-fallback-cache";
  modelVersion: string;
}

export interface DemoSummaryMetrics {
  totalDays: number;
  totalLogs: number;
  totalProduced: number;
  totalSold: number;
  totalLeftover: number;
  totalWasted: number;
  totalDonatedOrPersonal: number;
  stockoutEvents: number;
  leftoverEvents: number;
  estimatedWasteCostIdr: number;
  streakDays: number;
  dataLabel: string;
}

export interface DemoHistoryBundle {
  asOfDate: string;
  days: number;
  weather: DemoWeatherRecord[];
  logs: DemoDailyLogRow[];
}

export interface DemoWorkspacePayload {
  business: DemoBusiness;
  asOfDate: string;
  menus: DemoMenu[];
  weather: DemoWeatherRecord;
  recommendations: DemoMenuRecommendation[];
  summary: DemoSummaryMetrics;
  recentLogsByMenu: Record<string, DemoDailyLogRow[]>;
  weatherCounts: Record<DemoWeatherCategory, number>;
  fallbackActive: true;
  source: "demo-fallback-cache";
  disclaimer: string;
}

export const DEMO_ANCHOR_DATE = "2026-12-10";
export const DEMO_BIZ_ID = "11111111-1111-4111-8111-111111111111";

export const DEMO_MENU_IDS = {
  geprek: "11111111-1111-4111-8111-111111111101",
  nasgor: "11111111-1111-4111-8111-111111111102",
  esteh: "11111111-1111-4111-8111-111111111103",
  miegor: "11111111-1111-4111-8111-111111111104",
  sayur: "11111111-1111-4111-8111-111111111105",
} as const;

export const DEMO_BUSINESS: DemoBusiness = {
  id: DEMO_BIZ_ID,
  name: "Warung Bu Sari",
  category: "Makanan",
  location: "Jakarta Selatan",
  latitude: -6.2615,
  longitude: 106.8106,
  timezone: "Asia/Jakarta",
  openTime: "08:00",
  closeTime: "20:00",
  usagePurpose: "Efisiensi produksi harian dan pencegahan makanan sisa",
  isSyntheticDemo: true,
};

export const DEMO_MENUS: DemoMenu[] = [
  {
    id: DEMO_MENU_IDS.geprek,
    name: "Ayam Geprek",
    category: "Makanan",
    sellingPrice: 20000,
    estimatedCost: 9000,
    shelfLifeHours: 6,
    carryDays: 1,
    batchMin: 10,
    capacityMax: 150,
    demandPrior: 85,
    openingStockQty: 0,
    unit: "porsi",
  },
  {
    id: DEMO_MENU_IDS.nasgor,
    name: "Nasi Goreng",
    category: "Makanan",
    sellingPrice: 18000,
    estimatedCost: 7000,
    shelfLifeHours: 4,
    carryDays: 1,
    batchMin: 5,
    capacityMax: 100,
    demandPrior: 42,
    openingStockQty: 0,
    unit: "porsi",
  },
  {
    id: DEMO_MENU_IDS.esteh,
    name: "Es Teh",
    category: "Minuman",
    sellingPrice: 5000,
    estimatedCost: 1500,
    shelfLifeHours: 2,
    carryDays: 1,
    batchMin: 10,
    capacityMax: 200,
    demandPrior: 60,
    openingStockQty: 0,
    unit: "porsi",
  },
  {
    id: DEMO_MENU_IDS.miegor,
    name: "Mie Goreng",
    category: "Makanan",
    sellingPrice: 15000,
    estimatedCost: 6000,
    shelfLifeHours: 4,
    carryDays: 1,
    batchMin: 5,
    capacityMax: 80,
    demandPrior: 35,
    openingStockQty: 0,
    unit: "porsi",
  },
  {
    id: DEMO_MENU_IDS.sayur,
    name: "Sayur",
    category: "Makanan",
    sellingPrice: 8000,
    estimatedCost: 3000,
    shelfLifeHours: 3,
    carryDays: 1,
    batchMin: 5,
    capacityMax: 60,
    demandPrior: 25,
    openingStockQty: 0,
    unit: "porsi",
  },
];

const WEEKDAY_NAMES_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

const HEURISTIC_WEATHER_MULTIPLIER: Record<DemoWeatherOption, number> = {
  cerah: 1.05,
  ringan: 0.92,
  deras: 0.8,
  unavailable: 1.0,
};

const historyCache = new Map<string, DemoHistoryBundle>();
const workspaceCache = new Map<string, DemoWorkspacePayload>();

function parseIsoDateUtc(isoDate: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    throw new Error(`Invalid ISO date format: ${isoDate}. Expected YYYY-MM-DD.`);
  }
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function addDaysUtc(base: Date, deltaDays: number): Date {
  return new Date(base.getTime() + deltaDays * 86400000);
}

function formatIsoDateUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function weatherForOffset(
  logDate: string,
  dayOffset: number,
): DemoWeatherRecord {
  if (dayOffset % 7 === 3 || dayOffset % 11 === 0) {
    return {
      logDate,
      temperature: 25.5,
      temperatureMin: 23.4,
      temperatureMax: 27.6,
      rainfallMm: 34.2,
      rainLikelihood: 85,
      weatherCondition: "Hujan Deras",
      weatherCategory: "deras",
      source: "demo-open-meteo-cache",
    };
  }
  if (dayOffset % 4 === 1) {
    return {
      logDate,
      temperature: 28.0,
      temperatureMin: 25.2,
      temperatureMax: 30.1,
      rainfallMm: 8.5,
      rainLikelihood: 60,
      weatherCondition: "Hujan Ringan Sore",
      weatherCategory: "ringan",
      source: "demo-open-meteo-cache",
    };
  }
  return {
    logDate,
    temperature: 32.0,
    temperatureMin: 27.1,
    temperatureMax: 33.8,
    rainfallMm: 0,
    rainLikelihood: 15,
    weatherCondition: "Cerah Berawan",
    weatherCategory: "cerah",
    source: "demo-open-meteo-cache",
  };
}

function weatherRecordForOption(
  targetDate: string,
  option: DemoWeatherOption,
): DemoWeatherRecord {
  if (option === "unavailable") {
    return {
      logDate: targetDate,
      temperature: null,
      temperatureMin: null,
      temperatureMax: null,
      rainfallMm: null,
      rainLikelihood: null,
      weatherCondition: "Cuaca belum diperhitungkan",
      weatherCategory: "berawan",
      source: "unavailable",
    };
  }
  if (option === "deras") {
    return {
      logDate: targetDate,
      temperature: 25.5,
      temperatureMin: 23.4,
      temperatureMax: 27.6,
      rainfallMm: 34.2,
      rainLikelihood: 85,
      weatherCondition: "Hujan Deras",
      weatherCategory: "deras",
      source: "demo-open-meteo-cache",
    };
  }
  if (option === "ringan") {
    return {
      logDate: targetDate,
      temperature: 28.0,
      temperatureMin: 25.2,
      temperatureMax: 30.1,
      rainfallMm: 8.5,
      rainLikelihood: 60,
      weatherCondition: "Hujan Ringan Sore",
      weatherCategory: "ringan",
      source: "demo-open-meteo-cache",
    };
  }
  return {
    logDate: targetDate,
    temperature: 32.0,
    temperatureMin: 27.1,
    temperatureMax: 33.8,
    rainfallMm: 0,
    rainLikelihood: 15,
    weatherCondition: "Cerah Berawan",
    weatherCategory: "cerah",
    source: "demo-open-meteo-cache",
  };
}

function clampToBatch(raw: number, batchMin: number, capacityMax: number): number {
  const nonNegative = Math.max(0, raw);
  const rounded = Math.round(nonNegative / batchMin) * batchMin;
  const maxBatch = Math.floor(capacityMax / batchMin) * batchMin;
  return Math.min(maxBatch, Math.max(0, rounded));
}

function menuPlannedQty(
  menu: DemoMenu,
  date: Date,
  weatherCategory: DemoWeatherCategory,
): number {
  const dow = date.getUTCDay();
  const dom = date.getUTCDate();
  const weekendMult = dow === 0 || dow === 5 || dow === 6 ? 1.25 : 1.0;
  const paydayMult = dom <= 5 || dom >= 25 ? 1.15 : 1.0;
  const rainMult =
    weatherCategory === "deras"
      ? 0.75
      : weatherCategory === "ringan"
        ? 0.9
        : 1.05;

  let raw: number;
  if (menu.id === DEMO_MENU_IDS.esteh) {
    const esTehWeather =
      weatherCategory === "deras"
        ? 0.6
        : weatherCategory === "ringan"
          ? 0.85
          : 1.2;
    raw = menu.demandPrior * weekendMult * esTehWeather;
  } else if (menu.id === DEMO_MENU_IDS.miegor) {
    raw = menu.demandPrior * weekendMult * paydayMult;
  } else if (menu.id === DEMO_MENU_IDS.sayur) {
    const sayurWeather = weatherCategory === "deras" ? 0.8 : 1.05;
    raw = menu.demandPrior * weekendMult * sayurWeather;
  } else {
    raw = menu.demandPrior * weekendMult * paydayMult * rainMult;
  }

  return clampToBatch(raw, menu.batchMin, menu.capacityMax);
}

function soldRateForMenu(
  menu: DemoMenu,
  dayOffset: number,
  isPeakSurge: boolean,
): number {
  if (isPeakSurge) {
    return 1.0;
  }
  if (menu.id === DEMO_MENU_IDS.geprek) {
    return 0.92 + (((dayOffset * 17 + 5) % 9) - 4) / 100;
  }
  if (menu.id === DEMO_MENU_IDS.nasgor) {
    return 0.94 + (((dayOffset * 13 + 3) % 7) - 3) / 100;
  }
  if (menu.id === DEMO_MENU_IDS.esteh) {
    return 0.95;
  }
  if (menu.id === DEMO_MENU_IDS.miegor) {
    return 0.93;
  }
  return 0.9;
}

function removalReasonForOffset(dayOffset: number, menuIndex: number): DemoRemovalReason {
  const bucket = (dayOffset + menuIndex * 3) % 10;
  if (bucket <= 5) return "waste";
  if (bucket <= 7) return "donated";
  if (bucket === 8) return "personal";
  return "other";
}

export function generateWarungBuSariHistory(
  asOfDate: string = DEMO_ANCHOR_DATE,
  days: number = 180,
): DemoHistoryBundle {
  const cacheKey = `${asOfDate}:${days}`;
  const cached = historyCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const endDate = parseIsoDateUtc(asOfDate);
  // 180 historical days ending yesterday (asOfDate - 1) so asOfDate is the planning target.
  const startDate = addDaysUtc(endDate, -days);
  const weather: DemoWeatherRecord[] = [];
  const logs: DemoDailyLogRow[] = [];

  for (let offset = 0; offset < days; offset += 1) {
    const currentDate = addDaysUtc(startDate, offset);
    const iso = formatIsoDateUtc(currentDate);
    const dow = currentDate.getUTCDay();
    const dom = currentDate.getUTCDate();
    const dayWeather = weatherForOffset(iso, offset);
    const cat = dayWeather.weatherCategory as DemoWeatherCategory;
    weather.push(dayWeather);

    DEMO_MENUS.forEach((menu, menuIndex) => {
      const rec = menuPlannedQty(menu, currentDate, cat);
      const openingStockQty = 0;
      const producedQty = rec;
      const isPeakSurge =
        cat === "cerah" &&
        (dow === 5 || dow === 6 || dow === 0) &&
        (dom <= 5 || dom >= 25) &&
        (offset + menuIndex) % 3 === 0;

      const rate = soldRateForMenu(menu, offset, isPeakSurge);
      const soldQty = Math.min(
        openingStockQty + producedQty,
        Math.max(0, Math.round(producedQty * rate)),
      );
      const leftoverQty = Math.max(0, openingStockQty + producedQty - soldQty);
      const stockout = leftoverQty === 0 && producedQty > 0;
      const keptQty = 0;
      const removedQty = leftoverQty;
      const removalReason =
        leftoverQty > 0 ? removalReasonForOffset(offset, menuIndex) : null;

      logs.push({
        logDate: iso,
        menuId: menu.id,
        openingStockQty,
        producedQty,
        soldQty,
        leftoverQty,
        keptQty,
        removedQty,
        removalReason,
        stockout,
        recommendedQty: rec,
        weatherCategory: cat,
      });
    });
  }

  const bundle: DemoHistoryBundle = { asOfDate, days, weather, logs };
  historyCache.set(cacheKey, bundle);
  return bundle;
}

export function buildDemoRecommendations(
  asOfDate: string = DEMO_ANCHOR_DATE,
  weatherOverride?: DemoWeatherOption,
): {
  weather: DemoWeatherRecord;
  recommendations: DemoMenuRecommendation[];
} {
  const history = generateWarungBuSariHistory(asOfDate, 180);
  const targetDate = parseIsoDateUtc(asOfDate);
  const targetDow = targetDate.getUTCDay();
  const targetDayName = WEEKDAY_NAMES_ID[targetDow];

  const activeOption: DemoWeatherOption =
    weatherOverride ??
    ((weatherForOffset(asOfDate, 180).weatherCategory as DemoWeatherCategory) ||
      "ringan");
  const activeWeather = weatherRecordForOption(asOfDate, activeOption);
  const weatherMult = HEURISTIC_WEATHER_MULTIPLIER[activeOption];

  const recommendations: DemoMenuRecommendation[] = DEMO_MENUS.map((menu) => {
    const menuLogs = history.logs.filter((row) => row.menuId === menu.id);
    const recent14 = menuLogs.slice(-14);
    const sameWeekday = menuLogs
      .filter((row) => parseIsoDateUtc(row.logDate).getUTCDay() === targetDow)
      .slice(-4);
    const recentStockouts = recent14.filter((row) => row.stockout).length;
    const yesterday = menuLogs[menuLogs.length - 1];

    const recentMean =
      recent14.reduce((sum, row) => sum + row.soldQty, 0) /
      Math.max(1, recent14.length);
    const sameWeekdayMean =
      sameWeekday.reduce((sum, row) => sum + row.soldQty, 0) /
      Math.max(1, sameWeekday.length);

    const baseDemand = recentMean * 0.55 + sameWeekdayMean * 0.45;
    const stockoutBump = recentStockouts > 0 ? 1.03 : 1.0;
    const adjustedDemand = baseDemand * stockoutBump * weatherMult;
    const predictedSales = Math.max(1, Math.round(adjustedDemand));

    const computeScenario = (opt: DemoWeatherCategory): number => {
      const scenarioDemand =
        baseDemand * stockoutBump * HEURISTIC_WEATHER_MULTIPLIER[opt];
      const netNeeded = Math.max(0, scenarioDemand - menu.openingStockQty);
      return clampToBatch(netNeeded, menu.batchMin, menu.capacityMax);
    };

    const scenarios = {
      cerah: computeScenario("cerah"),
      ringan: computeScenario("ringan"),
      deras: computeScenario("deras"),
    };

    const netNeeded = Math.max(0, adjustedDemand - menu.openingStockQty);
    const recommendedProduction = clampToBatch(
      netNeeded,
      menu.batchMin,
      menu.capacityMax,
    );
    const minProduction = clampToBatch(
      netNeeded * 0.9,
      menu.batchMin,
      menu.capacityMax,
    );
    const maxProduction = clampToBatch(
      netNeeded * 1.1,
      menu.batchMin,
      menu.capacityMax,
    );

    const weekdayDeltaPct = Math.round(
      ((sameWeekdayMean - recentMean) / Math.max(1, recentMean)) * 100,
    );
    const keyFactors: DemoKeyFactor[] = [
      {
        factor: "same_weekday",
        label: `Pola hari ${targetDayName}`,
        impact:
          weekdayDeltaPct >= 0
            ? `+${weekdayDeltaPct}%`
            : `${weekdayDeltaPct}%`,
        direction:
          weekdayDeltaPct > 2
            ? "positive"
            : weekdayDeltaPct < -2
              ? "negative"
              : "neutral",
        evidence: `Rata-rata ${Math.round(sameWeekdayMean)} porsi terjual di 4 hari ${targetDayName} terakhir (14 hari terakhir rata-rata ${Math.round(recentMean)}).`,
      },
      activeOption === "unavailable"
        ? {
            factor: "weather_unavailable",
            label: "Cuaca belum diperhitungkan",
            impact: "0%",
            direction: "neutral",
            evidence:
              "Prakiraan cuaca belum tersedia sehingga tidak ada penyesuaian cuaca.",
          }
        : {
            factor: "weather_heuristic",
            label: activeWeather.weatherCondition,
            impact:
              activeOption === "cerah"
                ? "+5%"
                : activeOption === "ringan"
                  ? "-8%"
                  : "-20%",
            direction: activeOption === "cerah" ? "positive" : "negative",
            evidence: `Penyesuaian heuristik demo untuk kategori ${activeOption} (bukan hubungan sebab-akibat tervalidasi).`,
          },
    ];

    if (yesterday && yesterday.leftoverQty > 0) {
      keyFactors.push({
        factor: "yesterday_leftover",
        label: "Catatan sisa kemarin",
        impact: `${yesterday.leftoverQty} sisa`,
        direction: "neutral",
        evidence: `Kemarin (${yesterday.logDate}) dibuat ${yesterday.producedQty}, terjual ${yesterday.soldQty}, sisa ${yesterday.leftoverQty}.`,
      });
    } else if (recentStockouts > 0) {
      keyFactors.push({
        factor: "recent_stockout",
        label: "Pernah habis dalam 14 hari terakhir",
        impact: `${recentStockouts}x habis`,
        direction: "positive",
        evidence: `Tercatat ${recentStockouts} kejadian kehabisan stok pada 14 hari terakhir.`,
      });
    }

    const weatherPhrase =
      activeOption === "unavailable"
        ? "cuaca belum diperhitungkan"
        : `kondisi ${activeWeather.weatherCondition.toLowerCase()}`;

    const explanationText = `Saran produksi tambahan ${recommendedProduction} ${menu.unit} (perkiraan terjual ${predictedSales} ${menu.unit}) berdasarkan pola 180 hari demo Warung Bu Sari, hari ${targetDayName}, dan ${weatherPhrase}.`;

    return {
      menuId: menu.id,
      menuName: menu.name,
      category: menu.category,
      unit: menu.unit,
      openingStockQty: menu.openingStockQty,
      predictedSales,
      recommendedProduction,
      minProduction,
      maxProduction,
      scenarios,
      keyFactors,
      explanationText,
      source: "demo-fallback-cache",
      modelVersion: "demo-baseline-cache-v1",
    };
  });

  return { weather: activeWeather, recommendations };
}

export function getWarungBuSariDemo(
  asOfDate: string = DEMO_ANCHOR_DATE,
  weatherOverride?: DemoWeatherOption,
): DemoWorkspacePayload {
  const cacheKey = `${asOfDate}:${weatherOverride ?? "auto"}`;
  const cached = workspaceCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const history = generateWarungBuSariHistory(asOfDate, 180);
  const { weather, recommendations } = buildDemoRecommendations(
    asOfDate,
    weatherOverride,
  );

  const costByMenu = new Map(DEMO_MENUS.map((m) => [m.id, m.estimatedCost]));
  let totalProduced = 0;
  let totalSold = 0;
  let totalLeftover = 0;
  let totalWasted = 0;
  let totalDonatedOrPersonal = 0;
  let stockoutEvents = 0;
  let leftoverEvents = 0;
  let estimatedWasteCostIdr = 0;

  for (const row of history.logs) {
    totalProduced += row.producedQty;
    totalSold += row.soldQty;
    totalLeftover += row.leftoverQty;
    if (row.stockout) stockoutEvents += 1;
    if (row.leftoverQty > 0) leftoverEvents += 1;
    if (row.removalReason === "waste") {
      totalWasted += row.removedQty;
      estimatedWasteCostIdr +=
        row.removedQty * (costByMenu.get(row.menuId) ?? 0);
    } else if (
      row.removalReason === "donated" ||
      row.removalReason === "personal"
    ) {
      totalDonatedOrPersonal += row.removedQty;
    }
  }

  const recentLogsByMenu: Record<string, DemoDailyLogRow[]> = {};
  for (const menu of DEMO_MENUS) {
    recentLogsByMenu[menu.id] = history.logs
      .filter((row) => row.menuId === menu.id)
      .slice(-14)
      .reverse();
  }

  const weatherCounts: Record<DemoWeatherCategory, number> = {
    cerah: 0,
    ringan: 0,
    deras: 0,
  };
  for (const w of history.weather) {
    if (w.weatherCategory === "cerah" || w.weatherCategory === "ringan" || w.weatherCategory === "deras") {
      weatherCounts[w.weatherCategory] += 1;
    }
  }

  const payload: DemoWorkspacePayload = {
    business: DEMO_BUSINESS,
    asOfDate,
    menus: DEMO_MENUS,
    weather,
    recommendations,
    summary: {
      totalDays: history.days,
      totalLogs: history.logs.length,
      totalProduced,
      totalSold,
      totalLeftover,
      totalWasted,
      totalDonatedOrPersonal,
      stockoutEvents,
      leftoverEvents,
      estimatedWasteCostIdr,
      streakDays: history.days,
      dataLabel: "Data contoh sintetis 180 hari (Warung Bu Sari)",
    },
    recentLogsByMenu,
    weatherCounts,
    fallbackActive: true,
    source: "demo-fallback-cache",
    disclaimer:
      "Angka pada akun demo Warung Bu Sari adalah data contoh sintetis 180 hari untuk simulasi dan presentasi, bukan klaim dampak di usaha nyata.",
  };

  workspaceCache.set(cacheKey, payload);
  return payload;
}

export function toMlForecastRequestPayload(
  asOfDate: string = DEMO_ANCHOR_DATE,
) {
  const history = generateWarungBuSariHistory(asOfDate, 180);
  return {
    business_id: DEMO_BUSINESS.id,
    target_date: asOfDate,
    latitude: DEMO_BUSINESS.latitude,
    longitude: DEMO_BUSINESS.longitude,
    menus: DEMO_MENUS.map((menu) => ({
      menu_id: menu.id,
      name: menu.name,
      category: menu.category,
      selling_price: menu.sellingPrice,
      estimated_cost: menu.estimatedCost,
      shelf_life: Math.max(0.5, Math.min(7.0, menu.carryDays)),
      batch_min: menu.batchMin,
      capacity_max: menu.capacityMax,
      demand_prior: menu.demandPrior,
      current_inventory_qty: menu.openingStockQty,
      recent_history: history.logs
        .filter((row) => row.menuId === menu.id)
        .map((row) => ({
          log_date: row.logDate,
          produced_qty: row.producedQty,
          sold_qty: row.soldQty,
          leftover_qty: row.leftoverQty,
          stockout: row.stockout,
          opening_stock_qty: row.openingStockQty,
        })),
    })),
  };
}
