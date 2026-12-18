"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";
import {
  buildDemoHasilSnapshot,
  buildLiveHasilSnapshot,
  computePeriodComparison,
  computeWastedCostEstimate,
  formatRupiahId,
  summarizeDailySales,
  type HasilAchievement,
  type HasilMenuCost,
  type HasilPeriod,
} from "@/lib/hasil";
import type { Tables } from "@/types/database";

const COST_STORAGE_KEY = "pas:menu-costs";
const ACHIEVEMENT_STORAGE_KEY = "pas:achievements";
const EMPTY_COST_JSON = "{}";
const EMPTY_ACHIEVEMENTS_JSON = "[]";

type HasilDataMode = "loading" | "demo" | "live" | "error";
type DailyLogsResponse = {
  businessId: string | null;
  tradingDate: string | null;
  menus: Tables<"menus">[];
  logs: Tables<"daily_logs">[];
  error?: string;
};
type StoredAchievement = {
  metric_type: string | null;
  unlocked_at: string | null;
};
type AchievementsResponse = {
  achievements: StoredAchievement[];
  error?: string;
};

function todayInJakarta() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function subscribeLocalStorage(onStoreChange: () => void) {
  const onStorage = () => onStoreChange();
  window.addEventListener("storage", onStorage);
  window.addEventListener("pas:storage", onStorage);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pas:storage", onStorage);
  };
}

function readLocalStorageString(key: string, fallback: string): string {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function parseCostOverrides(raw: string): Record<string, number> {
  try {
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function parseAchievements(
  raw: string,
  fallback: HasilAchievement[],
): HasilAchievement[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return fallback;
    }
    const valid = parsed.filter(
      (item): item is HasilAchievement =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as HasilAchievement).id === "string" &&
        typeof (item as HasilAchievement).title === "string" &&
        typeof (item as HasilAchievement).desc === "string",
    );
    return valid.length > 0
      ? valid.map((item) => ({ ...item, unlocked: item.unlocked === true }))
      : fallback;
  } catch {
    return fallback;
  }
}

