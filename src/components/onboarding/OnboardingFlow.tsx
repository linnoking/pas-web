"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";
import {
  ONBOARDING_CATEGORIES,
  ONBOARDING_LOCATIONS,
  buildBusinessCreatePayload,
  validateOnboardingStep,
  type OnboardingDraft,
  type OnboardingFieldErrors,
} from "@/lib/onboarding";

const STEPS = ["Nama usaha", "Kategori", "Lokasi", "Jam buka"];

const INITIAL: OnboardingDraft = {
  name: "",
  category: "",
  city: "",
  open: "08:00",
  close: "20:00",
};

export default function OnboardingFlow({
  isAuthenticated = false,
}: {
  isAuthenticated?: boolean;
}) {
  const router = useRouter();
  const baseId = useId();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<OnboardingDraft>(INITIAL);
  const [errors, setErrors] = useState<OnboardingFieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<"saved" | "demo" | null>(null);
  const selectedCity = ONBOARDING_LOCATIONS.find(
    (city) => city.id === draft.city,
  );

  const update = <K extends keyof OnboardingDraft>(
    key: K,
    value: OnboardingDraft[K],
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setApiError(null);
  };

  const submitToServer = async () => {
    setSaving(true);
    setApiError(null);
    try {
      const response = await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildBusinessCreatePayload(draft)),
      });

      if (response.status === 401) {
        try {
          if (selectedCity) {
            window.localStorage.setItem(
              "pas:business-profile",
              JSON.stringify({
                name: draft.name.trim(),
                category: draft.category,
                openTime: draft.open,
                closeTime: draft.close,
                guestEmail: null,
                location: {
                  id: selectedCity.id,
                  label: `${selectedCity.label}, ${selectedCity.area}`,
                  adm4: selectedCity.adm4,
                  lat: selectedCity.lat,
                  lon: selectedCity.lng,
                  isSample: false,
                },
              }),
            );
          }
        } catch {
          // Ignore storage issues in restricted browsers.
        }
        setDone("demo");
        return;
      }

      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setApiError(
          body.error ?? "Gagal menyimpan profil usaha. Coba lagi sebentar.",
        );
        return;
      }

      setDone("saved");
      router.refresh();
    } catch {
      setApiError(
        "Koneksi terganggu. Periksa jaringan lalu tekan Simpan profil lagi.",
      );
    } finally {
      setSaving(false);
    }
  };

  const goNext = () => {
    if (saving) return;
    const nextErrors = validateOnboardingStep(draft, step);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    if (step === STEPS.length - 1) {
      void submitToServer();
      return;
    }
    setStep((prev) => prev + 1);
  };

  const goBack = () => {
    setErrors({});
    setApiError(null);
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
          {selectedCity?.label} ({selectedCity?.adm4})
        </p>
        <p className="onb-note">
          {done === "saved"
            ? "Profil usaha dan koordinat cuaca BMKG sudah tersimpan ke akunmu."
            : "Mode demo: profil tersimpan sementara di browser ini dan belum terhubung ke server."}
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
              setDone(null);
              setApiError(null);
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
              {ONBOARDING_CATEGORIES.map((category) => (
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
              {ONBOARDING_LOCATIONS.map((city) => (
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
                    {selectedCity.lat.toFixed(4)}, {selectedCity.lng.toFixed(4)}{" "}
                    · Kode BMKG adm4 {selectedCity.adm4}
                  </span>
                  <span className="onb-location-note">
                    Koordinat dan kode adm4 dipakai untuk memetakan prakiraan
                    cuaca lokasi usahamu.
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

        {apiError ? (
          <p className="onb-error" role="alert">
            {apiError}
          </p>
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
          ? "Menyimpan profil usaha…"
          : isAuthenticated
            ? "Data akan disimpan ke profil usahamu."
            : "Mode demo: profil disimpan lokal tanpa akun."}
      </p>
    </section>
  );
}
