"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import PageHead, { FlowToast } from "@/components/pages/PageHead";
import { cn } from "@/lib/cn";
import type { Tables } from "@/types/database";
import "./stok.css";

type MenuRow = Tables<"menus">;
type DailyLogRow = Tables<"daily_logs">;

type StockForm = {
  start: string;
  made: string;
  left: string;
  waste: string;
};

type StockField = keyof StockForm;
type StockErrors = Partial<Record<StockField, string>>;

const nf = new Intl.NumberFormat("id-ID");

function n(value: number) {
  return nf.format(value);
}

function parseNonNegInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const val = Number.parseInt(trimmed, 10);
  return Number.isSafeInteger(val) && val >= 0 ? val : null;
}

function extractOpeningStock(menu: MenuRow): number {
  const inv = menu.inventory;
  if (!inv || typeof inv !== "object" || Array.isArray(inv)) {
    return menu.opening_stock ?? 0;
  }
  const lots = (inv as { lots?: Array<{ qty?: number }> }).lots;
  if (!Array.isArray(lots) || lots.length === 0) {
    return menu.opening_stock ?? 0;
  }
  return lots.reduce((sum, lot) => sum + (Number(lot?.qty) || 0), 0);
}

function formatDateShort(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function statusTone(label: string) {
  if (label === "Layak jual") return "is-ok";
  if (label === "Perlu dihabiskan") return "is-warn";
  return "is-neutral";
}

export default function StokHarian() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [tradingDate, setTradingDate] = useState<string>("");
  const [menus, setMenus] = useState<MenuRow[]>([]);
  const [logs, setLogs] = useState<DailyLogRow[]>([]);
  const [forms, setForms] = useState<Record<string, StockForm>>({});
  const [errors, setErrors] = useState<Record<string, StockErrors>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/daily-logs?days=14", {
          cache: "no-store",
        });
        if (!active) return;
        if (res.status === 401) {
          setLoadError(
            "Silakan masuk ke akun Anda untuk mengelola stok harian.",
          );
          setLoading(false);
          return;
        }
        const body = (await res.json()) as {
          businessId?: string | null;
          tradingDate?: string | null;
          menus?: MenuRow[];
          logs?: DailyLogRow[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          throw new Error(body.error ?? "Gagal memuat data stok.");
        }

        const loadedMenus = body.menus ?? [];
        const loadedLogs = body.logs ?? [];
        const today = body.tradingDate ?? "";

        setBusinessId(body.businessId ?? null);
        setTradingDate(today);
        setMenus(loadedMenus);
        setLogs(loadedLogs);

        const todayLogByMenu = new Map<string, DailyLogRow>();
        for (const row of loadedLogs) {
          if (row.log_date === today) {
            todayLogByMenu.set(row.menu_id, row);
          }
        }

        const nextForms: Record<string, StockForm> = {};
        for (const menu of loadedMenus) {
          const existing = todayLogByMenu.get(menu.id);
          if (existing) {
            nextForms[menu.id] = {
              start: String(existing.opening_stock_qty ?? 0),
              made: String(existing.produced_qty ?? 0),
              left: String(existing.leftover_qty ?? 0),
              waste: String(existing.portion_wasted ?? 0),
            };
          } else {
            nextForms[menu.id] = {
              start: String(extractOpeningStock(menu)),
              made: "0",
              left: "0",
              waste: "0",
            };
          }
        }
        setForms(nextForms);
        setLoadError(null);
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : "Gagal memuat data stok.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const totals = useMemo(() => {
    let start = 0;
    let made = 0;
    let left = 0;
    let waste = 0;
    for (const menu of menus) {
      const f = forms[menu.id];
      if (!f) continue;
      start += parseNonNegInt(f.start) ?? 0;
      made += parseNonNegInt(f.made) ?? 0;
      left += parseNonNegInt(f.left) ?? 0;
      waste += parseNonNegInt(f.waste) ?? 0;
    }
    return { start, made, left, waste };
  }, [forms, menus]);

  const attention = useMemo(
    () =>
      menus.filter((menu) => {
        const f = forms[menu.id];
        if (!f) return false;
        const left = parseNonNegInt(f.left) ?? 0;
        const carryDays = menu.carry_days ?? menu.shelf_life ?? 1;
        return left > 0 && carryDays <= 1;
      }),
    [forms, menus],
  );

  const groupedHistory = useMemo(() => {
    const byDate = new Map<string, DailyLogRow[]>();
    for (const row of logs) {
      const list = byDate.get(row.log_date) ?? [];
      list.push(row);
      byDate.set(row.log_date, list);
    }
    return Array.from(byDate.entries()).sort((a, b) =>
      b[0].localeCompare(a[0]),
    );
  }, [logs]);

  const menuMap = useMemo(
    () => new Map(menus.map((m) => [m.id, m])),
    [menus],
  );

  const update = (menuId: string, field: StockField, value: string) => {
    setForms((prev) => ({
      ...prev,
      [menuId]: {
        ...(prev[menuId] ?? { start: "0", made: "0", left: "0", waste: "0" }),
        [field]: value,
      },
    }));
    setErrors((prev) => ({
      ...prev,
      [menuId]: { ...prev[menuId], [field]: undefined },
    }));
    setToast(null);
    setSaveError(null);
  };

  const handleSave = async () => {
    if (saving || !businessId || !tradingDate || menus.length === 0) return;

    const nextErrors: Record<string, StockErrors> = {};
    const rows: Array<{
      menu_id: string;
      produced_qty: number;
      sold_qty: number;
      leftover_qty: number;
      stockout: boolean;
      removal_reason: string | null;
      portion_wasted: number;
    }> = [];

    for (const menu of menus) {
      const f = forms[menu.id] ?? { start: "0", made: "0", left: "0", waste: "0" };
      const start = parseNonNegInt(f.start);
      const made = parseNonNegInt(f.made);
      const left = parseNonNegInt(f.left);
      const waste = parseNonNegInt(f.waste);
      const fieldErr: StockErrors = {};

      if (start === null) fieldErr.start = "Isi angka >= 0.";
      if (made === null) fieldErr.made = "Isi angka >= 0.";
      if (left === null) fieldErr.left = "Isi angka >= 0.";
      if (waste === null) fieldErr.waste = "Isi angka >= 0.";

      if (start !== null && made !== null && left !== null) {
        const available = start + made;
        if (left > available) {
          fieldErr.left = `Sisa tidak boleh melebihi total (${available}).`;
        }
      }
      if (left !== null && waste !== null && waste > left) {
        fieldErr.waste = `Terbuang tidak boleh melebihi sisa (${left}).`;
      }

      if (Object.keys(fieldErr).length > 0) {
        nextErrors[menu.id] = fieldErr;
      } else if (
        start !== null &&
        made !== null &&
        left !== null &&
        waste !== null
      ) {
        const available = start + made;
        const sold = Math.max(0, available - left);
        rows.push({
          menu_id: menu.id,
          produced_qty: made,
          sold_qty: sold,
          leftover_qty: left,
          stockout: available > 0 && left === 0,
          removal_reason: waste > 0 ? "waste" : null,
          portion_wasted: waste,
        });
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/daily-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_id: businessId,
          log_date: tradingDate,
          rows,
        }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(body.error ?? "Gagal menyimpan catatan stok ke server.");
      }
      setToast("Stok hari ini berhasil tersimpan ke database Supabase.");
      setReloadTick((k) => k + 1);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Gagal menyimpan catatan stok.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="flow stok-page">
      <PageHead
        eyebrow="Catat · Stok harian"
        title="Stok harian"
        lede="Catat stok awal, porsi dibuat, sisa fisik, dan terbuang untuk menu aktif."
        side={
          tradingDate ? (
            <span className="flow-badge">
              <Icon name="calendar" size={16} />
              <strong>{formatDateShort(tradingDate)}</strong>
            </span>
          ) : null
        }
      />

      {toast ? <FlowToast>{toast}</FlowToast> : null}

      {loadError ? (
        <div className="flow-card">
          <p className="flow-error">{loadError}</p>
        </div>
      ) : loading ? (
        <div className="pas-skeleton-stack" aria-busy="true">
          <div className="pas-skeleton-grid">
            <div className="pas-skeleton-block" style={{ height: 84 }} />
            <div className="pas-skeleton-block" style={{ height: 84 }} />
            <div className="pas-skeleton-block" style={{ height: 84 }} />
          </div>
          <div className="pas-skeleton-block" style={{ height: 220 }} />
        </div>
      ) : menus.length === 0 ? (
        <div className="flow-card">
          <div className="flow-card-head">
            <div>
              <h2>Belum ada menu terdaftar</h2>
              <p>
                Tambahkan minimal satu menu di halaman Kelola Menu agar bisa
                mencatat stok harian.
              </p>
            </div>
            <Link href="/usaha/menu" className="flow-btn flow-btn--primary">
              Tambah menu sekarang
            </Link>
          </div>
        </div>
      ) : (
        <>
          <ul
            className="flow-stats"
            aria-label="Ringkasan stok dari isian saat ini"
          >
            <li className="flow-stat">
              <span className="flow-stat-label">Stok awal</span>
              <strong className="flow-stat-value">{n(totals.start)}</strong>
              <span className="flow-stat-note">porsi layak jual</span>
            </li>
            <li className="flow-stat is-primary">
              <span className="flow-stat-label">Dibuat hari ini</span>
              <strong className="flow-stat-value">{n(totals.made)}</strong>
              <span className="flow-stat-note">porsi produksi baru</span>
            </li>
            <li className="flow-stat">
              <span className="flow-stat-label">Sisa fisik</span>
              <strong className="flow-stat-value">{n(totals.left)}</strong>
              <span className="flow-stat-note">porsi belum terjual</span>
            </li>
            <li className="flow-stat is-warn">
              <span className="flow-stat-label">Terbuang</span>
              <strong className="flow-stat-value">{n(totals.waste)}</strong>
              <span className="flow-stat-note">porsi tidak layak jual</span>
            </li>
          </ul>

          {attention.length > 0 ? (
            <div className="stok-alert" role="status">
              <span className="stok-alert-icon">
                <Icon name="alert" size={20} />
              </span>
              <div>
                <strong>
                  {attention.length} menu punya sisa yang perlu segera dihabiskan
                </strong>
                <p>
                  {attention.map((m) => m.name).join(", ")} memiliki masa simpan
                  singkat (1 hari).
                </p>
              </div>
            </div>
          ) : null}

          <div className="stok-cards">
            {menus.map((menu) => {
              const form = forms[menu.id] ?? {
                start: "0",
                made: "0",
                left: "0",
                waste: "0",
              };
              const err = errors[menu.id] ?? {};
              const startVal = parseNonNegInt(form.start) ?? 0;
              const madeVal = parseNonNegInt(form.made) ?? 0;
              const leftVal = parseNonNegInt(form.left) ?? 0;
              const wasteVal = parseNonNegInt(form.waste) ?? 0;
              const soldVal = Math.max(0, startVal + madeVal - leftVal);
              const sellableVal = Math.max(0, leftVal - wasteVal);
              const carryDays = menu.carry_days ?? menu.shelf_life ?? 1;
              const status =
                sellableVal === 0
                  ? "Habis"
                  : carryDays <= 1
                    ? "Perlu dihabiskan"
                    : "Layak jual";

              return (
                <article key={menu.id} className="flow-card stok-card">
                  <div className="stok-card-head">
                    <div>
                      <h2>{menu.name}</h2>
                      <p>
                        {menu.category || "Menu"} · Satuan porsi · Masa simpan{" "}
                        {carryDays} hari
                      </p>
                    </div>
                    <span className={cn("flow-pill", statusTone(status))}>
                      {status}
                    </span>
                  </div>

                  <div className="stok-fields">
                    <div className="flow-field">
                      <label htmlFor={`stok-${menu.id}-start`}>Stok awal</label>
                      <input
                        id={`stok-${menu.id}-start`}
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={form.start}
                        aria-invalid={Boolean(err.start)}
                        onChange={(e) => update(menu.id, "start", e.target.value)}
                      />
                      {err.start ? (
                        <p className="flow-error">{err.start}</p>
                      ) : null}
                    </div>

                    <div className="flow-field">
                      <label htmlFor={`stok-${menu.id}-made`}>
                        Dibuat hari ini
                      </label>
                      <input
                        id={`stok-${menu.id}-made`}
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={form.made}
                        aria-invalid={Boolean(err.made)}
                        onChange={(e) => update(menu.id, "made", e.target.value)}
                      />
                      {err.made ? (
                        <p className="flow-error">{err.made}</p>
                      ) : null}
                    </div>

                    <div className="flow-field">
                      <label htmlFor={`stok-${menu.id}-left`}>Sisa fisik</label>
                      <input
                        id={`stok-${menu.id}-left`}
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={form.left}
                        aria-invalid={Boolean(err.left)}
                        onChange={(e) => update(menu.id, "left", e.target.value)}
                      />
                      {err.left ? (
                        <p className="flow-error">{err.left}</p>
                      ) : null}
                    </div>

                    <div className="flow-field">
                      <label htmlFor={`stok-${menu.id}-waste`}>Terbuang</label>
                      <input
                        id={`stok-${menu.id}-waste`}
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={form.waste}
                        aria-invalid={Boolean(err.waste)}
                        onChange={(e) => update(menu.id, "waste", e.target.value)}
                      />
                      {err.waste ? (
                        <p className="flow-error">{err.waste}</p>
                      ) : null}
                    </div>
                  </div>

                  <div className="stok-readout">
                    <div>
                      <span>Perkiraan terjual</span>
                      <strong>{n(soldVal)} porsi</strong>
                    </div>
                    <div>
                      <span>Sisa layak jual</span>
                      <strong>{n(sellableVal)} porsi</strong>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {saveError ? (
            <p className="flow-error" style={{ marginTop: 12 }}>
              {saveError}
            </p>
          ) : null}

          <div
            style={{
              marginTop: 18,
              display: "flex",
              justifyContent: "flex-end",
            }}
          >
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="flow-btn flow-btn--primary"
            >
              {saving ? "Menyimpan ke server..." : "Simpan stok hari ini"}
            </button>
          </div>

          <div className="flow-section-head" id="stok-riwayat">
            <div>
              <h2>Riwayat stok tersimpan</h2>
              <p>Catatan harian terakhir yang tersimpan di akun Anda.</p>
            </div>
          </div>

          {groupedHistory.length === 0 ? (
            <div className="flow-card">
              <p className="flow-help">
                Belum ada riwayat stok yang tercatat. Simpan stok hari ini di
                atas untuk mulai merekam.
              </p>
            </div>
          ) : (
            <div className="stok-cards">
              {groupedHistory.slice(0, 7).map(([dateStr, items]) => {
                const totalMade = items.reduce(
                  (sum, r) => sum + (r.produced_qty ?? 0),
                  0,
                );
                const totalSold = items.reduce(
                  (sum, r) => sum + (r.sold_qty ?? 0),
                  0,
                );
                const totalLeft = items.reduce(
                  (sum, r) => sum + (r.leftover_qty ?? 0),
                  0,
                );
                return (
                  <article key={dateStr} className="flow-card">
                    <div className="stok-card-head">
                      <div>
                        <h2>{formatDateShort(dateStr)}</h2>
                        <p>
                          Dibuat {n(totalMade)} · Terjual {n(totalSold)} · Sisa{" "}
                          {n(totalLeft)} porsi
                        </p>
                      </div>
                    </div>
                    <ul style={{ display: "grid", gap: 6 }}>
                      {items.map((row) => (
                        <li
                          key={row.id}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 13,
                            color: "var(--mid)",
                          }}
                        >
                          <strong style={{ color: "var(--ink)" }}>
                            {menuMap.get(row.menu_id)?.name ?? "Menu"}
                          </strong>
                          <span>
                            Dibuat {row.produced_qty} · Terjual {row.sold_qty} ·
                            Sisa {row.leftover_qty}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
