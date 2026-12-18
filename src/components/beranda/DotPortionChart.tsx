"use client";

import Link from "next/link";
import {
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";
import type { MenuFilter, PortionDay } from "./beranda-data";

const PORTIONS_PER_DOT = 10;
const MAX_ROWS = 10; // 10 * 10 = 100 porsi
const AXIS_TICKS = [100, 75, 50, 25, 0];

function DownloadIcon() {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 4v11" />
      <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
      <path d="M5 19h14" />
    </svg>
  );
}

export default function DotPortionChart({
  menuOptions,
  whyPortions,
  insights,
  series7d,
  series14d,
  series30d,
}: {
  menuOptions?: MenuFilter[];
  whyPortions?: number;
  insights: Record<MenuFilter, string>;
  series7d: Record<MenuFilter, PortionDay[]>;
  series14d: Record<MenuFilter, PortionDay[]>;
  series30d: Record<MenuFilter, PortionDay[]>;
}) {
  const availableMenus =
    menuOptions && menuOptions.length > 0
      ? menuOptions
      : Object.keys(series30d);
  const [selectedMenu, setSelectedMenu] = useState<MenuFilter>("Semua menu");
  const menu = availableMenus.includes(selectedMenu)
    ? selectedMenu
    : (availableMenus[0] ?? "Semua menu");
  const isCompactViewport = useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === "undefined") return () => {};
      const mq = window.matchMedia("(max-width: 699px)");
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 699px)").matches,
    () => false,
  );
  const [rangeOverride, setRangeOverride] = useState<"7" | "14" | "30" | null>(
    null,
  );
  const range: "7" | "14" | "30" =
    rangeOverride ?? (isCompactViewport ? "7" : "30");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const days =
    range === "7"
      ? (series7d[menu] ?? [])
      : range === "14"
        ? (series14d[menu] ?? [])
        : (series30d[menu] ?? []);

  const safeIndex =
    selectedIndex !== null && selectedIndex < days.length
      ? selectedIndex
      : null;
  const current = safeIndex !== null ? days[safeIndex] : null;

  const handleRangeChange = (nextRange: "7" | "14" | "30") => {
    setRangeOverride(nextRange);
    setSelectedIndex(null);
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const step = event.key === "ArrowLeft" ? -1 : 1;
    const next = (index + step + days.length) % days.length;
    setSelectedIndex(next);
  };

  const exportCsv = () => {
    const header = "Tanggal,Terjual (porsi),Saran PAS (porsi)";
    const rows = days.map(
      (d) =>
        `"${d.dateLabel}",${d.sold === null ? "belum dicatat" : d.sold},${d.suggested}`,
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pas-dibuat-vs-terjual-${range}hari.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const currentTopDots = current
    ? Math.min(
        MAX_ROWS,
        Math.max(
          current.sold === null ? 0 : Math.round(current.sold / PORTIONS_PER_DOT),
          Math.round(current.suggested / PORTIONS_PER_DOT),
        ),
      )
    : 0;
  const totalSold = days.reduce((sum, d) => sum + (d.sold ?? 0), 0);
  const recordedCount = days.filter((d) => d.sold !== null).length;

  return (
    <section className="v2-card v2-chart-card" aria-labelledby="v2-chart-title">
      <div className="v2-card-head">
        <div className="v2-card-head-title">
          <h2 id="v2-chart-title" className="v2-card-title">
            Dibuat vs Terjual
          </h2>
        </div>

        <div className="v2-chart-controls">
          <label className="pas-visually-hidden" htmlFor="v2-menu-filter">
            Filter menu
          </label>
          <select
            id="v2-menu-filter"
            className="v2-select"
            value={menu}
            onChange={(e) => setSelectedMenu(e.target.value as MenuFilter)}
          >
            {availableMenus.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <label className="pas-visually-hidden" htmlFor="v2-range-filter">
            Rentang hari
          </label>
          <select
            id="v2-range-filter"
            className="v2-select"
            value={range}
            onChange={(e) =>
              handleRangeChange(e.target.value as "7" | "14" | "30")
            }
          >
            <option value="30">30 hari</option>
            <option value="14">14 hari</option>
            <option value="7">7 hari</option>
          </select>

          <button
            type="button"
            className="v2-icon-square"
            onClick={exportCsv}
            aria-label="Unduh CSV grafik"
            title="Unduh CSV"
          >
            <DownloadIcon />
          </button>
        </div>
      </div>

      <div className="v2-chart-body">
        <div className="v2-chart-aside">
          <ul className="v2-legend" aria-label="Keterangan grafik">
            <li>
              <span className="v2-dot-solid" aria-hidden="true" />
              <span>Terjual</span>
            </li>
            <li>
              <span className="v2-dot-outline" aria-hidden="true" />
              <span>Saran PAS</span>
            </li>
          </ul>

          <div className="v2-insight-box">
            <span className="v2-insight-icon" aria-hidden="true">
              <Icon name="bulb" size={16} />
            </span>
            <p>{insights[menu]}</p>
          </div>

          <Link href="/prediksi" className="pas-btn pas-btn--primary v2-why-btn">
            <span>
              {typeof whyPortions === "number" && whyPortions > 0
                ? `Kenapa ${whyPortions}?`
                : "Lihat alasan & cuaca"}
            </span>
            <Icon name="arrow-right" size={16} />
          </Link>
        </div>

        <div className="v2-dotchart">
          <div className={cn("v2-dotchart-plot", `is-${range}`)}>
            <div className="v2-yaxis" aria-hidden="true">
              {AXIS_TICKS.map((tick) => (
                <span key={tick}>{tick}</span>
              ))}
            </div>

            <div className="v2-columns-wrap">
              {current && safeIndex !== null ? (
                <div
                  className="v2-guide-row"
                  style={
                    {
                      bottom: `calc(30px + ${(Math.max(0.5, currentTopDots - 0.5) / MAX_ROWS)} * (100% - 42px))`,
                      width: `${((safeIndex + 0.5) / days.length) * 100}%`,
                    } as CSSProperties
                  }
                  aria-hidden="true"
                >
                  <span className="v2-guide-pill">
                    {current.sold === null
                      ? "Belum dicatat"
                      : `${current.sold} porsi`}
                  </span>
                  <span className="v2-guide-dash" />
                </div>
              ) : null}

              <div
                className={cn(
                  "v2-columns",
                  range === "14" && "is-14",
                  range === "30" && "is-30",
                )}
                role="group"
                aria-label="Grafik titik harian dibuat dibanding terjual"
              >
                {days.map((day, index) => {
                  const selected = index === safeIndex;
                  const unrecorded = day.sold === null;
                  const soldDots = unrecorded
                    ? 0
                    : Math.min(
                        MAX_ROWS,
                        Math.round(day.sold! / PORTIONS_PER_DOT),
                      );
                  const suggestedDots = Math.min(
                    MAX_ROWS,
                    Math.round(day.suggested / PORTIONS_PER_DOT),
                  );
                  const colTopDots = unrecorded
                    ? 0
                    : Math.max(soldDots, suggestedDots);
                  const isTickLabel =
                    range === "7" ||
                    selected ||
                    index === 0 ||
                    index === days.length - 1 ||
                    (range === "30"
                      ? index % 6 === 0 && index <= days.length - 5
                      : index % 3 === 0 && index <= days.length - 3);
                  const tooCloseToSelected =
                    safeIndex !== null &&
                    !selected &&
                    Math.abs(index - safeIndex) <= (range === "30" ? 3 : 2) &&
                    range !== "7";
                  const showLabel = isTickLabel && !tooCloseToSelected;
                  const ariaLabel = unrecorded
                    ? `${day.dateLabel}, belum dicatat, saran PAS ${day.suggested} porsi`
                    : `${day.dateLabel}, terjual ${day.sold} porsi, saran PAS ${day.suggested} porsi`;

                  return (
                    <button
                      key={day.id}
                      type="button"
                      className={cn(
                        "v2-col-btn",
                        selected && "is-selected",
                        unrecorded && "is-unrecorded",
                      )}
                      style={{ "--col-i": index } as CSSProperties}
                      aria-pressed={selected}
                      aria-label={ariaLabel}
                      onClick={() =>
                        setSelectedIndex(selected ? null : index)
                      }
                      onKeyDown={(e) => handleKeyDown(e, index)}
                    >
                      {unrecorded ? (
                        <span className="v2-unrecorded-line" aria-hidden="true">
                          <Icon name="clock" size={16} />
                        </span>
                      ) : (
                        <span className="v2-dot-stack" aria-hidden="true">
                          {Array.from({ length: MAX_ROWS }, (_, rowIdx) => {
                            const level = MAX_ROWS - rowIdx;
                            const isTopTarget =
                              selected && level === colTopDots;
                            const isSold = level <= soldDots;
                            const isSuggested =
                              !isSold && level <= suggestedDots;
                            if (!isSold && !isSuggested) {
                              return (
                                <span key={level} className="v2-dot is-empty" />
                              );
                            }
                            return (
                              <span
                                key={level}
                                className={cn(
                                  "v2-dot",
                                  isSold && "is-sold",
                                  isSuggested && "is-suggested",
                                  selected && "is-active",
                                  isTopTarget && "is-bullseye",
                                )}
                              />
                            );
                          })}
                        </span>
                      )}

                      <span
                        className={cn(
                          "v2-col-date",
                          !showLabel && "is-hidden-label",
                        )}
                      >
                        {day.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="v2-dotchart-foot">
            <span>1 titik = {PORTIONS_PER_DOT} porsi · klik kolom untuk detail</span>
            <span>
              {current
                ? current.sold === null
                  ? `${current.dateLabel}: belum dicatat`
                  : `${current.dateLabel}: terjual ${current.sold} dari saran ${current.suggested} porsi`
                : `Total ${recordedCount} hari tercatat (${totalSold} porsi)`}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
