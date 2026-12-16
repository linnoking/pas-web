"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Calendar,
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
  { key: "unavailable", label: "Tanpa cuaca", delta: "Netral" },
];

const REASON_LABELS: Record<string, string> = {
  waste: "Dibuang",
  donated: "Dibagikan",
  personal: "Dipakai sendiri",
  other: "Lainnya",
};

function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function WeatherIcon({ option }: { option: DemoWeatherOption }) {
  if (option === "cerah") return <Sun size={16} aria-hidden="true" />;
  if (option === "ringan") return <CloudRain size={16} aria-hidden="true" />;
  if (option === "deras")
    return <CloudLightning size={16} aria-hidden="true" />;
  return <CloudOff size={16} aria-hidden="true" />;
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

  const data = useMemo(
    () => getWarungBuSariDemo(initialData.asOfDate, weatherOption),
    [initialData.asOfDate, weatherOption],
  );

  const selectedRecommendation =
    data.recommendations.find((r) => r.menuId === selectedMenuId) ??
    data.recommendations[0];
  const selectedLogs = data.recentLogsByMenu[selectedRecommendation.menuId] ?? [];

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
          duration: 0.42,
          stagger: 0.055,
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
                    {data.business.name} · {data.business.location}
                  </span>
                </span>
              </div>
            </div>

            <nav className="pas-nav-pills" aria-label="Navigasi mode demo">
              <span className="pas-pill-tab is-active" aria-current="page">
                Simulasi Demo
              </span>
              <Link href="/" className="pas-pill-tab">
                Halaman Utama
              </Link>
              <Link href="/login" className="pas-pill-tab">
                Masuk
              </Link>
            </nav>

            <div className="pas-topbar-right">
              <Link
                href="/register"
                className="demo-btn-dark"
                style={{ minHeight: 40, padding: "0 16px", fontSize: 12.5 }}
              >
                Mulai usaha saya
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        <div className="demo-banner" role="note">
          <div className="demo-banner-inner">
            <span className="demo-banner-badge">Mode demo</span>
            <p>
              Kamu sedang mencoba akun contoh{" "}
              <strong>{data.business.name}</strong> (data sintetis 180 hari).
              Tidak ada data asli yang diubah.
            </p>
            <Link href="/register" className="demo-banner-link">
              Mulai usaha saya
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <main id="konten-demo" className="demo-flow">
          <header className="demo-head demo-reveal">
            <div className="demo-head-main">
              <p className="demo-eyebrow">
                Mode Demo · {data.business.openTime}-{data.business.closeTime}{" "}
                WIB
              </p>
              <h1>Rencana produksi hari ini</h1>
              <p className="demo-lede">
                Ubah skenario cuaca dan pilih menu untuk melihat bagaimana PAS
                menghitung saran porsi tambahan beserta alasannya dari 180 hari
                catatan usaha.
              </p>
            </div>

            <div className="demo-head-side">
              <span className="demo-head-badge">
                <Calendar size={14} aria-hidden="true" />
                Target <strong>{data.asOfDate}</strong>
              </span>
              <span className="demo-head-badge">
                <strong>{totalRecommended}</strong> porsi disarankan
              </span>
            </div>
          </header>

          <ul
            className="demo-stats demo-reveal"
            aria-label="Ringkasan dataset 180 hari"
          >
            <li className="demo-stat is-primary">
              <span className="demo-stat-label">Saran hari ini</span>
              <span className="demo-stat-value">{totalRecommended} porsi</span>
              <span className="demo-stat-note">
                Kondisi {data.weather.weatherCondition}
              </span>
            </li>
            <li className="demo-stat">
              <span className="demo-stat-label">Riwayat tercatat</span>
              <span className="demo-stat-value">
                {data.summary.totalLogs} log
              </span>
              <span className="demo-stat-note">
                {data.summary.totalDays} hari · 5 menu aktif
              </span>
            </li>
            <li className="demo-stat">
              <span className="demo-stat-label">Habis &amp; bersisa</span>
              <span className="demo-stat-value">
                {data.summary.stockoutEvents} habis
              </span>
              <span className="demo-stat-note">
                {data.summary.leftoverEvents} catatan bersisa
              </span>
            </li>
            <li className="demo-stat">
              <span className="demo-stat-label">Estimasi terbuang</span>
              <span className="demo-stat-value">
                {formatRupiah(data.summary.estimatedWasteCostIdr)}
              </span>
              <span className="demo-stat-note">
                {data.summary.totalWasted} porsi · HPP contoh
              </span>
            </li>
          </ul>

          <section
            className="demo-card demo-weather-card demo-reveal"
            aria-labelledby="weather-sim-title"
          >
            <div className="demo-card-head">
              <div>
                <h2 id="weather-sim-title">Simulasi cuaca hari ini</h2>
                <p className="demo-card-sub">
                  Pilih skenario cuaca untuk menguji perubahan saran porsi
                  tambahan tanpa mengubah data asli.
                </p>
              </div>
              <span className="demo-chip">
                Aktif: {data.weather.weatherCondition}
              </span>
            </div>

            <div
              role="group"
              aria-label="Pilih skenario cuaca demo"
              className="demo-choices"
            >
              {WEATHER_OPTIONS.map((opt) => {
                const selected = weatherOption === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setWeatherOption(opt.key)}
                    aria-pressed={selected}
                    className={`demo-choice${selected ? " is-selected" : ""}`}
                  >
                    <span className="demo-choice-left">
                      <WeatherIcon option={opt.key} />
                      <strong>{opt.label}</strong>
                    </span>
                    <span className="demo-choice-delta">{opt.delta}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="demo-workbench demo-reveal">
            <div className="demo-col">
              <section className="demo-card" aria-labelledby="demo-plan-title">
                <div className="demo-card-head">
                  <div>
                    <h2 id="demo-plan-title">Rencana produksi (5 menu)</h2>
                    <p className="demo-card-sub">
                      Klik menu untuk melihat alasan angka dan riwayat 14 hari.
                    </p>
                  </div>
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
                          <span className="demo-menu-cat">{rec.category}</span>
                          <span className="demo-menu-name">{rec.menuName}</span>
                          <span className="demo-menu-meta">
                            Terjual {rec.predictedSales} · Aman{" "}
                            {rec.minProduction}-{rec.maxProduction}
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

              <section
                className="demo-card demo-card--soft"
                aria-labelledby="demo-mascot-title"
              >
                <div className="demo-mascot-head">
                  <span className="demo-mascot-box" aria-hidden="true">
                    <Image
                      src="/images/pas-logo.jpg"
                      alt=""
                      width={46}
                      height={46}
                    />
                  </span>
                  <div>
                    <p className="demo-mascot-eyebrow">Akun usaha sendiri</p>
                    <h2 id="demo-mascot-title">Pakai data warungmu?</h2>
                  </div>
                </div>

                <p className="demo-mascot-note">
                  {data.disclaimer} Distribusi 180 hari: Cerah{" "}
                  <strong>{data.weatherCounts.cerah}</strong>, Hujan ringan{" "}
                  <strong>{data.weatherCounts.ringan}</strong>, Hujan deras{" "}
                  <strong>{data.weatherCounts.deras}</strong> hari.
                </p>

                <div className="demo-cta-actions">
                  <Link href="/register" className="demo-btn-dark">
                    Daftar dengan email OTP
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <Link href="/login" className="pas-btn pas-btn--ghost">
                    Sudah punya akun? Masuk
                  </Link>
                </div>
              </section>
            </div>

            <div className="demo-col">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${selectedRecommendation.menuId}-${weatherOption}`}
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 8 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    prefersReducedMotion ? undefined : { opacity: 0, y: -6 }
                  }
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="demo-col"
                >
                  <section
                    className="demo-card"
                    aria-labelledby="demo-why-title"
                  >
                    <div className="demo-card-head">
                      <div>
                        <h2 id="demo-why-title">
                          Kenapa {selectedRecommendation.recommendedProduction}{" "}
                          {selectedRecommendation.unit} untuk{" "}
                          {selectedRecommendation.menuName}?
                        </h2>
                        <p className="demo-card-sub">
                          Rincian faktor yang membentuk saran produksi tambahan.
                        </p>
                      </div>
                      <span className="demo-chip">Simulasi lokal</span>
                    </div>

                    <p className="demo-explain-text">
                      {selectedRecommendation.explanationText}
                    </p>

                    <ul className="demo-factor-list">
                      {selectedRecommendation.keyFactors.map((factor) => (
                        <li key={factor.factor} className="demo-factor-item">
                          <div className="demo-factor-top">
                            <strong>{factor.label}</strong>
                            <span className="demo-factor-impact">
                              {factor.impact}
                            </span>
                          </div>
                          <p className="demo-factor-evidence">
                            {factor.evidence}
                          </p>
                        </li>
                      ))}
                    </ul>

                    <div className="demo-scenarios">
                      <div className="demo-scenario-box">
                        <span>Cerah</span>
                        <strong>{selectedRecommendation.scenarios.cerah}</strong>
                      </div>
                      <div className="demo-scenario-box">
                        <span>Hujan ringan</span>
                        <strong>
                          {selectedRecommendation.scenarios.ringan}
                        </strong>
                      </div>
                      <div className="demo-scenario-box">
                        <span>Hujan deras</span>
                        <strong>{selectedRecommendation.scenarios.deras}</strong>
                      </div>
                    </div>
                  </section>

                  <section
                    className="demo-card"
                    aria-labelledby="demo-history-title"
                  >
                    <div className="demo-card-head">
                      <div>
                        <h2 id="demo-history-title">
                          Riwayat 14 hari terakhir (
                          {selectedRecommendation.menuName})
                        </h2>
                        <p className="demo-card-sub">
                          Cuplikan dari 180 hari histori contoh Warung Bu Sari.
                        </p>
                      </div>
                    </div>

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
                          {selectedLogs.map((row) => (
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
                  </section>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </main>
      </div>
    </SmoothScrollProvider>
  );
}
