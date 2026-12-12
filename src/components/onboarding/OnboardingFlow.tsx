"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";

type Draft = {
  name: string;
  category: string;
  city: string;
  open: string;
  close: string;
};

type FieldErrors = Partial<Record<keyof Draft, string>>;

const CATEGORIES = [
  "Makanan",
  "Bakery",
  "Minuman",
  "Katering",
  "Snack",
  "Lainnya",
] as const;

const CITIES = [
  {
    id: "yogyakarta",
    label: "Yogyakarta",
    area: "DI Yogyakarta",
    lat: -7.7956,
    lng: 110.3695,
  },
  {
    id: "bandung",
    label: "Bandung",
    area: "Jawa Barat",
    lat: -6.9175,
    lng: 107.6191,
  },
  {
    id: "surabaya",
    label: "Surabaya",
    area: "Jawa Timur",
    lat: -7.2575,
    lng: 112.7521,
  },
  {
    id: "jakarta",
    label: "Jakarta Selatan",
    area: "DKI Jakarta",
    lat: -6.2615,
    lng: 106.8106,
  },
  {
    id: "denpasar",
    label: "Denpasar",
    area: "Bali",
    lat: -8.6705,
    lng: 115.2126,
  },
  {
    id: "medan",
    label: "Medan",
    area: "Sumatera Utara",
    lat: 3.5952,
    lng: 98.6722,
  },
];

const STEPS = ["Nama usaha", "Kategori", "Lokasi", "Jam buka"];

const INITIAL: Draft = {
  name: "",
  category: "",
  city: "",
  open: "08:00",
  close: "20:00",
};

function validate(draft: Draft, step: number): FieldErrors {
  const errors: FieldErrors = {};

  if (step === 0) {
    const name = draft.name.trim();
    if (name.length < 2) {
      errors.name = "Isi nama usaha minimal 2 huruf.";
    } else if (name.length > 60) {
      errors.name = "Nama usaha maksimal 60 huruf.";
    }
  }

  if (step === 1 && !draft.category) {
    errors.category = "Pilih satu kategori usaha.";
  }

  if (step === 2 && !draft.city) {
    errors.city = "Pilih lokasi usaha.";
  }

  if (step === 3) {
    if (!draft.open) errors.open = "Isi jam buka.";
    if (!draft.close) errors.close = "Isi jam tutup.";
    if (draft.open && draft.close && draft.open === draft.close) {
      errors.close = "Jam tutup harus berbeda dari jam buka.";
    }
  }

  return errors;
}

