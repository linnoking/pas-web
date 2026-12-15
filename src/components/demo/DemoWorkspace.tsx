"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  if (option === "cerah") return <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />;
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
      <div
        ref={rootRef}
        className="min-h-screen bg-[#f4f9f6] text-[#11241a] selection:bg-[#1e7047]/15"
      >
        <header className="sticky top-0 z-20 border-b border-[#11241a]/10 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#11241a]/12 bg-white px-3 py-1.5 text-sm font-medium text-[#11241a] transition-colors hover:border-[#1e7047] hover:text-[#1e7047]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Beranda
              </Link>
              <div className="h-5 w-px bg-[#11241a]/12" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-[#1e7047]">
                  Mode Demo Interaktif
                </p>
                <h1 className="text-base font-bold leading-tight text-[#11241a] sm:text-lg">
                  {data.business.name}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#11241a]/10 bg-[#f4f9f6] px-3 py-1.5 font-medium text-[#11241a]/80">
                <Calendar
                  className="h-3.5 w-3.5 text-[#1e7047]"
                  aria-hidden="true"
                />
                {data.asOfDate}
              </span>
              <span className="hidden rounded-full bg-[#1e7047]/10 px-3 py-1.5 font-semibold text-[#1e7047] sm:inline-flex">
                {data.business.location} · {data.business.openTime}-
                {data.business.closeTime} WIB
              </span>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1e7047] px-3.5 py-1.5 font-semibold text-white transition-colors hover:bg-[#165836]"
              >
                Mulai usaha saya
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <section
            aria-label="Informasi dataset demo"
            className="demo-reveal flex flex-col justify-between gap-3 rounded-2xl border border-[#1e7047]/20 bg-white p-4 sm:flex-row sm:items-center sm:px-5"
          >
            <div className="flex items-start gap-3">
              <Info
                className="mt-0.5 h-5 w-5 shrink-0 text-[#1e7047]"
                aria-hidden="true"
              />
              <div className="space-y-0.5 text-sm">
                <p className="font-semibold text-[#11241a]">
                  {data.summary.dataLabel}
                </p>
                <p className="text-[#11241a]/75">{data.disclaimer}</p>
              </div>
            </div>
            <div className="shrink-0 rounded-xl bg-[#f4f9f6] px-3.5 py-2 text-right">
              <p className="text-xs text-[#11241a]/65">Total saran hari ini</p>
              <p className="text-xl font-bold tabular-nums text-[#1e7047]">
                {totalRecommended}{" "}
                <span className="text-xs font-medium text-[#11241a]/70">
                  porsi
                </span>
              </p>
            </div>
          </section>

          <section
            aria-labelledby="weather-sim-title"
            className="demo-reveal rounded-2xl border border-[#11241a]/10 bg-white p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2
                  id="weather-sim-title"
                  className="text-base font-bold text-[#11241a]"
                >
                  Simulasi Cuaca Hari Ini
                </h2>
                <p className="text-sm text-[#11241a]/70">
                  Pilih skenario cuaca untuk melihat perubahan saran produksi
                  secara langsung.
                </p>
              </div>
              <span className="text-xs font-medium text-[#11241a]/70">
                Aktif:{" "}
                <strong className="text-[#11241a]">
                  {data.weather.weatherCondition}
                </strong>
              </span>
            </div>

            <div
              role="group"
              aria-label="Pilih skenario cuaca demo"
              className="mt-3.5 grid grid-cols-2 gap-2.5 lg:grid-cols-4"
            >
              {WEATHER_OPTIONS.map((opt) => {
                const active = weatherOption === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setWeatherOption(opt.key)}
                    aria-pressed={active}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                      active
                        ? "border-[#1e7047] bg-[#1e7047] text-white"
                        : "border-[#11241a]/12 bg-[#f4f9f6]/60 text-[#11241a] hover:border-[#1e7047]/40 hover:bg-white"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <WeatherIcon option={opt.key} />
                      <span className="whitespace-nowrap">{opt.label}</span>
                    </span>
                    <span
                      className={`text-xs font-medium tabular-nums ${
                        active ? "text-white/90" : "text-[#11241a]/60"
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
            className="demo-reveal grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <div className="space-y-3 lg:col-span-5">
              <div>
                <h2
                  id="plan-title"
                  className="text-base font-bold text-[#11241a]"
                >
                  Rencana Produksi (5 Menu)
                </h2>
                <p className="text-xs text-[#11241a]/70">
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
                      className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                        isSelected
                          ? "border-[#1e7047] bg-white shadow-sm ring-2 ring-[#1e7047]/15"
                          : "border-[#11241a]/10 bg-white/85 hover:border-[#1e7047]/40 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#11241a]/55">
                            {rec.category}
                          </p>
                          <h3 className="truncate text-base font-bold text-[#11241a]">
                            {rec.menuName}
                          </h3>
                          <p className="mt-1 text-xs text-[#11241a]/65">
                            Perkiraan terjual{" "}
                            <strong className="tabular-nums text-[#11241a]">
                              {rec.predictedSales}
                            </strong>{" "}
                            · Rentang aman{" "}
                            <strong className="tabular-nums text-[#11241a]">
                              {rec.minProduction}-{rec.maxProduction}
                            </strong>
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-2xl font-extrabold leading-none tabular-nums text-[#1e7047]">
                            {rec.recommendedProduction}
                          </p>
                          <p className="mt-1 text-xs font-medium text-[#11241a]/65">
                            {rec.unit}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-5 lg:col-span-7">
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
                  className="space-y-5"
                >
                  <div className="space-y-4 rounded-2xl border border-[#11241a]/10 bg-white p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-base font-bold text-[#11241a]">
                        Kenapa {selectedRecommendation.recommendedProduction}{" "}
                        {selectedRecommendation.unit} untuk{" "}
                        {selectedRecommendation.menuName}?
                      </h2>
                      <span className="text-xs font-medium text-[#1e7047]">
                        Mode simulasi lokal
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-[#11241a]/80">
                      {selectedRecommendation.explanationText}
                    </p>

                    <ul className="space-y-2">
                      {selectedRecommendation.keyFactors.map((factor) => (
                        <li
                          key={factor.factor}
                          className="rounded-xl border border-[#11241a]/8 bg-[#f4f9f6] p-3 text-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#11241a]">
                              {factor.label}
                            </span>
                            <span className="rounded-lg bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-[#1e7047]">
                              {factor.impact}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#11241a]/70">
                            {factor.evidence}
                          </p>
                        </li>
                      ))}
                    </ul>

                    <div className="grid grid-cols-3 gap-2.5 pt-1 text-center text-xs">
                      <div className="rounded-xl border border-[#11241a]/8 bg-[#f4f9f6] p-2.5">
                        <p className="text-[#11241a]/65">Cerah</p>
                        <p className="mt-0.5 text-lg font-bold tabular-nums text-[#11241a]">
                          {selectedRecommendation.scenarios.cerah}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#11241a]/8 bg-[#f4f9f6] p-2.5">
                        <p className="text-[#11241a]/65">Hujan ringan</p>
                        <p className="mt-0.5 text-lg font-bold tabular-nums text-[#11241a]">
                          {selectedRecommendation.scenarios.ringan}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#11241a]/8 bg-[#f4f9f6] p-2.5">
                        <p className="text-[#11241a]/65">Hujan deras</p>
                        <p className="mt-0.5 text-lg font-bold tabular-nums text-[#11241a]">
                          {selectedRecommendation.scenarios.deras}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-[#11241a]/10 bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-[#11241a]">
                        Riwayat 14 Hari Terakhir ({selectedRecommendation.menuName})
                      </h2>
                      <span className="text-xs text-[#11241a]/60">
                        Dari 180 hari data contoh
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-[#11241a]/12 text-[#11241a]/65">
                            <th className="py-2 pr-3 font-semibold">Tanggal</th>
                            <th className="py-2 pr-3 font-semibold">Cuaca</th>
                            <th className="py-2 pr-3 text-right font-semibold">
                              Dibuat
                            </th>
                            <th className="py-2 pr-3 text-right font-semibold">
                              Terjual
                            </th>
                            <th className="py-2 pr-3 text-right font-semibold">
                              Sisa
                            </th>
                            <th className="py-2 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#11241a]/8 tabular-nums">
                          {selectedLogs.map((row) => (
                            <tr key={`${row.menuId}-${row.logDate}`}>
                              <td className="py-2 pr-3 font-medium">
                                {row.logDate}
                              </td>
                              <td className="py-2 pr-3 capitalize">
                                {row.weatherCategory}
                              </td>
                              <td className="py-2 pr-3 text-right">
                                {row.producedQty}
                              </td>
                              <td className="py-2 pr-3 text-right">
                                {row.soldQty}
                              </td>
                              <td className="py-2 pr-3 text-right">
                                {row.leftoverQty}
                              </td>
                              <td className="py-2">
                                {row.stockout ? (
                                  <span className="inline-flex rounded-full bg-[#e4572e]/12 px-2 py-0.5 text-xs font-semibold text-[#b83b18]">
                                    Habis
                                  </span>
                                ) : row.removalReason ? (
                                  <span className="text-xs text-[#11241a]/75">
                                    {REASON_LABELS[row.removalReason] ??
                                      row.removalReason}
                                  </span>
                                ) : (
                                  <span className="text-xs text-[#1e7047] font-medium">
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
            <h2 id="summary-title" className="text-base font-bold text-[#11241a]">
              Ringkasan Dataset 180 Hari
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#11241a]/10 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[#11241a]/65">
                  <PackageCheck
                    className="h-4 w-4 text-[#1e7047]"
                    aria-hidden="true"
                  />
                  Hari &amp; Catatan
                </div>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#11241a]">
                  {data.summary.totalDays} hari
                </p>
                <p className="text-xs text-[#11241a]/65">
                  {data.summary.totalLogs} baris log (5 menu)
                </p>
              </div>

              <div className="rounded-2xl border border-[#11241a]/10 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[#11241a]/65">
                  <TrendingUp
                    className="h-4 w-4 text-[#1e7047]"
                    aria-hidden="true"
                  />
                  Sisa &amp; Habis
                </div>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#11241a]">
                  {data.summary.stockoutEvents} habis
                </p>
                <p className="text-xs text-[#11241a]/65">
                  {data.summary.leftoverEvents} catatan bersisa
                </p>
              </div>

              <div className="rounded-2xl border border-[#11241a]/10 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[#11241a]/65">
                  <AlertTriangle
                    className="h-4 w-4 text-[#b83b18]"
                    aria-hidden="true"
                  />
                  Estimasi Terbuang
                </div>
                <p className="mt-2 text-xl font-extrabold tabular-nums text-[#11241a] sm:text-2xl">
                  {formatRupiah(data.summary.estimatedWasteCostIdr)}
                </p>
                <p className="text-xs text-[#11241a]/65">
                  {data.summary.totalWasted} porsi dibuang
                </p>
              </div>

              <div className="rounded-2xl border border-[#11241a]/10 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[#11241a]/65">
                  <Sun className="h-4 w-4 text-[#b0730e]" aria-hidden="true" />
                  Distribusi Cuaca
                </div>
                <p className="mt-2 text-sm font-bold tabular-nums text-[#11241a]">
                  Cerah {data.weatherCounts.cerah} · Ringan{" "}
                  {data.weatherCounts.ringan} · Deras {data.weatherCounts.deras}
                </p>
                <p className="mt-1 text-xs text-[#11241a]/65">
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
