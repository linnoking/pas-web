"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";
import {
  buildDemoHasilSnapshot,
  computePeriodComparison,
  computeWastedCostEstimate,
  formatRupiahId,
  summarizeDailySales,
  type HasilAchievement,
  type HasilMenuCost,
  type HasilPeriod,
} from "@/lib/hasil";

const COST_STORAGE_KEY = "pas:menu-costs";
const ACHIEVEMENT_STORAGE_KEY = "pas:achievements";
const EMPTY_COST_JSON = "{}";
const EMPTY_ACHIEVEMENTS_JSON = "[]";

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
    const parsed = JSON.parse(raw) as HasilAchievement[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export default function HasilUsaha() {
  const [period, setPeriod] = useState<HasilPeriod>(7);
  const [emptyMode, setEmptyMode] = useState(false);

  const snapshot = buildDemoHasilSnapshot(period);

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

  const costOverrides = parseCostOverrides(costJson);
  const menuCosts: HasilMenuCost[] = snapshot.menuCosts.map((item) =>
    typeof costOverrides[item.id] === "number" && costOverrides[item.id] >= 0
      ? { ...item, unitCost: costOverrides[item.id] }
      : item,
  );
  const achievements = parseAchievements(
    achievementsJson,
    snapshot.achievements,
  );

  const handleCostChange = (menuId: string, rawValue: string) => {
    const parsed = Math.max(0, Number.parseInt(rawValue || "0", 10) || 0);
    try {
      const nextMap: Record<string, number> = {};
      for (const item of menuCosts) {
        nextMap[item.id] = item.id === menuId ? parsed : item.unitCost;
      }
      window.localStorage.setItem(COST_STORAGE_KEY, JSON.stringify(nextMap));
      window.dispatchEvent(new Event("pas:storage"));
    } catch {
      // Ignore storage errors in demo mode.
    }
  };

  if (emptyMode) {
    return (
      <div className="pas-hasil-wrap">
        <div className="pas-hasil-head">
          <div>
            <p className="pas-hasil-eyebrow">Hasil usaha</p>
            <h1>Dampak &amp; pencatatan harian</h1>
          </div>
          <button
            type="button"
            className="pas-btn pas-btn--ghost"
            onClick={() => setEmptyMode(false)}
          >
            Kembali ke data contoh
          </button>
        </div>

        <section className="pas-hasil-empty" aria-label="Belum ada cukup catatan">
          <span className="pas-hasil-empty-icon" aria-hidden="true">
            <Icon name="calendar" size={32} />
          </span>
          <h2>Catatan belum cukup untuk melihat hasil dan perbandingan.</h2>
          <p>
            Kita mulai pelan-pelan. Catat beberapa hari dulu agar pemanfaatan
            sisa dan tren penjualanmu terlihat tanpa tebakan.
          </p>
          <Link href="/order" className="pas-btn pas-btn--primary">
            <Icon name="plus" size={16} />
            Catat hari ini
          </Link>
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

  return (
    <div className="pas-hasil-wrap">
      <header className="pas-hasil-head">
        <div>
          <div className="pas-hasil-title-row">
            <p className="pas-hasil-eyebrow">Hasil</p>
            <span className="pas-hasil-demo-tag">contoh</span>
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
          <button
            type="button"
            className="pas-btn pas-btn--ghost"
            onClick={() => setEmptyMode(true)}
          >
            Lihat empty state
          </button>
        </div>
      </header>

      <section className="pas-hasil-grid" aria-label="Ringkasan pemanfaatan sisa">
        <article className="pas-hasil-card is-primary">
          <div className="pas-hasil-card-head">
            <h2>Pemanfaatan sisa tercatat</h2>
            <span className="pas-hasil-demo-tag">contoh</span>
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
            <span className="pas-hasil-demo-tag">contoh</span>
          </div>

          {comparison.canCompare && comparison.deltaPortions > 0 ? (
            <div className="pas-hasil-compare">
              <div className="pas-hasil-compare-badge">
                <Icon name="arrow-down-right" size={16} />
                <span>
                  Terbuang turun {comparison.deltaPortions} porsi (
                  {comparison.deltaPercent}%)
                </span>
              </div>
              <div className="pas-compare-bars">
                <div className="pas-compare-row">
                  <span>Periode lalu</span>
                  <div className="pas-compare-track">
                    <div
                      className="pas-compare-fill is-prev"
                      style={{ width: "100%" }}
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
                          (comparison.currentWasted /
                            Math.max(1, comparison.previousWasted)) *
                            100,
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
            <h2 id="hasil-reducible-title">Yang masih bisa dikurangi</h2>
            <p className="pas-hasil-desc">
              Estimasi biaya terbuang dihitung dari biaya menu saat ini. Ubah
              biaya per satuan di bawah untuk memperbarui estimasi, sementara
              jumlah makanan tercatat tetap sama.
            </p>
          </div>
          <div className="pas-hasil-wasted-total">
            <span>{snapshot.utilization.wasted} porsi terbuang</span>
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
                  type="number"
                  min={0}
                  step={500}
                  value={item.unitCost}
                  onChange={(e) => handleCostChange(item.id, e.target.value)}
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
            <h2 id="hasil-sales-title">
              Penjualan harian &amp; kelengkapan catatan
            </h2>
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
              <div key={day.id} className="pas-sales-col" role="listitem">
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
                  {unrecorded ? "Kosong" : `${day.sold}`}
                </span>
                <span className="pas-sales-lbl">{day.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="pas-hasil-grid" aria-label="Streak dan tautan lanjutan">
        <article className="pas-hasil-card">
          <div className="pas-hasil-card-head">
            <h2>Streak &amp; pencapaian</h2>
            <span className="pas-streak-pill">
              <Icon name="streak" size={16} />
              {snapshot.streakDays} hari konsisten
            </span>
          </div>
          <ul className="pas-achievement-list">
            {achievements.map((item) => (
              <li key={item.id} className="pas-achievement-item">
                <span className="pas-achievement-icon" aria-hidden="true">
                  <Icon name="trophy" size={16} />
                </span>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.desc}</p>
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
