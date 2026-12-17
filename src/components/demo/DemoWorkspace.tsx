"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CloudLightning,
  CloudOff,
  CloudRain,
  Sun,
} from "lucide-react";
import SmoothScrollProvider from "@/components/motion/SmoothScrollProvider";
import "@/components/shell/shell.css";
import "./demo.css";
import {
  getWarungBuSariDemo,
  type DemoWeatherOption,
  type DemoWorkspacePayload,
} from "@/lib/demo/warung-bu-sari";

gsap.registerPlugin(ScrollTrigger);

const WEATHER_OPTIONS: Array<{
  key: DemoWeatherOption;
  label: string;
  delta: string;
}> = [
  { key: "cerah", label: "Cerah", delta: "+5%" },
  { key: "ringan", label: "Hujan ringan", delta: "-8%" },
  { key: "deras", label: "Hujan deras", delta: "-20%" },
  { key: "unavailable", label: "Netral", delta: "0%" },
];

const REASON_LABELS: Record<string, string> = {
  waste: "Dibuang",
  donated: "Dibagikan",
  personal: "Dipakai sendiri",
  other: "Lainnya",
};

function formatShortRupiah(value: number): string {
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function WeatherIcon({ option }: { option: DemoWeatherOption }) {
  if (option === "cerah") return <Sun size={15} aria-hidden="true" />;
  if (option === "ringan") return <CloudRain size={15} aria-hidden="true" />;
  if (option === "deras")
    return <CloudLightning size={15} aria-hidden="true" />;
  return <CloudOff size={15} aria-hidden="true" />;
}

export default function DemoWorkspace({
  initialData,
}: {
  initialData: DemoWorkspacePayload;
}) {
  const prefersReducedMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);

  const initialOption: DemoWeatherOption =
    initialData.weather.source === "unavailable"
      ? "unavailable"
      : initialData.weather.weatherCategory === "deras"
        ? "deras"
        : initialData.weather.weatherCategory === "ringan"
          ? "ringan"
          : "cerah";

  const [weatherOption, setWeatherOption] =
    useState<DemoWeatherOption>(initialOption);
  const [selectedMenuId, setSelectedMenuId] = useState<string>(
    initialData.menus[0]?.id ?? "",
  );
  const [showExplain, setShowExplain] = useState(false);
  const [showAllLogs, setShowAllLogs] = useState(false);

  const data = useMemo(
    () => getWarungBuSariDemo(initialData.asOfDate, weatherOption),
    [initialData.asOfDate, weatherOption],
  );

  const selectedRecommendation =
    data.recommendations.find((r) => r.menuId === selectedMenuId) ??
    data.recommendations[0];
  const selectedLogs = data.recentLogsByMenu[selectedRecommendation.menuId] ?? [];
  const visibleLogs = showAllLogs ? selectedLogs : selectedLogs.slice(0, 5);

  const totalRecommended = useMemo(
    () =>
      data.recommendations.reduce(
        (sum, item) => sum + item.recommendedProduction,
        0,
      ),
    [data.recommendations],
  );

  useEffect(() => {
    if (prefersReducedMotion || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".demo-reveal",
        { opacity: 0, y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.4,
          stagger: 0.05,
          ease: "power2.out",
          clearProps: "transform",
        },
      );
    }, rootRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <SmoothScrollProvider>
      <div ref={rootRef} className="pas-app">
        <a className="pas-skip" href="#konten-demo">
          Lewati ke konten demo
        </a>

        <header className="pas-topbar">
          <div className="pas-topbar-inner">
            <div className="pas-topbar-left">
              <Link
                href="/"
                className="pas-brand"
                aria-label="PAS - Halaman utama"
              >
                <span className="pas-brand-mark" aria-hidden="true">
                  <Image
                    src="/images/pas-logo.jpg"
                    alt=""
                    width={38}
                    height={38}
                    className="pas-brand-img"
                    priority
                  />
                </span>
                <span className="pas-brand-name">PAS</span>
              </Link>

              <div className="pas-biz">
                <span className="pas-biz-pill">
                  <span className="pas-biz-dot" aria-hidden="true" />
                  <span className="pas-biz-label">
                    {data.business.name} · Demo
                  </span>
                </span>
              </div>
            </div>

            <nav className="pas-nav-pills" aria-label="Navigasi mode demo">
              <span className="pas-pill-tab is-active" aria-current="page">
                Demo
              </span>
              <Link href="/" className="pas-pill-tab">
                Beranda
              </Link>
              <Link href="/login" className="pas-pill-tab">
                Masuk
              </Link>
            </nav>

            <div className="pas-topbar-right">
              <Link href="/register" className="demo-btn-dark">
                Mulai usaha saya
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        <main id="konten-demo" className="demo-flow">
          <header className="demo-head demo-reveal">
            <div className="demo-head-main">
              <p className="demo-eyebrow">
                Mode Demo · {data.asOfDate}
              </p>
              <h1>Rencana hari ini</h1>
            </div>

            <div
              role="group"
              aria-label="Pilih skenario cuaca demo"
              className="demo-weather-pills"
            >
              {WEATHER_OPTIONS.map((opt) => {
                const selected = weatherOption === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setWeatherOption(opt.key)}
                    aria-pressed={selected}
                    className={`demo-weather-pill${selected ? " is-selected" : ""}`}
                  >
                    <WeatherIcon option={opt.key} />
                    <span>{opt.label}</span>
                    <small>{opt.delta}</small>
                  </button>
                );
              })}
            </div>
          </header>

          <ul
            className="demo-stats demo-reveal"
            aria-label="Ringkasan demo"
          >
            <li className="demo-stat is-primary">
              <div className="demo-stat-left">
                <span className="demo-stat-label">Total saran</span>
                <span className="demo-stat-value">{totalRecommended} porsi</span>
              </div>
              <span className="demo-stat-tag">
                {data.weather.weatherCondition}
              </span>
            </li>

            <li className="demo-stat">
              <div className="demo-stat-left">
                <span className="demo-stat-label">Data contoh</span>
                <span className="demo-stat-value">
                  {data.summary.totalDays} hari
                </span>
              </div>
              <span className="demo-stat-tag">5 menu</span>
            </li>

            <li className="demo-stat">
              <div className="demo-stat-left">
                <span className="demo-stat-label">Biaya terbuang</span>
                <span className="demo-stat-value">
                  {formatShortRupiah(data.summary.estimatedWasteCostIdr)}
                </span>
              </div>
              <span className="demo-stat-tag">
                {data.summary.stockoutEvents}x habis
              </span>
            </li>
          </ul>

          <div className="demo-workbench demo-reveal">
            <section className="demo-card" aria-labelledby="demo-plan-title">
              <div className="demo-card-head">
                <h2 id="demo-plan-title">5 Menu</h2>
                <span className="demo-chip">Klik menu</span>
              </div>

              <div className="demo-menu-list">
                {data.recommendations.map((rec) => {
                  const isSelected =
                    rec.menuId === selectedRecommendation.menuId;
                  return (
                    <button
                      key={rec.menuId}
                      type="button"
                      onClick={() => setSelectedMenuId(rec.menuId)}
                      aria-pressed={isSelected}
                      className={`demo-menu-row${isSelected ? " is-selected" : ""}`}
                    >
                      <span className="demo-menu-info">
                        <span className="demo-menu-name">{rec.menuName}</span>
                        <span className="demo-menu-meta">
                          Aman {rec.minProduction}-{rec.maxProduction} ·
                          Perkiraan {rec.predictedSales}
                        </span>
                      </span>
                      <span className="demo-menu-qty">
                        <strong>{rec.recommendedProduction}</strong>
                        <span>{rec.unit}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="demo-col">
              <AnimatePresence mode="wait">
                <motion.section
                  key={`${selectedRecommendation.menuId}-${weatherOption}`}
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 6 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    prefersReducedMotion ? undefined : { opacity: 0, y: -4 }
                  }
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="demo-card"
                  aria-labelledby="demo-detail-title"
                >
                  <div className="demo-detail-hero">
                    <div>
                      <p className="demo-detail-kicker">
                        {selectedRecommendation.category} · Saran produksi
                      </p>
                      <h2 id="demo-detail-title" className="demo-detail-title">
                        {selectedRecommendation.menuName}
                      </h2>
                    </div>
                    <div className="demo-detail-big">
                      <strong>
                        {selectedRecommendation.recommendedProduction}
                      </strong>
                      <span>{selectedRecommendation.unit}</span>
                    </div>
                  </div>

                  <div className="demo-factor-chips" aria-label="Faktor utama">
                    {selectedRecommendation.keyFactors.map((factor) => (
                      <div key={factor.factor} className="demo-factor-chip">
                        <div className="demo-factor-chip-top">
                          <span>{factor.label}</span>
                          <strong>{factor.impact}</strong>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div
                    className="demo-scenarios"
                    aria-label="Perbandingan cuaca"
                  >
                    <div
                      className={`demo-scenario-box${weatherOption === "cerah" ? " is-current" : ""}`}
                    >
                      <span>Cerah</span>
                      <strong>{selectedRecommendation.scenarios.cerah}</strong>
                    </div>
                    <div
                      className={`demo-scenario-box${weatherOption === "ringan" ? " is-current" : ""}`}
                    >
                      <span>Hujan ringan</span>
                      <strong>{selectedRecommendation.scenarios.ringan}</strong>
                    </div>
                    <div
                      className={`demo-scenario-box${weatherOption === "deras" ? " is-current" : ""}`}
                    >
                      <span>Hujan deras</span>
                      <strong>{selectedRecommendation.scenarios.deras}</strong>
                    </div>
                  </div>

                  <div className="demo-disclosure-bar">
                    <button
                      type="button"
                      className="demo-toggle-btn"
                      aria-expanded={showExplain}
                      onClick={() => setShowExplain((v) => !v)}
                    >
                      <span>Kenapa angka ini?</span>
                      {showExplain ? (
                        <ChevronUp size={14} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={14} aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      className="demo-toggle-btn"
                      aria-expanded={showAllLogs}
                      onClick={() => setShowAllLogs((v) => !v)}
                    >
                      <span>
                        {showAllLogs
                          ? "Ringkas riwayat (5 hari)"
                          : "Lihat 14 hari lengkap"}
                      </span>
                      {showAllLogs ? (
                        <ChevronUp size={14} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={14} aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {showExplain ? (
                    <div className="demo-details-box">
                      <p>{selectedRecommendation.explanationText}</p>
                      <ul className="demo-details-list">
                        {selectedRecommendation.keyFactors.map((factor) => (
                          <li key={factor.factor}>
                            <strong>{factor.label} ({factor.impact}):</strong>{" "}
                            {factor.evidence}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <div className="demo-table-wrap">
                    <table className="demo-table">
                      <thead>
                        <tr>
                          <th scope="col">Tanggal</th>
                          <th scope="col">Cuaca</th>
                          <th scope="col" className="is-right">
                            Dibuat
                          </th>
                          <th scope="col" className="is-right">
                            Terjual
                          </th>
                          <th scope="col" className="is-right">
                            Sisa
                          </th>
                          <th scope="col">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleLogs.map((row) => (
                          <tr key={`${row.menuId}-${row.logDate}`}>
                            <td className="demo-table-date">{row.logDate}</td>
                            <td className="demo-table-weather">
                              {row.weatherCategory}
                            </td>
                            <td className="is-right">{row.producedQty}</td>
                            <td className="is-right">{row.soldQty}</td>
                            <td className="is-right">{row.leftoverQty}</td>
                            <td>
                              {row.stockout ? (
                                <span className="demo-status-stockout">
                                  Habis
                                </span>
                              ) : row.removalReason ? (
                                <span className="demo-status-reason">
                                  {REASON_LABELS[row.removalReason] ??
                                    row.removalReason}
                                </span>
                              ) : (
                                <span className="demo-status-ok">Pas</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </motion.section>
              </AnimatePresence>
            </div>
          </div>

          <section
            className="demo-card demo-card--soft demo-cta-strip demo-reveal"
            aria-labelledby="demo-mascot-title"
          >
            <div className="demo-cta-left">
              <span className="demo-mascot-box" aria-hidden="true">
                <Image
                  src="/images/pas-logo.jpg"
                  alt=""
                  width={40}
                  height={40}
                />
              </span>
              <div>
                <h2 id="demo-mascot-title">Pakai data usahamu sendiri?</h2>
                <p>Data di atas adalah contoh 180 hari Warung Bu Sari.</p>
              </div>
            </div>

            <Link href="/register" className="demo-btn-dark">
              Daftar gratis dengan email OTP
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </section>
        </main>
      </div>
    </SmoothScrollProvider>
  );
}
