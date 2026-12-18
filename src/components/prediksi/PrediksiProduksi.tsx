"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import PageHead from "@/components/pages/PageHead";
import { cn } from "@/lib/cn";
import type { ForecastResponse } from "@/lib/ml/schemas";
import "./prediksi.css";

type WeatherScenarioKey = "cerah" | "hujan_ringan" | "hujan_deras";

const WEATHER_OPTIONS: Array<{
  id: WeatherScenarioKey;
  label: string;
  delta: string;
  icon: IconName;
}> = [
  { id: "cerah", label: "Cerah", delta: "+5%", icon: "sun" },
  { id: "hujan_ringan", label: "Hujan ringan", delta: "-8%", icon: "cloud" },
  { id: "hujan_deras", label: "Hujan deras", delta: "-20%", icon: "cloud-rain" },
];

const nf = new Intl.NumberFormat("id-ID");

function n(value: number) {
  return nf.format(value);
}

export default function PrediksiProduksi() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tradingDate, setTradingDate] = useState("");
  const [menuCount, setMenuCount] = useState(0);
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string>("");
  const [scenario, setScenario] = useState<WeatherScenarioKey>("cerah");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const logRes = await fetch("/api/daily-logs?days=7", {
          cache: "no-store",
        });
        if (!active) return;
        if (logRes.status === 401) {
          setError("Silakan masuk ke akun Anda untuk melihat prediksi produksi.");
          setLoading(false);
          return;
        }
        const logBody = (await logRes.json()) as {
          businessId?: string | null;
          tradingDate?: string | null;
          menus?: Array<{ id: string }>;
          error?: string;
        };
        if (!active) return;
        if (!logRes.ok) {
          throw new Error(logBody.error ?? "Gagal memuat data usaha.");
        }

        const activeMenus = logBody.menus ?? [];
        setMenuCount(activeMenus.length);
        const targetDate =
          logBody.tradingDate ?? new Date().toISOString().slice(0, 10);
        setTradingDate(targetDate);

        if (!logBody.businessId || activeMenus.length === 0) {
          setForecast(null);
          setLoading(false);
          return;
        }

        const recRes = await fetch("/api/forecast/recommend", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            businessId: logBody.businessId,
            targetDate,
          }),
        });
        const recBody = (await recRes.json()) as {
          source?: string;
          data?: ForecastResponse;
          error?: string;
        };
        if (!active) return;
        if (!recRes.ok || !recBody.data) {
          throw new Error(
            recBody.error ?? "Gagal menghitung rekomendasi produksi.",
          );
        }

        setForecast(recBody.data);
        setSourceLabel(
          recBody.source === "ml_service"
            ? "Mesin ML PAS (live)"
            : "Estimasi lokal sementara",
        );
        setError(null);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memuat prediksi produksi.",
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

  const items = useMemo(() => {
    if (!forecast) return [];
    return forecast.menu_recommendations.map((rec) => {
      const qty =
        scenario === "cerah"
          ? (rec.scenarios?.cerah ?? rec.recommended_production)
          : scenario === "hujan_ringan"
            ? (rec.scenarios?.ringan ?? rec.recommended_production)
            : (rec.scenarios?.deras ?? rec.recommended_production);
      return { ...rec, activeQty: qty };
    });
  }, [forecast, scenario]);

  const totalRecommended = useMemo(
    () => items.reduce((sum, item) => sum + item.activeQty, 0),
    [items],
  );

  return (
    <section className="flow prediksi-page">
      <PageHead
        eyebrow="Hasil · Prediksi"
        title="Prediksi & simulasi cuaca"
        lede="Saran produksi tambahan dari riwayat penjualan, stok layak jual, dan skenario cuaca."
        side={
          <span className="flow-badge">
            <Icon name="bulb" size={16} />
            <strong>{n(totalRecommended)}</strong> porsi disarankan
          </span>
        }
      />

      {error ? (
        <div className="flow-card">
          <p className="flow-error">{error}</p>
        </div>
      ) : loading ? (
        <div className="pas-skeleton-stack" aria-busy="true">
          <div className="pas-skeleton-block" style={{ height: 148 }} />
          <div className="pas-skeleton-block" style={{ height: 200 }} />
        </div>
      ) : menuCount === 0 ? (
        <div className="flow-card">
          <div className="flow-card-head">
            <div>
              <h2>Belum ada menu untuk diprediksi</h2>
              <p>
                Tambahkan menu di halaman Kelola Menu agar PAS dapat menghitung
                saran produksi untuk usaha Anda.
              </p>
            </div>
            <Link href="/usaha/menu" className="flow-btn flow-btn--primary">
              Tambah menu
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flow-card" style={{ marginBottom: 16 }}>
            <div className="flow-card-head">
              <div>
                <h2>Simulasi skenario cuaca ({tradingDate})</h2>
                <p>Sumber: <strong>{sourceLabel}</strong></p>
              </div>
              <button
                type="button"
                className="flow-btn flow-btn--ghost is-small"
                onClick={() => {
                  setLoading(true);
                  setError(null);
                  setReloadTick((k) => k + 1);
                }}
              >
                Hitung ulang
              </button>
            </div>

            <div className="flow-choices prediksi-choices">
              {WEATHER_OPTIONS.map((opt) => {
                const selected = scenario === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setScenario(opt.id)}
                    className={cn("flow-choice", selected && "is-selected")}
                  >
                    <Icon name={opt.icon} size={16} />
                    <span>
                      <strong>{opt.label}</strong>
                      <small>Pengali awal {opt.delta}</small>
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="flow-help" style={{ marginTop: 10 }}>
              Angka +5%, -8%, dan -20% adalah estimasi pengali cuaca awal untuk
              simulasi sebelum data riwayat penjualan mencukupi (kurang dari 28
              hari). Setelah riwayat rutin terkumpul, mesin ML PAS menyesuaikan
              pengaruh cuaca Open-Meteo secara otomatis per menu.
            </p>
          </div>

          <div style={{ display: "grid", gap: 14 }}>
            {items.map((rec) => (
              <article key={rec.menu_id} className="flow-card">
                <div className="flow-card-head">
                  <div>
                    <h2>{rec.name}</h2>
                    <p>
                      Perkiraan terjual {n(rec.predicted_sales)} · Rentang aman{" "}
                      {n(rec.min_production)}-{n(rec.max_production)} porsi
                    </p>
                  </div>
                  <span className="flow-badge">
                    <strong>{n(rec.activeQty)}</strong> porsi tambahan
                  </span>
                </div>

                {rec.explanation_text ? (
                  <p
                    style={{
                      fontSize: 13,
                      color: "var(--mid)",
                      lineHeight: 1.55,
                      marginBottom: 12,
                    }}
                  >
                    {rec.explanation_text}
                  </p>
                ) : null}

                {rec.key_factors && rec.key_factors.length > 0 ? (
                  <ul
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(210px, 1fr))",
                      gap: 8,
                    }}
                  >
                    {rec.key_factors.map((f, idx) => (
                      <li
                        key={`${rec.menu_id}-factor-${idx}`}
                        style={{
                          padding: "10px 12px",
                          borderRadius: 10,
                          border: "1px solid var(--line)",
                          background: "var(--paper)",
                          fontSize: 12,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 8,
                            fontWeight: 700,
                            color: "var(--ink)",
                          }}
                        >
                          <span>{f.label}</span>
                          <span style={{ color: "var(--primary-strong)" }}>
                            {f.impact}
                          </span>
                        </div>
                        {f.evidence ? (
                          <p
                            style={{
                              marginTop: 4,
                              color: "var(--mid)",
                              fontSize: 11.5,
                            }}
                          >
                            {f.evidence}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