export default function OnboardingFlow() {
  const baseId = useId();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(INITIAL);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const selectedCity = CITIES.find((city) => city.id === draft.city);

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const goNext = () => {
    if (saving) return;
    const nextErrors = validate(draft, step);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    if (step === STEPS.length - 1) {
      setSaving(true);
      window.setTimeout(() => {
        setSaving(false);
        setDone(true);
      }, 650);
      return;
    }
    setStep((prev) => prev + 1);
  };

  const goBack = () => {
    setErrors({});
    setStep((prev) => Math.max(0, prev - 1));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    goNext();
  };

  if (done) {
    return (
      <section className="onb-card onb-done" aria-live="polite">
        <span className="onb-done-icon">
          <Icon name="check" size={32} />
        </span>
        <h1>Profil usaha siap.</h1>
        <p>
          <strong>{draft.name.trim()}</strong> · {draft.category} ·{" "}
          {selectedCity?.label}
        </p>
        <p className="onb-note">
          Ini masih mode demo. Data profil belum dikirim ke server, jadi akan
          hilang saat halaman dimuat ulang.
        </p>
        <div className="onb-actions">
          <Link href="/beranda" className="onb-btn onb-btn--primary">
            Buka Beranda
            <Icon name="arrow-right" size={16} />
          </Link>
          <button
            type="button"
            className="onb-btn onb-btn--ghost"
            onClick={() => {
              setDraft(INITIAL);
              setStep(0);
              setDone(false);
            }}
          >
            Mulai lagi
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="onb-card" aria-busy={saving}>
      <header className="onb-head">
        <p className="onb-eyebrow">Profil usaha</p>
        <h1>Kenalan dulu, yuk.</h1>
        <p className="onb-lede">
          Empat langkah singkat supaya saran PAS cocok dengan usahamu.
        </p>
      </header>

      <div
        className="onb-progress"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={STEPS.length}
        aria-valuenow={step + 1}
        aria-valuetext={`Langkah ${step + 1} dari ${STEPS.length}: ${STEPS[step]}`}
      >
        <span
          className="onb-progress-bar"
          style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      <ol className="onb-steps">
        {STEPS.map((label, index) => (
          <li
            key={label}
            className={cn(
              "onb-step",
              index === step && "is-current",
              index < step && "is-done",
            )}
          >
            <span className="onb-step-dot">
              {index < step ? <Icon name="check" size={16} /> : index + 1}
            </span>
            <span className="onb-step-label">{label}</span>
          </li>
        ))}
      </ol>

      <form className="onb-form" onSubmit={onSubmit} noValidate>
        {step === 0 ? (
          <div className="onb-field">
            <label htmlFor={`${baseId}-name`}>Nama usaha</label>
            <input
              id={`${baseId}-name`}
              type="text"
              value={draft.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="Contoh: Warung Bu Sari"
              autoComplete="organization"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `${baseId}-name-error` : undefined}
              autoFocus
            />
            {errors.name ? (
              <p className="onb-error" id={`${baseId}-name-error`} role="alert">
                {errors.name}
              </p>
            ) : (
              <p className="onb-help">
                Nama yang biasa dikenal pelangganmu.
              </p>
            )}
          </div>
        ) : null}

        {step === 1 ? (
          <fieldset className="onb-field">
            <legend>Kategori usaha</legend>
            <div className="onb-choices">
              {CATEGORIES.map((category) => (
                <label
                  key={category}
                  className={cn(
                    "onb-choice",
                    draft.category === category && "is-selected",
                  )}
                >
                  <input
                    type="radio"
                    name="category"
                    value={category}
                    checked={draft.category === category}
                    onChange={() => update("category", category)}
                  />
                  <span>{category}</span>
                </label>
              ))}
            </div>
            {errors.category ? (
              <p className="onb-error" role="alert">
                {errors.category}
              </p>
            ) : null}
          </fieldset>
        ) : null}

        {step === 2 ? (
          <div className="onb-field">
            <label htmlFor={`${baseId}-city`}>Lokasi usaha</label>
            <select
              id={`${baseId}-city`}
              value={draft.city}
              onChange={(event) => update("city", event.target.value)}
              aria-invalid={Boolean(errors.city)}
            >
              <option value="">Pilih kota</option>
              {CITIES.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.label} — {city.area}
                </option>
              ))}
            </select>
            {errors.city ? (
              <p className="onb-error" role="alert">
                {errors.city}
              </p>
            ) : null}

            {selectedCity ? (
              <div className="onb-location">
                <span className="onb-location-icon">
                  <Icon name="pin" size={20} />
                </span>
                <div>
                  <strong>{selectedCity.label}</strong>
                  <span>
                    {selectedCity.lat.toFixed(4)}, {selectedCity.lng.toFixed(4)}
                  </span>
                  <span className="onb-location-note">
                    Kode wilayah adm4 untuk cuaca BMKG diisi otomatis saat
                    layanan wilayah tersambung.
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {step === 3 ? (
          <div className="onb-field">
            <span className="onb-legend">Jam buka dan tutup</span>
            <div className="onb-times">
              <div>
                <label htmlFor={`${baseId}-open`}>Buka</label>
                <input
                  id={`${baseId}-open`}
                  type="time"
                  value={draft.open}
                  onChange={(event) => update("open", event.target.value)}
                  aria-invalid={Boolean(errors.open)}
                />
                {errors.open ? (
                  <p className="onb-error" role="alert">
                    {errors.open}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor={`${baseId}-close`}>Tutup</label>
                <input
                  id={`${baseId}-close`}
                  type="time"
                  value={draft.close}
                  onChange={(event) => update("close", event.target.value)}
                  aria-invalid={Boolean(errors.close)}
                />
                {errors.close ? (
                  <p className="onb-error" role="alert">
                    {errors.close}
                  </p>
                ) : null}
              </div>
            </div>
            <p className="onb-help">
              Jam ini dipakai untuk menakar sisa di akhir hari.
            </p>
          </div>
        ) : null}

        <div className="onb-actions">
          {step > 0 ? (
            <button
              type="button"
              className="onb-btn onb-btn--ghost"
              onClick={goBack}
              disabled={saving}
            >
              <Icon name="arrow-left" size={16} />
              Kembali
            </button>
          ) : (
            <Link href="/" className="onb-btn onb-btn--ghost">
              Batal
            </Link>
          )}

          <button
            type="submit"
            className="onb-btn onb-btn--primary"
            disabled={saving}
          >
            {saving
              ? "Menyimpan profil…"
              : step === STEPS.length - 1
                ? "Simpan profil"
                : "Lanjut"}
            <Icon
              name={saving ? "refresh" : "arrow-right"}
              size={16}
              className={saving ? "onb-spin" : undefined}
            />
          </button>
        </div>
      </form>

      <p className="onb-footnote" aria-live="polite">
        {saving
          ? "Menyiapkan profil demo…"
          : "Mode demo: profil belum tersimpan di server."}
      </p>
    </section>
  );
}
