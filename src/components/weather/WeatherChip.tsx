import {
  Cloud,
  CloudLightning,
  CloudOff,
  CloudRain,
  Sun,
} from "lucide-react";
import type { WeatherCategory } from "@/lib/ml/schemas";
import { WEATHER_UNAVAILABLE_LABEL } from "@/lib/weather/open-meteo";

export interface WeatherChipProps {
  status: "ok" | "unavailable";
  category?: WeatherCategory | null;
  label?: string | null;
  temperature?: number | null;
  className?: string;
}

const STYLE_BY_CATEGORY: Record<WeatherCategory | "unavailable", string> = {
  cerah: "border-[#b0730e]/25 bg-[#fefce8] text-[#713f12]",
  berawan: "border-[#2a1a0f]/15 bg-white text-[#2a1a0f]",
  ringan: "border-[#3b6fb6]/25 bg-[#f0f9ff] text-[#0c4a6e]",
  sedang: "border-[#3b6fb6]/30 bg-[#e0f2fe] text-[#0c4a6e]",
  deras: "border-[#4338ca]/25 bg-[#eef2ff] text-[#1e1b4b]",
  unavailable: "border-[#2a1a0f]/15 bg-[#f5f5f4] text-[#44403c]",
};

function WeatherStatusIcon({
  category,
  unavailable,
}: {
  category?: WeatherCategory | null;
  unavailable: boolean;
}) {
  if (unavailable || !category) {
    return <CloudOff className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
  if (category === "cerah") {
    return <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
  if (category === "berawan") {
    return <Cloud className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
  if (category === "deras") {
    return <CloudLightning className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
  return <CloudRain className="h-4 w-4 shrink-0" aria-hidden="true" />;
}

/**
 * Chip konteks cuaca untuk Beranda memakai ikon Lucide (tanpa emoji)
 * dan menampilkan status jujur "Cuaca belum diperhitungkan" bila gagal.
 */
export function WeatherChip({
  status,
  category,
  label,
  temperature,
  className = "",
}: WeatherChipProps) {
  const unavailable = status === "unavailable" || !category;
  const displayLabel = unavailable
    ? WEATHER_UNAVAILABLE_LABEL
    : (label?.trim() || "Prakiraan cuaca");
  const tone = unavailable
    ? STYLE_BY_CATEGORY.unavailable
    : STYLE_BY_CATEGORY[category];

  return (
    <span
      role="status"
      aria-label={`Status cuaca: ${displayLabel}`}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${tone} ${className}`}
    >
      <WeatherStatusIcon category={category} unavailable={unavailable} />
      <span>{displayLabel}</span>
      {!unavailable && typeof temperature === "number" && Number.isFinite(temperature) ? (
        <span className="opacity-80">{Math.round(temperature)}°C</span>
      ) : null}
    </span>
  );
}
