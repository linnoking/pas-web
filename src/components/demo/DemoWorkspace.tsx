"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CloudLightning,
  CloudOff,
  CloudRain,
  Sun,
} from "lucide-react";
import SmoothScrollProvider from "@/components/motion/SmoothScrollProvider";
import "@/components/shell/shell.css";
import "@/components/beranda/beranda.css";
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
  if (option === "cerah")
    return <Sun size={16} aria-hidden="true" />;
  if (option === "ringan")
    return <CloudRain size={16} aria-hidden="true" />;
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
        ".v2-card",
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
                className="pas-btn pas-btn--primary pas-btn--small"
              >
                Mulai usaha saya
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        <main id="konten-demo" className="demo-main">
          <div className="v2-layout">
            <div className="v2-left">
              <section
                className="v2-metrics"
                aria-label="Ringkasan demo hari ini"
              >
                <article className="v2-card v2-metric">
                  <div className="v2-metric-top">
                    <h2>Rencana hari ini</h2>
                    <span className="v2-chip is-positive">
                      {data.weather.weatherCondition}
                    </span>
                  </div>
                  <div className="v2-metric-bottom">
                    <p className="v2-metric-num">
                      <strong>{totalRecommended}</strong>
                      <span>porsi</span>
                    </p>
                    <div className="v2-metric-compare">
                      <span>Target {data.asOfDate}</span>
                    </div>
                  </div>
                </article>

                <article className="v2-card v2-metric">
                  <div className="v2-metric-top">
                    <h2>Riwayat 180 hari</h2>
                    <span className="v2-chip is-positive">5 menu</span>
                  </div>
                  <div className="v2-metric-bottom">
                    <p className="v2-metric-num">
                      <strong>{data.summary.totalLogs}</strong>
                      <span>catatan</span>
                    </p>
                    <div className="v2-metric-compare">
                      <span>
                        {data.summary.stockoutEvents} habis ·{" "}
                        {data.summary.leftoverEvents} sisa
                      </span>
                    </div>
                  </div>
                </article>

                <article className="v2-card v2-metric">
                  <div className="v2-metric-top">
                    <h2>Biaya terbuang</h2>
                    <span className="v2-chip is-warning">
                      {data.summary.totalWasted} porsi
                    </span>
                  </div>
                  <div className="v2-metric-bottom">
                    <p className="v2-metric-num">
                      <strong className="demo-metric-money">
                        {formatRupiah(data.summary.estimatedWasteCostIdr)}
                      </strong>
                    </p>
                    <div className="v2-metric-compare">
                      <span>HPP contoh</span>
                    </div>
                  </div>
                </article>
              </section>

              <section
                className="v2-card"
                aria-labelledby="weather-sim-title"
              >
                <div className="v2-card-head">
                  <div>
                    <h1 id="weather-sim-title" className="v2-card-title">
                      Simulasi cuaca hari ini
                    </h1>
                    <p className="demo-card-sub">
                      Ubah skenario cuaca untuk melihat perubahan saran porsi
                      tambahan secara langsung.
                    </p>
                  </div>
                  <span className="v2-chip is-positive">
                    Aktif: {data.weather.weatherCondition}
                  </span>
                </div>

                <div
                  role="group"
                  aria-label="Pilih skenario cuaca demo"
                  className="demo-weather-grid"
                >
                  {WEATHER_OPTIONS.map((opt) => {
                    const active = weatherOption === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setWeatherOption(opt.key)}
                        aria-pressed={active}
                        className={`demo-weather-btn${active ? " is-active" : ""}`}
                      >
                        <span className="demo-weather-label">
                          <WeatherIcon option={opt.key} />
                          <span>{opt.label}</span>
                        </span>
                        <span className="demo-weather-delta">{opt.delta}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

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
                  className="demo-detail-stack"
                >
                  <section className="v2-card" aria-labelledby="demo-why-title">
                    <div className="v2-card-head">
                      <h2 id="demo-why-title" className="v2-card-title">
                        Kenapa {selectedRecommendation.recommendedProduction}{" "}
                        {selectedRecommendation.unit} untuk{" "}
                        {selectedRecommendation.menuName}?
                      </h2>
                      <span className="v2-chip is-positive">
                        Simulasi lokal
                      </span>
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
                    className="v2-card"
                    aria-labelledby="demo-history-title"
                  >
                    <div className="v2-card-head">
                      <h2 id="demo-history-title" className="v2-card-title">
                        Riwayat 14 hari terakhir (
                        {selectedRecommendation.menuName})
                      </h2>
                      <span className="demo-card-sub">
                        Cuplikan dari 180 hari data contoh
                      </span>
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

            <aside className="v2-right" aria-label="Daftar menu dan info demo">
              <section className="v2-card" aria-labelledby="demo-plan-title">
                <div className="v2-card-head">
                  <div>
                    <h2 id="demo-plan-title" className="v2-card-title">
                      Rencana produksi (5 menu)
                    </h2>
                    <p className="demo-card-sub">
                      Pilih menu untuk lihat alasan angka di kiri.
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
                className="v2-card demo-mascot-card"
                aria-labelledby="demo-mascot-title"
              >
                <div className="v2-quick-head">
                  <span className="v2-quick-mascot" aria-hidden="true">
                    <Image
                      src="/images/pas-logo.jpg"
                      alt=""
                      width={52}
                      height={52}
                    />
                  </span>
                  <div className="v2-quick-greeting">
                    <p className="v2-quick-hello">Mode Coba Demo</p>
                    <h2 id="demo-mascot-title">Siap pakai data usahamu?</h2>
                  </div>
                </div>

                <p className="demo-disclaimer-note">
                  <strong>{data.summary.dataLabel}.</strong> {data.disclaimer}
                </p>

                <div
                  className="demo-weather-dist"
                  aria-label="Distribusi cuaca 180 hari"
                >
                  <div className="demo-dist-pill">
                    <span>Cerah</span>
                    <strong>{data.weatherCounts.cerah} hr</strong>
                  </div>
                  <div className="demo-dist-pill">
                    <span>Hujan ringan</span>
                    <strong>{data.weatherCounts.ringan} hr</strong>
                  </div>
                  <div className="demo-dist-pill">
                    <span>Hujan deras</span>
                    <strong>{data.weatherCounts.deras} hr</strong>
                  </div>
                </div>

                <div className="demo-cta-actions">
                  <Link href="/register" className="pas-btn pas-btn--primary">
                    Daftar dengan email OTP
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link href="/login" className="pas-btn pas-btn--ghost">
                    Sudah punya akun? Masuk
                  </Link>
                </div>
              </section>
            </aside>
          </div>
        </main>
      </div>
    </SmoothScrollProvider>
  );
}
