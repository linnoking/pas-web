"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CloudLightning,
  CloudOff,
  CloudRain,
  Info,
  PackageCheck,
  Sun,
  TrendingUp,
} from "lucide-react";
import SmoothScrollProvider from "@/components/motion/SmoothScrollProvider";
import "@/components/shell/shell.css";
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
    return <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />;
  if (option === "ringan")
    return <CloudRain className="h-4 w-4 shrink-0" aria-hidden="true" />;
  if (option === "deras")
    return <CloudLightning className="h-4 w-4 shrink-0" aria-hidden="true" />;
  return <CloudOff className="h-4 w-4 shrink-0" aria-hidden="true" />;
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
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.07,
          ease: "power2.out",
          clearProps: "transform",
        },
      );
    }, rootRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <SmoothScrollProvider>
      <div ref={rootRef} className="pas-app min-h-screen">
        <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1312px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-[var(--ink)] no-underline"
              >
                <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-[10px] border border-[var(--line)] bg-white p-0.5 shadow-sm">
                  <Image
                    src="/images/pas-logo.jpg"
                    alt="PAS"
                    width={32}
                    height={32}
                    className="h-full w-full object-contain"
                  />
                </span>
                <span
                  className="text-xl font-black tracking-tight text-[var(--ink)]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  PAS
                </span>
              </Link>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-3 py-1 text-xs font-semibold text-[var(--ink)]">
                <span
                  className="h-2 w-2 rounded-full bg-[var(--primary)]"
                  aria-hidden="true"
                />
                {data.business.name} · Mode Demo
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 font-medium text-[var(--mid)]">
                <Calendar
                  className="h-3.5 w-3.5 text-[var(--primary-strong)]"
                  aria-hidden="true"
                />
                {data.asOfDate}
              </span>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-3 py-1.5 font-semibold text-[var(--ink)] transition-colors hover:border-[var(--primary-strong)] hover:text-[var(--primary-strong)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Halaman utama
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary-strong)] px-3.5 py-1.5 font-semibold text-white transition-colors hover:opacity-90"
              >
                Mulai usaha saya
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1312px] space-y-4 px-4 py-6 sm:px-6">
          <section
            aria-label="Informasi dataset demo"
            className="demo-reveal flex flex-col justify-between gap-4 rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-[0_6px_20px_rgba(12,41,24,0.035)] sm:flex-row sm:items-center sm:px-6"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-[var(--primary-soft)] text-[var(--primary-strong)]">
                <Info className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-0.5 text-sm">
                <p className="font-bold text-[var(--ink)]">
                  {data.summary.dataLabel}
                </p>
                <p className="text-[var(--mid)]">{data.disclaimer}</p>
              </div>
            </div>
            <div className="shrink-0 rounded-[10px] border border-[var(--line)] bg-[var(--paper)] px-4 py-2.5 text-right">
              <p className="text-xs font-medium text-[var(--muted)]">
                Total saran hari ini
              </p>
              <p className="text-2xl font-extrabold tabular-nums text-[var(--primary-strong)]">
                {totalRecommended}{" "}
                <span className="text-xs font-semibold text-[var(--mid)]">
                  porsi
                </span>
              </p>
            </div>
          </section>

          <section
            aria-labelledby="weather-sim-title"
            className="demo-reveal rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-[0_6px_20px_rgba(12,41,24,0.035)] sm:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h1
                  id="weather-sim-title"
                  className="text-base font-extrabold tracking-tight text-[var(--ink)]"
                >
                  Simulasi Cuaca Hari Ini
                </h1>
                <p className="mt-0.5 text-sm text-[var(--mid)]">
                  Pilih skenario cuaca untuk melihat perubahan saran produksi
                  secara langsung.
                </p>
              </div>
              <span className="rounded-full bg-[var(--primary-soft)] px-3 py-1 text-xs font-bold text-[var(--primary-ink)]">
                Aktif: {data.weather.weatherCondition}
              </span>
            </div>

            <div
              role="group"
              aria-label="Pilih skenario cuaca demo"
              className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4"
            >
              {WEATHER_OPTIONS.map((opt) => {
                const active = weatherOption === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setWeatherOption(opt.key)}
                    aria-pressed={active}
                    className={`flex items-center justify-between gap-2 rounded-[10px] border px-3.5 py-2.5 text-left text-sm transition-colors ${
                      active
                        ? "border-[var(--primary-strong)] bg-[var(--primary-strong)] text-white"
                        : "border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--primary-strong)]/40 hover:bg-white"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 font-bold">
                      <WeatherIcon option={opt.key} />
                      <span className="whitespace-nowrap">{opt.label}</span>
                    </span>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        active ? "text-white/90" : "text-[var(--muted)]"
                      }`}
                    >
                      {opt.delta}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section
            aria-labelledby="plan-title"
            className="demo-reveal grid grid-cols-1 gap-4 lg:grid-cols-12"
          >
            <div className="rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-[0_6px_20px_rgba(12,41,24,0.035)] sm:p-6 lg:col-span-5">
              <div className="mb-4">
                <h2
                  id="plan-title"
                  className="text-base font-extrabold tracking-tight text-[var(--ink)]"
                >
                  Rencana Produksi (5 Menu)
                </h2>
                <p className="mt-0.5 text-xs text-[var(--mid)]">
                  Klik menu untuk melihat alasan angka dan riwayat 14 hari.
                </p>
              </div>

              <div className="space-y-2.5">
                {data.recommendations.map((rec) => {
                  const isSelected =
                    rec.menuId === selectedRecommendation.menuId;
                  return (
                    <button
                      key={rec.menuId}
                      type="button"
                      onClick={() => setSelectedMenuId(rec.menuId)}
                      aria-pressed={isSelected}
                      className={`w-full rounded-[10px] border p-3.5 text-left transition-colors ${
                        isSelected
                          ? "border-[var(--primary-strong)] bg-[var(--primary-soft)]/55"
                          : "border-[var(--line)] bg-white hover:border-[var(--primary-strong)]/40 hover:bg-[var(--paper)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[var(--muted)]">
                            {rec.category}
                          </p>
                          <h3 className="truncate text-sm font-extrabold text-[var(--ink)]">
                            {rec.menuName}
                          </h3>
                          <p className="mt-1 text-xs text-[var(--mid)]">
                            Terjual{" "}
                            <strong className="tabular-nums text-[var(--ink)]">
                              {rec.predictedSales}
                            </strong>{" "}
                            · Aman{" "}
                            <strong className="tabular-nums text-[var(--ink)]">
                              {rec.minProduction}-{rec.maxProduction}
                            </strong>
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-2xl font-extrabold leading-none tabular-nums text-[var(--primary-strong)]">
                            {rec.recommendedProduction}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-[var(--mid)]">
                            {rec.unit}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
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
                  className="space-y-4"
                >
                  <div className="space-y-4 rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-[0_6px_20px_rgba(12,41,24,0.035)] sm:p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-base font-extrabold tracking-tight text-[var(--ink)]">
                        Kenapa {selectedRecommendation.recommendedProduction}{" "}
                        {selectedRecommendation.unit} untuk{" "}
                        {selectedRecommendation.menuName}?
                      </h2>
                      <span className="rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--primary-ink)]">
                        Simulasi lokal
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-[var(--mid)]">
                      {selectedRecommendation.explanationText}
                    </p>

                    <ul className="space-y-2">
                      {selectedRecommendation.keyFactors.map((factor) => (
                        <li
                          key={factor.factor}
                          className="rounded-[10px] border border-[var(--line)] bg-[var(--paper)] p-3 text-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[var(--ink)]">
                              {factor.label}
                            </span>
                            <span className="rounded-[6px] bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-[var(--primary-strong)]">
                              {factor.impact}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[var(--mid)]">
                            {factor.evidence}
                          </p>
                        </li>
                      ))}
                    </ul>

                    <div className="grid grid-cols-3 gap-2.5 pt-1 text-center text-xs">
                      <div className="rounded-[10px] border border-[var(--line)] bg-[var(--paper)] p-3">
                        <p className="font-medium text-[var(--muted)]">Cerah</p>
                        <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[var(--ink)]">
                          {selectedRecommendation.scenarios.cerah}
                        </p>
                      </div>
                      <div className="rounded-[10px] border border-[var(--line)] bg-[var(--paper)] p-3">
                        <p className="font-medium text-[var(--muted)]">
                          Hujan ringan
                        </p>
                        <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[var(--ink)]">
                          {selectedRecommendation.scenarios.ringan}
                        </p>
                      </div>
                      <div className="rounded-[10px] border border-[var(--line)] bg-[var(--paper)] p-3">
                        <p className="font-medium text-[var(--muted)]">
                          Hujan deras
                        </p>
                        <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[var(--ink)]">
                          {selectedRecommendation.scenarios.deras}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-[0_6px_20px_rgba(12,41,24,0.035)] sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base font-extrabold tracking-tight text-[var(--ink)]">
                        Riwayat 14 Hari Terakhir ({selectedRecommendation.menuName})
                      </h2>
                      <span className="text-xs font-medium text-[var(--muted)]">
                        Dari 180 hari data contoh
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-[var(--line)] text-[var(--muted)]">
                            <th className="py-2 pr-3 font-bold">Tanggal</th>
                            <th className="py-2 pr-3 font-bold">Cuaca</th>
                            <th className="py-2 pr-3 text-right font-bold">
                              Dibuat
                            </th>
                            <th className="py-2 pr-3 text-right font-bold">
                              Terjual
                            </th>
                            <th className="py-2 pr-3 text-right font-bold">
                              Sisa
                            </th>
                            <th className="py-2 font-bold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--line)] tabular-nums">
                          {selectedLogs.map((row) => (
                            <tr key={`${row.menuId}-${row.logDate}`}>
                              <td className="py-2 pr-3 font-semibold text-[var(--ink)]">
                                {row.logDate}
                              </td>
                              <td className="py-2 pr-3 capitalize text-[var(--mid)]">
                                {row.weatherCategory}
                              </td>
                              <td className="py-2 pr-3 text-right text-[var(--ink)]">
                                {row.producedQty}
                              </td>
                              <td className="py-2 pr-3 text-right text-[var(--ink)]">
                                {row.soldQty}
                              </td>
                              <td className="py-2 pr-3 text-right text-[var(--ink)]">
                                {row.leftoverQty}
                              </td>
                              <td className="py-2">
                                {row.stockout ? (
                                  <span className="inline-flex rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-xs font-bold text-[var(--danger)]">
                                    Habis
                                  </span>
                                ) : row.removalReason ? (
                                  <span className="text-xs font-medium text-[var(--mid)]">
                                    {REASON_LABELS[row.removalReason] ??
                                      row.removalReason}
                                  </span>
                                ) : (
                                  <span className="text-xs font-bold text-[var(--positive)]">
                                    Pas
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          <section aria-labelledby="summary-title" className="demo-reveal space-y-3">
            <h2
              id="summary-title"
              className="text-base font-extrabold tracking-tight text-[var(--ink)]"
            >
              Ringkasan Dataset 180 Hari
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-[0_6px_20px_rgba(12,41,24,0.035)]">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--mid)]">
                  <PackageCheck
                    className="h-4 w-4 text-[var(--primary-strong)]"
                    aria-hidden="true"
                  />
                  Hari &amp; Catatan
                </div>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--ink)]">
                  {data.summary.totalDays} hari
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {data.summary.totalLogs} baris log (5 menu)
                </p>
              </div>

              <div className="rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-[0_6px_20px_rgba(12,41,24,0.035)]">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--mid)]">
                  <TrendingUp
                    className="h-4 w-4 text-[var(--primary-strong)]"
                    aria-hidden="true"
                  />
                  Sisa &amp; Habis
                </div>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--ink)]">
                  {data.summary.stockoutEvents} habis
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {data.summary.leftoverEvents} catatan bersisa
                </p>
              </div>

              <div className="rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-[0_6px_20px_rgba(12,41,24,0.035)]">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--mid)]">
                  <AlertTriangle
                    className="h-4 w-4 text-[var(--danger)]"
                    aria-hidden="true"
                  />
                  Estimasi Terbuang
                </div>
                <p className="mt-2 text-xl font-extrabold tabular-nums text-[var(--ink)] sm:text-2xl">
                  {formatRupiah(data.summary.estimatedWasteCostIdr)}
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {data.summary.totalWasted} porsi dibuang
                </p>
              </div>

              <div className="rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-[0_6px_20px_rgba(12,41,24,0.035)]">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--mid)]">
                  <Sun
                    className="h-4 w-4 text-[var(--warning-ink)]"
                    aria-hidden="true"
                  />
                  Distribusi Cuaca
                </div>
                <p className="mt-2 text-sm font-extrabold tabular-nums text-[var(--ink)]">
                  Cerah {data.weatherCounts.cerah} · Ringan{" "}
                  {data.weatherCounts.ringan} · Deras {data.weatherCounts.deras}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Pola 180 hari sintetis
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </SmoothScrollProvider>
  );
}
