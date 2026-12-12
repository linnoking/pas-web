"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import type { BerandaRevenueDay } from "./beranda-data";

export default function RevenueChart({
  days,
  change,
}: {
  days: BerandaRevenueDay[];
  change: number;
}) {
  const [active, setActive] = useState(() => Math.max(0, days.length - 1));
  const current = days[active] ?? days[days.length - 1];
  const max = Math.max(...days.map((day) => day.valueK), 1);
  const average = Math.round(
    days.reduce((total, day) => total + day.valueK, 0) / days.length,
  );

  if (!current) return null;

  return (
    <div className="beranda-chart">
      <div className="beranda-chart-readout" aria-live="polite">
        <span>{current.day}</span>
        <strong>Rp{current.valueK}K</strong>
      </div>

      <div
        className="beranda-chart-bars"
        role="group"
        aria-label="Pilih hari untuk melihat omzet"
      >
        {days.map((day, index) => {
          const height = Math.max(
            12,
            Math.round((day.valueK / max) * 100),
          );
          const selected = index === active;

          return (
            <button
              key={day.day}
              type="button"
              className={cn("beranda-bar", selected && "is-active")}
              aria-pressed={selected}
              aria-label={`${day.day}: Rp${day.valueK} ribu`}
              onClick={() => setActive(index)}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
            >
              <span className="beranda-bar-track">
                <span
                  className="beranda-bar-fill"
                  style={{ height: `${height}%` }}
                />
              </span>
              <span className="beranda-bar-day">{day.short}</span>
            </button>
          );
        })}
      </div>

      <p className="beranda-chart-foot">
        Rata-rata Rp{average}K per hari ·{" "}
        <strong>+{change}%</strong> dari kemarin
      </p>
    </div>
  );
}
