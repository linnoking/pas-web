import { buildBerandaData } from "../components/beranda/beranda-data.ts";
import { menuPrice } from "./order.ts";

export type ReportPeriod = 7 | 14 | 30;

export type ReportMenuFilter =
  | "Semua menu"
  | "Ayam Geprek"
  | "Nasi Goreng"
  | "Es Teh";

export type ReportBar = {
  id: string;
  label: string;
  fullLabel: string;
  sold: number | null;
  suggested: number;
};

export type ReportMenuRow = {
  menuId: string;
  name: string;
  portions: number;
  share: number;
};

export type ReportData = {
  period: ReportPeriod;
  menu: ReportMenuFilter;
  periodLabel: string;
  rangeLabel: string;
  omzet: number;
  soldTotal: number;
  leftover: number;
  rate: number;
  preorders: number;
  todayOmzet: number;
  bars: ReportBar[];
  topMenus: ReportMenuRow[];
  insight: string;
};

export const REPORT_PERIODS: Array<{ id: ReportPeriod; label: string }> = [
  { id: 7, label: "7 hari" },
  { id: 14, label: "14 hari" },
  { id: 30, label: "30 hari" },
];

export const REPORT_MENU_FILTERS: ReportMenuFilter[] = [
  "Semua menu",
  "Ayam Geprek",
  "Nasi Goreng",
  "Es Teh",
];

const MENU_ROWS: Array<{
  menuId: string;
  name: ReportMenuFilter;
  share: number;
}> = [
  { menuId: "ayam-geprek", name: "Ayam Geprek", share: 46 },
  { menuId: "nasi-goreng", name: "Nasi Goreng", share: 22 },
  { menuId: "es-teh", name: "Es Teh", share: 32 },
];

function sumSold(bars: ReportBar[]): number {
  return bars.reduce(
    (sum, bar) => sum + (bar.sold === null ? 0 : bar.sold),
    0,
  );
}

export function getReport(
  period: ReportPeriod,
  menu: ReportMenuFilter,
): ReportData {
  const data = buildBerandaData();
  const seriesKey =
    period === 7 ? "series7d" : period === 14 ? "series14d" : "series30d";
  const allSeries = data.chart[seriesKey]["Semua menu"];
  const selected = MENU_ROWS.find((row) => row.name === menu) ?? null;
  const share = selected ? selected.share / 100 : 1;

  const bars: ReportBar[] = allSeries.map((day) => ({
    id: day.id,
    label: day.shortLabel,
    fullLabel: day.dateLabel,
    sold:
      day.sold === null
        ? null
        : Math.max(1, Math.round(day.sold * share)),
    suggested: Math.max(2, Math.round(day.suggested * share)),
  }));

  const allSold = sumSold(
    allSeries.map((day) => ({
      id: day.id,
      label: day.shortLabel,
      fullLabel: day.dateLabel,
      sold: day.sold,
      suggested: day.suggested,
    })),
  );

  const breakdown = MENU_ROWS.map((row) => ({
    ...row,
    portions: Math.round(allSold * (row.share / 100)),
  }));
  const allocated = breakdown.reduce((sum, row) => sum + row.portions, 0);
  const lastRow = breakdown[breakdown.length - 1];
  if (lastRow) lastRow.portions += allSold - allocated;

  const selectedRow = selected
    ? breakdown.find((row) => row.name === selected.name) ?? null
    : null;
  const soldTotal = selectedRow ? selectedRow.portions : allSold;

  const omzet = selectedRow
    ? selectedRow.portions * menuPrice(selectedRow.menuId)
    : breakdown.reduce(
        (sum, row) => sum + row.portions * menuPrice(row.menuId),
        0,
      );

  const recorded = bars.filter((bar) => bar.sold !== null);
  const leftover = recorded.reduce(
    (sum, bar) => sum + Math.max(0, bar.suggested - (bar.sold ?? 0)),
    0,
  );
  const rate =
    soldTotal + leftover > 0
      ? Math.round((soldTotal / (soldTotal + leftover)) * 100)
      : 0;

  const rangeLabel =
    allSeries.length > 1
      ? `${allSeries[0].shortLabel} – ${allSeries[allSeries.length - 1].shortLabel}`
      : allSeries[0]?.shortLabel ?? "Hari ini";

  const topMenus: ReportMenuRow[] = breakdown.map((row) => ({
    menuId: row.menuId,
    name: row.name,
    portions: row.portions,
    share: allSold > 0 ? Math.round((row.portions / allSold) * 100) : 0,
  }));

  const lastSold =
    [...allSeries].reverse().find((day) => day.sold !== null)?.sold ?? 0;
  const averagePrice =
    allSold > 0 ? omzet / allSold : 0;
  const todayOmzet = selectedRow
    ? Math.round(lastSold * share) * menuPrice(selectedRow.menuId)
    : Math.round(lastSold * averagePrice);

  return {
    period,
    menu,
    periodLabel: `${period} hari`,
    rangeLabel,
    omzet,
    soldTotal,
    leftover,
    rate,
    preorders: 5,
    todayOmzet,
    bars,
    topMenus,
    insight: data.chart.insights[menu],
  };
}

const compact = new Intl.NumberFormat("id-ID");

export function formatCompactRupiah(value: number): string {
  if (value >= 1000) {
    return `Rp${compact.format(Math.round(value / 1000))}K`;
  }
  return `Rp${compact.format(value)}`;
}

export function formatReportNumber(value: number): string {
  return compact.format(value);
}