export default function HasilUsaha() {
  const [period, setPeriod] = useState<HasilPeriod>(7);
  const [emptyMode, setEmptyMode] = useState(false);
  const [costDrafts, setCostDrafts] = useState<Record<string, string>>({});
  const [dataMode, setDataMode] = useState<HasilDataMode>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [liveMenus, setLiveMenus] = useState<Tables<"menus">[]>([]);
  const [liveLogs, setLiveLogs] = useState<Tables<"daily_logs">[]>([]);
  const [hasBusiness, setHasBusiness] = useState(false);
  const [tradingDate, setTradingDate] = useState<string | null>(null);
  const [storedAchievements, setStoredAchievements] = useState<string[]>([]);

  const costJson = useSyncExternalStore(
    subscribeLocalStorage,
    () => readLocalStorageString(COST_STORAGE_KEY, EMPTY_COST_JSON),
    () => EMPTY_COST_JSON,
  );
  const achievementsJson = useSyncExternalStore(
    subscribeLocalStorage,
    () =>
      readLocalStorageString(ACHIEVEMENT_STORAGE_KEY, EMPTY_ACHIEVEMENTS_JSON),
    () => EMPTY_ACHIEVEMENTS_JSON,
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/daily-logs?days=180", {
          cache: "no-store",
        });
        if (response.status === 401) {
          if (active) setDataMode("demo");
          return;
        }
        const body = (await response.json()) as DailyLogsResponse;
        if (!response.ok) {
          throw new Error(body.error ?? "Gagal memuat hasil usaha.");
        }
        if (!Array.isArray(body.menus) || !Array.isArray(body.logs)) {
          throw new Error("Respons hasil usaha tidak valid.");
        }
        if (!active) return;
        setLiveMenus(body.menus);
        setLiveLogs(body.logs);
        setHasBusiness(body.businessId !== null);
        setTradingDate(body.tradingDate || todayInJakarta());
        setDataMode("live");
      } catch (error) {
        if (!active) return;
        setLoadError(
          error instanceof Error ? error.message : "Gagal memuat hasil usaha.",
        );
        setDataMode("error");
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const effectiveTradingDate = tradingDate ?? "";
  const snapshot =
    dataMode === "live"
      ? buildLiveHasilSnapshot(
          period,
          effectiveTradingDate,
          liveLogs,
          liveMenus,
        )
      : buildDemoHasilSnapshot(period);

  const costOverrides = parseCostOverrides(costJson);
  const menuCosts: HasilMenuCost[] = snapshot.menuCosts.map((item) =>
    dataMode === "demo" &&
    typeof costOverrides[item.id] === "number" &&
    Number.isFinite(costOverrides[item.id]) &&
    costOverrides[item.id] >= 0
      ? { ...item, unitCost: costOverrides[item.id] }
      : item,
  );
  const achievements = parseAchievements(
    achievementsJson,
    snapshot.achievements,
  );
  const visibleAchievements =
    dataMode === "live"
      ? snapshot.achievements.map((item) => ({
          ...item,
          unlocked: storedAchievements.includes(item.id),
        }))
      : achievements;

  useEffect(() => {
    if (dataMode !== "live" || !hasBusiness) return;
    let active = true;
    const sync = async () => {
      try {
        const current = buildLiveHasilSnapshot(
          7,
          effectiveTradingDate,
          liveLogs,
          [],
        );
        const response = await fetch("/api/achievements", {
          cache: "no-store",
        });
        const existing = (await response.json()) as AchievementsResponse;
        if (!response.ok || !Array.isArray(existing.achievements)) {
          throw new Error(existing.error ?? "Gagal memuat pencapaian.");
        }
        if (active) {
          setStoredAchievements(
            existing.achievements
              .filter((item) => item.unlocked_at !== null)
              .map((item) => item.metric_type)
              .filter((id): id is string => typeof id === "string"),
          );
        }

        const unlockedIds = current.achievements
          .filter((item) => item.unlocked)
          .map((item) => item.id);
        const savedResponse = await fetch("/api/achievements", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ unlockedIds }),
        });
        const saved = (await savedResponse.json()) as AchievementsResponse;
        if (!savedResponse.ok || !Array.isArray(saved.achievements)) {
          throw new Error(saved.error ?? "Gagal menyimpan pencapaian.");
        }
        if (active) {
          setStoredAchievements(
            saved.achievements
              .filter((item) => item.unlocked_at !== null)
              .map((item) => item.metric_type)
              .filter((id): id is string => typeof id === "string"),
          );
        }
      } catch (error) {
        if (active) {
          setSaveError(
            error instanceof Error
              ? error.message
              : "Pencapaian gagal disinkronkan.",
          );
        }
      }
    };
    void sync();
    return () => {
      active = false;
    };
  }, [dataMode, effectiveTradingDate, hasBusiness, liveLogs]);

  const handleCostChange = (menuId: string, rawValue: string) => {
    const digits = rawValue.replace(/[^0-9]/g, "");
    setCostDrafts((prev) => ({ ...prev, [menuId]: digits }));
    // Nilai belum jelas (kolom dikosongkan) tidak dianggap nol. Estimasi
    // tetap memakai biaya terakhir yang valid sampai pengguna mengisi angka.
    if (digits === "") {
      return;
    }
    if (dataMode === "live") return;
    const parsed = Number.parseInt(digits, 10);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return;
    }
    try {
      const nextMap: Record<string, number> = {};
      for (const item of menuCosts) {
        nextMap[item.id] = item.id === menuId ? parsed : item.unitCost;
      }
      window.localStorage.setItem(COST_STORAGE_KEY, JSON.stringify(nextMap));
      window.dispatchEvent(new Event("pas:storage"));
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Biaya menu gagal disimpan di perangkat ini.",
      );
    }
  };

  const handleCostBlur = async (menuId: string) => {
    const raw = costDrafts[menuId];
    if (dataMode === "live" && raw !== undefined && raw !== "") {
      const cost = Number.parseInt(raw, 10);
      if (!Number.isSafeInteger(cost) || cost < 0) {
        setSaveError("Biaya per satuan harus berupa angka nol atau lebih.");
        return;
      }
      try {
        const response = await fetch(`/api/menus/${menuId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ estimated_cost: cost }),
        });
        const result = (await response.json()) as {
          menu?: Tables<"menus">;
          error?: string;
        };
        if (!response.ok || !result.menu) {
          throw new Error(result.error ?? "Biaya menu gagal disimpan.");
        }
        const savedMenu = result.menu;
        setLiveMenus((current) =>
          current.map((menu) =>
            menu.id === savedMenu.id ? savedMenu : menu,
          ),
        );
        setSaveError(null);
      } catch (error) {
        setSaveError(
          error instanceof Error ? error.message : "Biaya menu gagal disimpan.",
        );
        return;
      }
    }

    setCostDrafts((prev) => {
      if (!(menuId in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[menuId];
      return next;
    });
  };

  if (dataMode === "loading") {
    return (
      <div
        className="pas-skeleton-stack"
        aria-busy="true"
        aria-label="Memuat hasil usaha"
      >
        <div className="pas-skeleton-block" style={{ height: 48, maxWidth: 280 }} />
        <div className="pas-skeleton-grid">
          <div className="pas-skeleton-block" style={{ height: 120 }} />
          <div className="pas-skeleton-block" style={{ height: 120 }} />
          <div className="pas-skeleton-block" style={{ height: 120 }} />
        </div>
        <div className="pas-skeleton-block" style={{ height: 220 }} />
      </div>
    );
  }

  if (dataMode === "error") {
    return (
      <div className="pas-hasil-wrap" aria-live="polite">
        <p className="pas-hasil-empty" role="alert">
          {loadError ?? "Hasil usaha gagal dimuat."}
        </p>
        <button
          type="button"
          className="pas-btn pas-btn--primary"
          onClick={() => window.location.reload()}
        >
          Coba lagi
        </button>
      </div>
    );
  }

  if (
    emptyMode ||
    (dataMode === "live" && snapshot.recordedDays === 0)
  ) {
    return (
      <div className="pas-hasil-wrap">
        <div className="pas-hasil-head">
          <div>
            <p className="pas-hasil-eyebrow">Hasil usaha</p>
            <h1>Dampak &amp; pencatatan harian</h1>
          </div>
          {dataMode === "demo" ? (
            <button
              type="button"
              className="pas-btn pas-btn--ghost"
              onClick={() => setEmptyMode(false)}
            >
              Kembali ke data contoh
            </button>
          ) : null}
        </div>

        <section className="pas-hasil-empty" aria-label="Belum ada cukup catatan">
          {saveError ? (
            <p className="pas-hasil-desc" role="alert">
              {saveError}
            </p>
          ) : null}
          <span className="pas-hasil-empty-icon" aria-hidden="true">
            <Icon name="calendar" size={32} />
          </span>
          <h2>Belum ada catatan harian untuk dibandingkan.</h2>
          <p>
            Catat penjualan harianmu dulu agar grafik pemanfaatan sisa dan
            penghematan mulai terisi otomatis.
          </p>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: 10,
              marginTop: 6,
            }}
          >
            <Link href="/catat" className="pas-btn pas-btn--primary">
              <Icon name="plus" size={16} />
              Catat hari ini
            </Link>
            <Link href="/prediksi" className="pas-btn pas-btn--ghost">
              Simulasi prediksi &amp; cuaca
            </Link>
            <Link href="/laporan" className="pas-btn pas-btn--ghost">
              Buka laporan omzet
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const totalLeftover =
    snapshot.utilization.shared +
    snapshot.utilization.self +
    snapshot.utilization.stored +
    snapshot.utilization.wasted;
  const utilizedCount =
    snapshot.utilization.shared +
    snapshot.utilization.self +
    snapshot.utilization.stored;
  const comparison = computePeriodComparison(snapshot);
  const wastedCost = computeWastedCostEstimate(menuCosts);
  const salesSummary = summarizeDailySales(snapshot.dailySales);
  const maxBar = Math.max(
    1,
    ...snapshot.dailySales.map((d) => Math.max(d.sold ?? 0, d.made ?? 0)),
  );
  const maxWasted = Math.max(
    1,
    comparison.previousWasted,
    comparison.currentWasted,
  );
  const comparePercentText =
    comparison.deltaPercent !== null
      ? ` (${Math.abs(comparison.deltaPercent)}%)`
      : "";
  const compareBadgeText =
    comparison.deltaPortions > 0
      ? `Terbuang turun ${comparison.deltaPortions} porsi${comparePercentText}`
      : comparison.deltaPortions < 0
        ? `Terbuang naik ${Math.abs(comparison.deltaPortions)} porsi${comparePercentText}`
        : `Terbuang tetap ${comparison.currentWasted} porsi`;
  const compareBadgeIcon =
    comparison.deltaPortions > 0
      ? "arrow-down-right"
      : comparison.deltaPortions < 0
        ? "arrow-up-right"
        : "minus";

  return (
    <div className="pas-hasil-wrap">
      {saveError ? (
        <p className="pas-hasil-desc" role="alert">
          {saveError}
        </p>
      ) : null}
      <header className="pas-hasil-head">
        <div>
          <div className="pas-hasil-title-row">
            <p className="pas-hasil-eyebrow">Hasil</p>
            {dataMode === "demo" ? (
              <span className="pas-hasil-demo-tag">contoh</span>
            ) : null}
          </div>
          <h1>Pemanfaatan sisa &amp; hasil usaha</h1>
          <p className="pas-hasil-sub">
            Fokus pada sisa yang tercatat terpakai dan peluang yang masih bisa
            dikurangi, tanpa klaim penghematan tanpa bukti.
          </p>
        </div>

        <div className="pas-hasil-controls">
          <div className="pas-hasil-period" role="group" aria-label="Pilih periode">
            <button
              type="button"
              className={cn("pas-period-btn", period === 7 && "is-active")}
              onClick={() => setPeriod(7)}
            >
              7 hari
            </button>
            <button
              type="button"
              className={cn("pas-period-btn", period === 14 && "is-active")}
              onClick={() => setPeriod(14)}
            >
              14 hari
            </button>
          </div>
          {dataMode === "demo" ? (
            <button
              type="button"
              className="pas-btn pas-btn--ghost"
              onClick={() => setEmptyMode(true)}
            >
              Lihat empty state
            </button>
          ) : null}
        </div>
      </header>

      <section className="pas-hasil-grid" aria-label="Ringkasan pemanfaatan sisa">
        <article className="pas-hasil-card is-primary">
          <div className="pas-hasil-card-head">
            <h2>Pemanfaatan sisa tercatat</h2>
            {dataMode === "demo" ? (
              <span className="pas-hasil-demo-tag">contoh</span>
            ) : null}
          </div>
          <div className="pas-hasil-big">
            <strong>{utilizedCount}</strong>
            <span>dari {totalLeftover} porsi sisa dimanfaatkan</span>
          </div>
          <ul className="pas-hasil-breakdown">
            <li>
              <span>Dibagikan</span>
              <strong>{snapshot.utilization.shared} porsi</strong>
            </li>
            <li>
              <span>Dipakai sendiri</span>
              <strong>{snapshot.utilization.self} porsi</strong>
            </li>
            <li>
              <span>Disimpan layak jual</span>
              <strong>{snapshot.utilization.stored} porsi</strong>
            </li>
          </ul>
        </article>

        <article className="pas-hasil-card">
          <div className="pas-hasil-card-head">
            <h2>Perbandingan dua periode</h2>
            {dataMode === "demo" ? (
              <span className="pas-hasil-demo-tag">contoh</span>
            ) : null}
          </div>

          {comparison.canCompare ? (
            <div className="pas-hasil-compare">
              <div
                className={cn(
                  "pas-hasil-compare-badge",
                  comparison.deltaPortions < 0 && "is-up",
                )}
              >
                <Icon name={compareBadgeIcon} size={16} />
                <span>{compareBadgeText}</span>
              </div>
              <div className="pas-compare-bars">
                <div className="pas-compare-row">
                  <span>Periode lalu</span>
                  <div className="pas-compare-track">
                    <div
                      className="pas-compare-fill is-prev"
                      style={{
                        width: `${Math.round(
                          (comparison.previousWasted / maxWasted) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                  <strong>{comparison.previousWasted} porsi</strong>
                </div>
                <div className="pas-compare-row">
                  <span>Periode ini</span>
                  <div className="pas-compare-track">
                    <div
                      className="pas-compare-fill is-curr"
                      style={{
                        width: `${Math.round(
                          (comparison.currentWasted / maxWasted) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                  <strong>{comparison.currentWasted} porsi</strong>
                </div>
              </div>
            </div>
          ) : (
            <div className="pas-hasil-wait">
              <Icon name="clock" size={20} />
              <p>
                {comparison.reason ??
                  "Perbandingan menunggu kedua periode memiliki catatan lengkap."}
              </p>
            </div>
          )}
        </article>
      </section>

      <section className="pas-hasil-card" aria-labelledby="hasil-reducible-title">
        <div className="pas-hasil-card-head">
          <div>
            <div className="pas-hasil-title-row">
              <h2 id="hasil-reducible-title">Yang masih bisa dikurangi</h2>
              {dataMode === "demo" ? (
                <span className="pas-hasil-demo-tag">contoh</span>
              ) : null}
            </div>
            <p className="pas-hasil-desc">
              Estimasi biaya terbuang dihitung dari biaya menu saat ini. Ubah
              biaya per satuan di bawah untuk memperbarui estimasi, sementara
              jumlah makanan tercatat tetap sama. Nilai ini adalah estimasi
              biaya makanan yang terbuang, bukan penghematan aktual.
            </p>
          </div>
          <div className="pas-hasil-wasted-total">
            <span>
              Estimasi biaya untuk {snapshot.utilization.wasted} porsi terbuang
            </span>
            <strong>{formatRupiahId(wastedCost)}</strong>
          </div>
        </div>

        <div className="pas-cost-list">
          {menuCosts.map((item) => (
            <div key={item.id} className="pas-cost-row">
              <div className="pas-cost-info">
                <strong>{item.name}</strong>
                <span>{item.wastedPortions} porsi terbuang</span>
              </div>
              <label className="pas-cost-input-wrap">
                <span>Biaya/satuan (Rp)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  aria-label={`Biaya per satuan ${item.name} dalam rupiah`}
                  value={costDrafts[item.id] ?? item.unitCost}
                  onChange={(e) => handleCostChange(item.id, e.target.value)}
                  onBlur={() => handleCostBlur(item.id)}
                />
              </label>
              <div className="pas-cost-subtotal">
                {formatRupiahId(item.unitCost * item.wastedPortions)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="pas-hasil-card" aria-labelledby="hasil-sales-title">
        <div className="pas-hasil-card-head">
          <div>
            <div className="pas-hasil-title-row">
              <h2 id="hasil-sales-title">
                Penjualan harian &amp; kelengkapan catatan
              </h2>
              {dataMode === "demo" ? (
                <span className="pas-hasil-demo-tag">contoh</span>
              ) : null}
            </div>
            <p className="pas-hasil-desc">
              {salesSummary.recordedDays} dari {salesSummary.totalDays} hari
              tercatat ({salesSummary.earlySellOutCount} kali habis lebih awal).
              Hari tanpa catatan tidak dianggap penjualan nol.
            </p>
          </div>
          <div className="pas-hasil-sales-meta">
            <span>Rata-rata hari tercatat</span>
            <strong>
              {salesSummary.averagePerRecordedDay !== null
                ? `${salesSummary.averagePerRecordedDay} porsi`
                : "Belum ada"}
            </strong>
          </div>
        </div>

        <div
          className="pas-sales-bars"
          role="list"
          aria-label="Grafik penjualan harian"
        >
          {snapshot.dailySales.map((day) => {
            const unrecorded = day.sold === null;
            const heightPct = unrecorded
              ? 0
              : Math.max(12, Math.round(((day.sold ?? 0) / maxBar) * 100));
            return (
              <div
                key={day.id}
                className="pas-sales-col"
                role="listitem"
                aria-label={
                  unrecorded
                    ? `${day.label}: belum dicatat`
                    : `${day.label}: ${day.sold} terjual${
                        day.soldOutEarly ? ", habis lebih awal" : ""
                      }`
                }
              >
                <div className="pas-sales-bar-area">
                  {unrecorded ? (
                    <span
                      className="pas-sales-missing"
                      title={`${day.label}: belum dicatat`}
                    >
                      -
                    </span>
                  ) : (
                    <div
                      className={cn(
                        "pas-sales-bar",
                        day.soldOutEarly && "is-early",
                      )}
                      style={{ height: `${heightPct}%` }}
                      title={`${day.label}: ${day.sold} terjual${
                        day.soldOutEarly ? " (habis lebih awal)" : ""
                      }`}
                    />
                  )}
                </div>
                <span className="pas-sales-val">
                  {unrecorded
                    ? "Belum"
                    : `${day.sold}${day.soldOutEarly ? " *" : ""}`}
                </span>
                <span className="pas-sales-lbl">{day.label}</span>
              </div>
            );
          })}
        </div>
        <div className="pas-sales-legend" aria-label="Keterangan grafik penjualan">
          <span className="pas-sales-legend-item">
            <span className="pas-sales-swatch" aria-hidden="true" />
            Terjual dalam satu hari
          </span>
          <span className="pas-sales-legend-item">
            <span
              className="pas-sales-swatch is-early"
              aria-hidden="true"
            />
            Bertanda * : habis lebih awal
          </span>
          <span className="pas-sales-legend-item">
            <span className="pas-sales-swatch is-missing" aria-hidden="true">
              -
            </span>
            Belum dicatat, tidak dihitung sebagai nol
          </span>
        </div>
      </section>

      <section className="pas-hasil-grid" aria-label="Streak dan tautan lanjutan">
        <article className="pas-hasil-card">
          <div className="pas-hasil-card-head">
            <div className="pas-hasil-title-row">
              <h2>Streak &amp; pencapaian</h2>
              {dataMode === "demo" ? (
                <span className="pas-hasil-demo-tag">contoh</span>
              ) : null}
            </div>
            <span className="pas-streak-pill">
              <Icon name="streak" size={16} />
              {snapshot.streakDays} hari konsisten
            </span>
          </div>
          <p className="pas-hasil-desc">
            {dataMode === "demo"
              ? "Data contoh. Streak dan pencapaian hanya tersimpan di perangkat ini."
              : "Pencapaian yang sudah diraih disimpan pada profil usahamu."}
          </p>
          <ul className="pas-achievement-list">
            {visibleAchievements.map((item) => (
              <li
                key={item.id}
                className={cn(
                  "pas-achievement-item",
                  !item.unlocked && "is-locked",
                )}
              >
                <span className="pas-achievement-icon" aria-hidden="true">
                  <Icon
                    name={item.unlocked ? "trophy" : "clock"}
                    size={16}
                  />
                </span>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.desc}</p>
                  <span className="pas-achievement-status">
                    {item.unlocked ? "Tercapai" : "Belum tercapai"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </article>

        <article className="pas-hasil-card">
          <div className="pas-hasil-card-head">
            <h2>Alat analisis lainnya</h2>
          </div>
          <div className="pas-hasil-links">
            <Link href="/laporan" className="pas-hasil-link-row">
              <span>Laporan omzet &amp; menu terlaris</span>
              <Icon name="chevron-right" size={16} />
            </Link>
            <Link href="/prediksi" className="pas-hasil-link-row">
              <span>Simulasi prediksi &amp; cuaca</span>
              <Icon name="chevron-right" size={16} />
            </Link>
            <Link href="/order" className="pas-hasil-link-row">
              <span>Daftar pre-order &amp; pesanan</span>
              <Icon name="chevron-right" size={16} />
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
