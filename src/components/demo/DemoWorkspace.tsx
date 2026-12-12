"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CloudLightning,
  CloudOff,
  CloudRain,
  Info,
  PackageCheck,
  Sun,
  TrendingUp,
} from "lucide-react";
import {
  getWarungBuSariDemo,
  type DemoWeatherOption,
  type DemoWorkspacePayload,
} from "@/lib/demo/warung-bu-sari";

const WEATHER_OPTIONS: Array<{
  key: DemoWeatherOption;
  label: string;
  hint: string;
}> = [
  { key: "cerah", label: "Cerah", hint: "+5% heuristik" },
  { key: "ringan", label: "Hujan ringan", hint: "-8% heuristik" },
  { key: "deras", label: "Hujan deras", hint: "-20% heuristik" },
  {
    key: "unavailable",
    label: "Cuaca belum diperhitungkan",
    hint: "0% netral",
  },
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
  if (option === "cerah") return <Sun className="h-4 w-4" aria-hidden="true" />;
  if (option === "ringan")
    return <CloudRain className="h-4 w-4" aria-hidden="true" />;
  if (option === "deras")
    return <CloudLightning className="h-4 w-4" aria-hidden="true" />;
  return <CloudOff className="h-4 w-4" aria-hidden="true" />;
}

export default function DemoWorkspace({
  initialData,
}: {
  initialData: DemoWorkspacePayload;
}) {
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

  return (
    <div className="min-h-screen bg-[#fff6e3] text-[#2a1a0f]">
      <header className="border-b border-[#2a1a0f]/10 bg-[#fff6e3]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2a1a0f]/15 bg-white px-3 py-1.5 text-sm font-medium text-[#2a1a0f] transition-colors hover:bg-[#2a1a0f] hover:text-[#fff6e3]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Beranda
            </Link>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#1e7047]">
                Mode Coba Demo (Tanpa Login)
              </p>
              <h1 className="text-lg font-bold leading-tight sm:text-xl">
                {data.business.name}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#2a1a0f]/80">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-medium ring-1 ring-[#2a1a0f]/10">
              <Calendar className="h-3.5 w-3.5 text-[#1e7047]" aria-hidden="true" />
              Target: {data.asOfDate}
            </span>
            <span className="rounded-full bg-[#1e7047]/10 px-3 py-1.5 font-semibold text-[#1e7047]">
              {data.business.location} · {data.business.openTime}-
              {data.business.closeTime} WIB
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
        <section
          aria-label="Status data demo"
          className="flex items-start gap-3 rounded-2xl border border-[#1e7047]/25 bg-white p-4 text-sm"
        >
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-[#1e7047]"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold text-[#2a1a0f]">
              {data.summary.dataLabel}
            </p>
            <p className="text-[#2a1a0f]/80">
              {data.disclaimer} Rekomendasi tetap tampil dari cache fallback
              lokal meski ML service atau penyedia cuaca sedang tidak terjangkau.
            </p>
          </div>
        </section>

        <section aria-labelledby="weather-sim-title" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2
                id="weather-sim-title"
                className="text-base font-bold text-[#2a1a0f]"
              >
                Konteks Cuaca &amp; Simulasi What-If
              </h2>
              <p className="text-sm text-[#2a1a0f]/75">
                Ubah skenario cuaca untuk melihat perubahan saran produksi tanpa
                mengubah catatan usaha.
              </p>
            </div>
            <span className="text-xs font-medium text-[#2a1a0f]/70">
              Status cuaca aktif: <strong>{data.weather.weatherCondition}</strong>
            </span>
          </div>

          <div
            role="group"
            aria-label="Pilih skenario cuaca demo"
            className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4"
          >
            {WEATHER_OPTIONS.map((opt) => {
              const active = weatherOption === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setWeatherOption(opt.key)}
                  aria-pressed={active}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                    active
                      ? "border-[#1e7047] bg-[#1e7047] text-white"
                      : "border-[#2a1a0f]/15 bg-white text-[#2a1a0f] hover:border-[#1e7047]/50"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <WeatherIcon option={opt.key} />
                    {opt.label}
                  </span>
                  <span
                    className={`text-xs ${
                      active ? "text-white/90" : "text-[#2a1a0f]/65"
                    }`}
                  >
                    {opt.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="plan-title" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2
                id="plan-title"
                className="text-lg font-bold text-[#2a1a0f]"
              >
                Rencana Produksi Hari Ini (5 Menu)
              </h2>
              <p className="text-sm text-[#2a1a0f]/75">
                Angka utama adalah <strong>produksi tambahan</strong> setelah
                memperhitungkan stok layak jual, bukan sekadar perkiraan terjual.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.recommendations.map((rec) => {
              const isSelected = rec.menuId === selectedRecommendation.menuId;
              return (
                <button
                  key={rec.menuId}
                  type="button"
                  onClick={() => setSelectedMenuId(rec.menuId)}
                  aria-pressed={isSelected}
                  className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-colors ${
                    isSelected
                      ? "border-[#1e7047] bg-white ring-2 ring-[#1e7047]/25"
                      : "border-[#2a1a0f]/12 bg-white/90 hover:border-[#2a1a0f]/30"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-[#2a1a0f]/65">
                          {rec.category}
                        </p>
                        <h3 className="text-base font-bold text-[#2a1a0f]">
                          {rec.menuName}
                        </h3>
                      </div>
                      <span className="rounded-full bg-[#1e7047]/10 px-2.5 py-0.5 text-xs font-semibold text-[#1e7047]">
                        Fallback cache
                      </span>
                    </div>

                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold tracking-tight text-[#1e7047]">
                        {rec.recommendedProduction}
                      </span>
                      <span className="text-sm font-medium text-[#2a1a0f]/80">
                        {rec.unit} produksi tambahan
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#2a1a0f]/75">
                      <span>
                        Perkiraan terjual: <strong>{rec.predictedSales}</strong>
                      </span>
                      <span>
                        Rentang aman:{" "}
                        <strong>
                          {rec.minProduction}-{rec.maxProduction}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#2a1a0f]/10 pt-3">
                    {rec.keyFactors.slice(0, 2).map((factor) => (
                      <span
                        key={factor.factor}
                        className="rounded-lg bg-[#fff6e3] px-2 py-1 text-xs font-medium text-[#2a1a0f]"
                      >
                        {factor.label}: {factor.impact}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section
          aria-labelledby="detail-title"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div className="space-y-4 rounded-2xl border border-[#2a1a0f]/12 bg-white p-5 lg:col-span-5">
            <h2 id="detail-title" className="text-base font-bold text-[#2a1a0f]">
              Kenapa? ({selectedRecommendation.menuName})
            </h2>
            <p className="text-sm leading-relaxed text-[#2a1a0f]/85">
              {selectedRecommendation.explanationText}
            </p>

            <ul className="space-y-2.5">
              {selectedRecommendation.keyFactors.map((factor) => (
                <li
                  key={factor.factor}
                  className="rounded-xl border border-[#2a1a0f]/10 bg-[#fff6e3]/50 p-3 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#2a1a0f]">
                      {factor.label}
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-[#1e7047]">
                      {factor.impact}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#2a1a0f]/75">
                    {factor.evidence}
                  </p>
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
              <div className="rounded-xl bg-[#fff6e3] p-2.5">
                <p className="text-[#2a1a0f]/70">Cerah</p>
                <p className="mt-0.5 text-lg font-bold text-[#2a1a0f]">
                  {selectedRecommendation.scenarios.cerah}
                </p>
              </div>
              <div className="rounded-xl bg-[#fff6e3] p-2.5">
                <p className="text-[#2a1a0f]/70">Hujan ringan</p>
                <p className="mt-0.5 text-lg font-bold text-[#2a1a0f]">
                  {selectedRecommendation.scenarios.ringan}
                </p>
              </div>
              <div className="rounded-xl bg-[#fff6e3] p-2.5">
                <p className="text-[#2a1a0f]/70">Hujan deras</p>
                <p className="mt-0.5 text-lg font-bold text-[#2a1a0f]">
                  {selectedRecommendation.scenarios.deras}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#2a1a0f]/12 bg-white p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#2a1a0f]">
                Riwayat 14 Hari Terakhir ({selectedRecommendation.menuName})
              </h2>
              <span className="text-xs text-[#2a1a0f]/65">
                Cuplikan dari 180 hari histori sintetis
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#2a1a0f]/15 text-[#2a1a0f]/70">
                    <th className="py-2 pr-3 font-semibold">Tanggal</th>
                    <th className="py-2 pr-3 font-semibold">Cuaca</th>
                    <th className="py-2 pr-3 text-right font-semibold">
                      Dibuat
                    </th>
                    <th className="py-2 pr-3 text-right font-semibold">
                      Terjual
                    </th>
                    <th className="py-2 pr-3 text-right font-semibold">Sisa</th>
                    <th className="py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2a1a0f]/10">
                  {selectedLogs.map((row) => (
                    <tr key={`${row.menuId}-${row.logDate}`}>
                      <td className="py-2 pr-3 font-medium">{row.logDate}</td>
                      <td className="py-2 pr-3 capitalize">
                        {row.weatherCategory}
                      </td>
                      <td className="py-2 pr-3 text-right">{row.producedQty}</td>
                      <td className="py-2 pr-3 text-right">{row.soldQty}</td>
                      <td className="py-2 pr-3 text-right">{row.leftoverQty}</td>
                      <td className="py-2">
                        {row.stockout ? (
                          <span className="inline-flex rounded-full bg-[#e4572e]/15 px-2 py-0.5 text-xs font-semibold text-[#b83b18]">
                            Habis (stockout)
                          </span>
                        ) : row.removalReason ? (
                          <span className="text-xs text-[#2a1a0f]/75">
                            {REASON_LABELS[row.removalReason] ??
                              row.removalReason}
                          </span>
                        ) : (
                          <span className="text-xs text-[#2a1a0f]/60">Pas</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section aria-labelledby="summary-title" className="space-y-3">
          <h2 id="summary-title" className="text-base font-bold text-[#2a1a0f]">
            Ringkasan Dataset 180 Hari (Contoh Demo)
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-[#2a1a0f]/12 bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#2a1a0f]/70">
                <PackageCheck
                  className="h-4 w-4 text-[#1e7047]"
                  aria-hidden="true"
                />
                Hari &amp; Catatan
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#2a1a0f]">
                {data.summary.totalDays} hari
              </p>
              <p className="text-xs text-[#2a1a0f]/70">
                {data.summary.totalLogs} baris log (5 menu)
              </p>
            </div>

            <div className="rounded-2xl border border-[#2a1a0f]/12 bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#2a1a0f]/70">
                <TrendingUp
                  className="h-4 w-4 text-[#1e7047]"
                  aria-hidden="true"
                />
                Kejadian Sisa &amp; Habis
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#2a1a0f]">
                {data.summary.stockoutEvents} habis
              </p>
              <p className="text-xs text-[#2a1a0f]/70">
                {data.summary.leftoverEvents} catatan bersisa
              </p>
            </div>

            <div className="rounded-2xl border border-[#2a1a0f]/12 bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#2a1a0f]/70">
                <AlertTriangle
                  className="h-4 w-4 text-[#b83b18]"
                  aria-hidden="true"
                />
                Estimasi Biaya Terbuang
              </div>
              <p className="mt-2 text-xl font-extrabold text-[#2a1a0f] sm:text-2xl">
                {formatRupiah(data.summary.estimatedWasteCostIdr)}
              </p>
              <p className="text-xs text-[#2a1a0f]/70">
                {data.summary.totalWasted} porsi dibuang (HPP contoh)
              </p>
            </div>

            <div className="rounded-2xl border border-[#2a1a0f]/12 bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#2a1a0f]/70">
                <Sun className="h-4 w-4 text-[#b0730e]" aria-hidden="true" />
                Distribusi Cuaca 180 Hari
              </div>
              <p className="mt-2 text-sm font-bold text-[#2a1a0f]">
                Cerah {data.weatherCounts.cerah} · Ringan{" "}
                {data.weatherCounts.ringan} · Deras {data.weatherCounts.deras}
              </p>
              <p className="mt-1 text-xs text-[#2a1a0f]/70">
                Pola deterministik tanpa API live
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
