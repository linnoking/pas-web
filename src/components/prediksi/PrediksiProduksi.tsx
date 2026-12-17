"use client";

import { useMemo, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import PageHead from "@/components/pages/PageHead";
import { cn } from "@/lib/cn";
import {
  DEFAULT_FORECAST,
  FORECAST_MODES,
  FORECAST_WEATHER,
  computeForecast,
  forecastErrors,
  type ForecastErrors,
  type ForecastField,
  type ForecastInput,
  type ForecastMode,
  type ForecastWeather,
} from "@/lib/forecast";
import "./prediksi.css";

const nf = new Intl.NumberFormat("id-ID");

function n(value: number) {
  return nf.format(value);
}

function signed(value: number) {
  if (value > 0) return `+${n(value)}`;
  if (value < 0) return `−${n(Math.abs(value))}`;
  return "0";
}

const WEATHER_ICON: Record<ForecastWeather, IconName> = {
  cerah: "sun",
  mendung: "cloud",
  hujan: "cloud-rain",
};

export default function PrediksiProduksi() {
  const [input, setInput] = useState<ForecastInput>(DEFAULT_FORECAST);
  const [errors, setErrors] = useState<ForecastErrors>({});
  const [saving, setSaving] = useState(false);
  const [savedSignature, setSavedSignature] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const result = useMemo(() => computeForecast(input), [input]);
  const signature = [
    input.sold,
    input.preorders,
    input.leftover,
    input.weather,
    input.mode,
  ].join("|");
  const savedCurrent = savedSignature === signature;
  const dirty = savedSignature !== null && !savedCurrent;

  const update = <K extends keyof ForecastInput>(
    field: K,
    value: ForecastInput[K],
  ) => {
    setInput((prev) => ({ ...prev, [field]: value }));
    if (field === "sold" || field === "preorders" || field === "leftover") {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const save = () => {
    if (saving) return;
    const nextErrors = forecastErrors(input);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const first = Object.keys(nextErrors)[0] as ForecastField;
      window.requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>(
          `#prediksi-${first}`,
        )?.focus();
      });
      return;
    }

    setErrors({});
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      setSavedSignature(signature);
    }, 420);
  };

  return (
    <section className="flow prediksi-page">
      <PageHead
        eyebrow="Hasil · Prediksi"
        title="Rencana produksi besok"
        lede="Masukkan bahan pertimbangan, pilih mode risiko, lalu lihat saran produksi per menu. Semua alasan ditampilkan supaya kamu tetap yang memutuskan."
        side={
          <span className="flow-badge">
            <Icon name="bulb" size={16} />
            <strong>{n(result.total)}</strong> porsi disarankan
          </span>
        }
      />

      <p className="flow-demo">
        <Icon name="info" size={16} />
        <span>
          Saran di halaman ini dihitung dari data contoh 7 hari terakhir, bukan
          ramalan otomatis. Angka berubah saat isian diubah.
        </span>
      </p>

      {savedCurrent ? (
        <div className="prediksi-saved" role="status">
          <span className="prediksi-saved-icon">
            <Icon name="check" size={20} />
          </span>
          <div>
            <strong>Rencana besok tersimpan di halaman ini.</strong>
            <p>
              {n(result.total)} porsi untuk 3 menu · {signed(result.delta)} dari
              rencana awal {n(result.planTotal)} porsi.
            </p>
          </div>
          <button
            type="button"
            className="flow-btn flow-btn--ghost is-small"
            onClick={() =>
              formRef.current?.querySelector<HTMLElement>("#prediksi-sold")?.focus()
            }
          >
            <Icon name="edit" size={16} />
            Ubah rencana
          </button>
        </div>
      ) : null}

      <div className="prediksi-layout">
        <form
          className="flow-card prediksi-form"
          ref={formRef}
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
          noValidate
          aria-busy={saving}
        >
          <header className="flow-card-head">
            <div>
              <p className="prediksi-eyebrow">Bahan pertimbangan</p>
              <h2>Isi kondisi besok</h2>
              <p>Angka boleh dikosongkan dan dianggap 0.</p>
            </div>
          </header>

          <div className="prediksi-number-grid">
            {(
              [
                ["sold", "Terjual kemarin", "porsi", "Contoh: 79"],
                ["preorders", "Pre-order besok", "porsi", "Sudah masuk"],
                ["leftover", "Sisa layak jual", "porsi", "Masih bisa dijual"],
              ] as Array<[ForecastField, string, string, string]>
            ).map(([field, label, suffix, help]) => (
              <div className="flow-field" key={field}>
                <label htmlFor={`prediksi-${field}`}>{label}</label>
                <div className="flow-input-suffix">
                  <input
                    id={`prediksi-${field}`}
                    type="text"
                    inputMode="numeric"
                    value={input[field]}
                    onChange={(event) => update(field, event.target.value)}
                    placeholder="0"
                    aria-invalid={Boolean(errors[field])}
                    aria-describedby={
                      errors[field]
                        ? `prediksi-${field}-error`
                        : `prediksi-${field}-help`
                    }
                  />
                  <span aria-hidden="true">{suffix}</span>
                </div>
                {errors[field] ? (
                  <p
                    className="flow-error"
                    id={`prediksi-${field}-error`}
                    role="alert"
                  >
                    {errors[field]}
                  </p>
                ) : (
                  <p className="flow-help" id={`prediksi-${field}-help`}>
                    {help}
                  </p>
                )}
              </div>
            ))}
          </div>

          <fieldset className="flow-choices prediksi-choices">
            <legend>Cuaca besok</legend>
            {FORECAST_WEATHER.map((weather) => (
              <label
                className={cn(
                  "flow-choice",
                  input.weather === weather.id && "is-selected",
                )}
                key={weather.id}
              >
                <input
                  type="radio"
                  name="prediksi-weather"
                  value={weather.id}
                  checked={input.weather === weather.id}
                  onChange={() => update("weather", weather.id)}
                />
                <span>
                  <strong className="prediksi-choice-title">
                    <Icon name={WEATHER_ICON[weather.id]} size={16} />
                    {weather.label}
                  </strong>
                  <small>{weather.desc}</small>
                </span>
              </label>
            ))}
          </fieldset>

          <fieldset className="flow-choices prediksi-modes">
            <legend>Mode risiko</legend>
            {FORECAST_MODES.map((mode) => (
              <label
                className={cn(
                  "flow-choice",
                  input.mode === mode.id && "is-selected",
                )}
                key={mode.id}
              >
                <input
                  type="radio"
                  name="prediksi-mode"
                  value={mode.id}
                  checked={input.mode === mode.id}
                  onChange={() => update("mode", mode.id as ForecastMode)}
                />
                <span>
                  <strong>{mode.label}</strong>
                  <small>{mode.desc}</small>
                </span>
              </label>
            ))}
          </fieldset>

          <p className="prediksi-form-note">
            <Icon name="info" size={16} />
            Mode hemat mengurangi produksi, mode aman menambah sedikit cadangan.
          </p>
        </form>

        <article className="flow-card prediksi-result">
          <header className="prediksi-result-head">
            <div>
              <p className="prediksi-eyebrow">Saran produksi</p>
              <h2>{n(result.total)} porsi</h2>
              <p>
                Rencana awal {n(result.planTotal)} porsi ·{" "}
                {signed(result.delta)}
              </p>
            </div>
            <span
              className={cn(
                "flow-chip",
                result.delta > 0
                  ? "is-info"
                  : result.delta < 0
                    ? "is-ok"
                    : "is-neutral",
              )}
            >
              {result.delta === 0
                ? "Sama dengan rencana"
                : result.delta > 0
                  ? "Naik dari rencana"
                  : "Turun dari rencana"}
            </span>
          </header>

          <div className="prediksi-rows">
            {result.rows.map((row) => {
              const percent = row.capacity
                ? Math.min(100, Math.round((row.suggested / row.capacity) * 100))
                : 0;
              return (
                <div className="prediksi-row" key={row.menuId}>
                  <div className="prediksi-row-head">
                    <strong>{row.name}</strong>
                    <span>
                      {n(row.plan)} <Icon name="arrow-right" size={16} />{" "}
                      <strong>{n(row.suggested)}</strong> porsi
                    </span>
                  </div>
                  <div
                    className="prediksi-bar"
                    role="img"
                    aria-label={`${row.name}: ${row.suggested} dari kapasitas ${row.capacity} porsi`}
                  >
                    <span style={{ width: `${percent}%` }} />
                  </div>
                  <div className="prediksi-row-foot">
                    <span>Kapasitas {n(row.capacity)} porsi</span>
                    <span
                      className={cn(
                        "flow-chip",
                        row.delta > 0
                          ? "is-info"
                          : row.delta < 0
                            ? "is-ok"
                            : "is-neutral",
                      )}
                    >
                      {row.delta === 0 ? "Sama" : `${signed(row.delta)} porsi`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="prediksi-reasons">
            <h3>
              <Icon name="bulb" size={16} />
              Kenapa disarankan begini
            </h3>
            <ul>
              {result.reasons.map((reason) => (
                <li key={reason}>
                  <Icon name="check" size={16} />
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        </article>
      </div>

      <div className="flow-savebar">
        <div>
          <strong>
            Saran {n(result.total)} porsi · {signed(result.delta)} dari rencana
          </strong>
          <span>
            {dirty
              ? "Ada perubahan yang belum disimpan"
              : savedCurrent
                ? "Rencana tersimpan di halaman ini"
                : "Saran berubah saat isian diubah"}
          </span>
        </div>
        <button
          type="button"
          className="flow-btn flow-btn--primary"
          onClick={save}
          disabled={saving}
        >
          {saving
            ? "Menyimpan rencana…"
            : savedCurrent
              ? "Simpan ulang rencana"
              : "Simpan rencana besok"}
          <Icon
            name={saving ? "refresh" : "check"}
            size={16}
            className={saving ? "flow-spin" : undefined}
          />
        </button>
      </div>

      <p className="flow-note">
        Rencana ini belum masuk ke daftar produksi atau mengubah stok. Simpan
        permanen menunggu koneksi data PAS.
      </p>
    </section>
  );
}
