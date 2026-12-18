"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import PageHead from "@/components/pages/PageHead";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/menu";
import type { Tables } from "@/types/database";
import "./laporan.css";

type MenuRow = Tables<"menus">;
type DailyLogRow = Tables<"daily_logs">;
type PeriodDays = 7 | 14 | 30;

const PERIODS: Array<{ id: PeriodDays; label: string }> = [
  { id: 7, label: "7 hari" },
  { id: 14, label: "14 hari" },
  { id: 30, label: "30 hari" },
];

const nf = new Intl.NumberFormat("id-ID");

function n(value: number) {
  return nf.format(value);
}

function shiftIsoDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function shortDayLabel(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  if (!m || !d) return iso;
  return `${d}/${m}`;
}

export default function LaporanUsaha() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tradingDate, setTradingDate] = useState("");
  const [menus, setMenus] = useState<MenuRow[]>([]);
  const [logs, setLogs] = useState<DailyLogRow[]>([]);
  const [period, setPeriod] = useState<PeriodDays>(7);
  const [menuId, setMenuId] = useState<string>("all");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/daily-logs?days=30", {
          cache: "no-store",
        });
        if (!active) return;
        if (res.status === 401) {
          setError("Silakan masuk ke akun Anda untuk melihat laporan usaha.");
          setLoading(false);
          return;
        }
        const body = (await res.json()) as {
          tradingDate?: string | null;
          menus?: MenuRow[];
          logs?: DailyLogRow[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          throw new Error(body.error ?? "Gagal memuat data laporan.");
        }
        setTradingDate(body.tradingDate ?? "");
        setMenus(body.menus ?? []);
        setLogs(body.logs ?? []);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Gagal memuat laporan.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const menuMap = useMemo(
    () => new Map(menus.map((m) => [m.id, m])),
    [menus],
  );

  const report = useMemo(() => {
    const startDate = tradingDate ? shiftIsoDate(tradingDate, -(period - 1)) : "";
    const filtered = logs.filter((row) => {
      if (startDate && row.log_date < startDate) return false;
      if (menuId !== "all" && row.menu_id !== menuId) return false;
      return true;
    });

    let omzet = 0;
    let totalSold = 0;
    let totalMade = 0;
    let totalLeftover = 0;
    let totalWasted = 0;
    let wasteCost = 0;

    const byDate = new Map<string, { sold: number; made: number }>();
    const byMenu = new Map<
      string,
      { menuId: string; name: string; sold: number; omzet: number; wasted: number }
    >();

    for (const row of filtered) {
      const m = menuMap.get(row.menu_id);
      const price = Number(m?.selling_price ?? m?.price ?? 0);
      const cost = Number(m?.estimated_cost ?? 0);
      const sold = row.sold_qty ?? 0;
      const made = row.produced_qty ?? 0;
      const leftover = row.leftover_qty ?? 0;
      const wasted = row.portion_wasted ?? 0;

      omzet += sold * price;
      totalSold += sold;
      totalMade += made;
      totalLeftover += leftover;
      totalWasted += wasted;
      wasteCost += wasted * cost;

      const day = byDate.get(row.log_date) ?? { sold: 0, made: 0 };
      day.sold += sold;
      day.made += made;
      byDate.set(row.log_date, day);

      const entry = byMenu.get(row.menu_id) ?? {
        menuId: row.menu_id,
        name: m?.name ?? "Menu",
        sold: 0,
        omzet: 0,
        wasted: 0,
      };
      entry.sold += sold;
      entry.omzet += sold * price;
      entry.wasted += wasted;
      byMenu.set(row.menu_id, entry);
    }

    const bars = Array.from(byDate.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, stats]) => ({
        date,
        label: shortDayLabel(date),
        sold: stats.sold,
        made: stats.made,
      }));

    const topMenus = Array.from(byMenu.values()).sort((a, b) => b.sold - a.sold);

    return {
      omzet,
      totalSold,
      totalMade,
      totalLeftover,
      totalWasted,
      wasteCost,
      bars,
      topMenus,
      logCount: filtered.length,
    };
  }, [logs, menuId, menuMap, period, tradingDate]);

  const maxBar = Math.max(
    1,
    ...report.bars.map((b) => Math.max(b.sold, b.made)),
  );

  return (
    <section className="flow flow--wide laporan-page">
      <PageHead
        eyebrow="Hasil · Laporan"
        title="Laporan omzet & sisa"
        lede="Ringkasan omzet, porsi terjual, sisa produksi, dan menu terlaris usahamu."
        side={
          tradingDate ? (
            <span className="flow-badge">
              <Icon name="calendar" size={16} />
              <strong>{period} hari terakhir</strong>
            </span>
          ) : null
        }
      />

      {error ? (
        <div className="flow-card">
          <p className="flow-error">{error}</p>
        </div>
      ) : loading ? (
        <div className="pas-skeleton-stack" aria-busy="true">
          <div className="pas-skeleton-grid">
            <div className="pas-skeleton-block" style={{ height: 96 }} />
            <div className="pas-skeleton-block" style={{ height: 96 }} />
            <div className="pas-skeleton-block" style={{ height: 96 }} />
          </div>
          <div className="pas-skeleton-block" style={{ height: 220 }} />
        </div>
      ) : (
        <>
          <div className="laporan-toolbar">
            <div className="flow-tabs" aria-label="Pilih periode laporan">
              {PERIODS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cn("flow-tab", period === item.id && "is-active")}
                  aria-pressed={period === item.id}
                  onClick={() => setPeriod(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="laporan-select">
              <span className="pas-visually-hidden">Filter menu</span>
              <select
                value={menuId}
                onChange={(e) => setMenuId(e.target.value)}
              >
                <option value="all">Semua menu</option>
                {menus.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <ul className="flow-stats" aria-label="Ringkasan laporan usaha">
            <li className="flow-stat is-primary">
              <span className="flow-stat-label">Estimasi omzet</span>
              <strong className="flow-stat-value">
                {formatRupiah(report.omzet)}
              </strong>
              <span className="flow-stat-note">
                {n(report.totalSold)} porsi terjual
              </span>
            </li>
            <li className="flow-stat">
              <span className="flow-stat-label">Total dibuat</span>
              <strong className="flow-stat-value">{n(report.totalMade)}</strong>
              <span className="flow-stat-note">
                {report.logCount} baris catatan
              </span>
            </li>
            <li className="flow-stat">
              <span className="flow-stat-label">Total sisa</span>
              <strong className="flow-stat-value">
                {n(report.totalLeftover)}
              </strong>
              <span className="flow-stat-note">porsi tidak terjual</span>
            </li>
            <li className="flow-stat is-warn">
              <span className="flow-stat-label">Biaya terbuang</span>
              <strong className="flow-stat-value">
                {formatRupiah(report.wasteCost)}
              </strong>
              <span className="flow-stat-note">
                {n(report.totalWasted)} porsi dibuang
              </span>
            </li>
          </ul>

          {report.logCount === 0 ? (
            <div className="flow-card">
              <div className="flow-card-head">
                <div>
                  <h2>Belum ada catatan di periode {period} hari</h2>
                  <p>
                    Mulai catat produksi dan penjualan harian agar grafik omzet
                    dan menu terlaris terisi otomatis.
                  </p>
                </div>
                <Link href="/catat" className="flow-btn flow-btn--primary">
                  Catat hari ini
                </Link>
              </div>
            </div>
          ) : (
            <div className="flow-grid-2">
              <article className="flow-card">
                <div className="flow-card-head">
                  <div>
                    <h2>Porsi terjual per hari</h2>
                    <p>Perbandingan jumlah terjual dan dibuat tiap tanggal.</p>
                  </div>
                </div>
                <div style={{ display: "grid", gap: 10 }}>
                  {report.bars.map((bar) => (
                    <div
                      key={bar.date}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "54px 1fr 78px",
                        alignItems: "center",
                        gap: 10,
                        fontSize: 12.5,
                      }}
                    >
                      <span style={{ color: "var(--mid)", fontWeight: 700 }}>
                        {bar.label}
                      </span>
                      <div
                        style={{
                          height: 10,
                          borderRadius: 999,
                          background: "var(--well)",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${Math.round((bar.sold / maxBar) * 100)}%`,
                            height: "100%",
                            borderRadius: 999,
                            background: "var(--primary-strong)",
                          }}
                        />
                      </div>
                      <span
                        style={{
                          textAlign: "right",
                          fontWeight: 700,
                          color: "var(--ink)",
                        }}
                      >
                        {n(bar.sold)} / {n(bar.made)}
                      </span>
                    </div>
                  ))}
                </div>
              </article>

              <article className="flow-card">
                <div className="flow-card-head">
                  <div>
                    <h2>Menu terlaris</h2>
                    <p>Diurutkan berdasarkan total porsi terjual.</p>
                  </div>
                </div>
                <ul style={{ display: "grid", gap: 10 }}>
                  {report.topMenus.map((item, idx) => (
                    <li
                      key={item.menuId}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        padding: "10px 12px",
                        borderRadius: 10,
                        border: "1px solid var(--line)",
                        background: "var(--paper)",
                      }}
                    >
                      <div>
                        <strong style={{ color: "var(--ink)", fontSize: 13.5 }}>
                          {idx + 1}. {item.name}
                        </strong>
                        <p style={{ fontSize: 11.5, color: "var(--mid)" }}>
                          Terjual {n(item.sold)} porsi · Terbuang{" "}
                          {n(item.wasted)}
                        </p>
                      </div>
                      <strong
                        style={{
                          color: "var(--primary-strong)",
                          fontSize: 13.5,
                        }}
                      >
                        {formatRupiah(item.omzet)}
                      </strong>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          )}
        </>
      )}
    </section>
  );
}
