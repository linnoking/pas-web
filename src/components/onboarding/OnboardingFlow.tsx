"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Icon } from "@/components/icons";
import SmoothScrollProvider from "@/components/motion/SmoothScrollProvider";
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
  const prefersReducedMotion = useReducedMotion();
  const router = useRouter();
  const baseId = useId();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<OnboardingDraft>(INITIAL);
  const [errors, setErrors] = useState<OnboardingFieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<"saved" | "demo" | null>(null);
  const [cityQuery, setCityQuery] = useState("");
  const [cityResults, setCityResults] = useState<
    Array<{ id: string; label: string; lat: number; lon: number }>
  >([]);
  const [searchingCity, setSearchingCity] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);

  useEffect(() => {
    const q = cityQuery.trim();
    if (q.length < 2) return;
    const timer = window.setTimeout(async () => {
      setSearchingCity(true);
      try {
        const res = await fetch(
          `/api/weather/search?q=${encodeURIComponent(q)}`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const data = (await res.json()) as {
            results?: Array<{ id: string; label: string; lat: number; lon: number }>;
          };
          setCityResults(data.results ?? []);
        }
      } finally {
        setSearchingCity(false);
      }
    }, 280);
    return () => window.clearTimeout(timer);
  }, [cityQuery]);

  const activeLocation = draft.customLocation
    ? {
        label: draft.customLocation.label,
        lat: draft.customLocation.lat,
        lng: draft.customLocation.lng,
      }
    : ONBOARDING_LOCATIONS.find((city) => city.id === draft.city) ?? null;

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
          if (activeLocation) {
            window.localStorage.setItem(
              "pas:business-profile",
              JSON.stringify({
                name: draft.name.trim(),
                category: draft.category,
                openTime: draft.open,
                closeTime: draft.close,
                guestEmail: null,
                location: {
                  id: draft.customLocation?.id ?? draft.city,
                  label: activeLocation.label,
                  adm4: "",
                  lat: activeLocation.lat,
                  lon: activeLocation.lng,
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
      window.dispatchEvent(new Event("pas:business-updated"));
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
      <SmoothScrollProvider>
        <motion.section
          className="onb-card onb-done"
          aria-live="polite"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="onb-done-icon">
            <Icon name="check" size={32} />
          </span>
          <h1>Profil usaha siap.</h1>
          <p>
            <strong>{draft.name.trim()}</strong> · {draft.category} ·{" "}
            {activeLocation?.label ?? "Indonesia"}
          </p>
          <p className="onb-note">
            {done === "saved"
              ? "Profil usaha dan koordinat cuaca sudah tersimpan."
              : "Mode demo: profil tersimpan sementara di browser ini."}
          </p>
          <div className="onb-actions">
            <Link href="/beranda?welcome=1" className="onb-btn onb-btn--primary">
              Buka Beranda &amp; panduan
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
        </motion.section>
      </SmoothScrollProvider>
    );
  }

  return (
    <SmoothScrollProvider>
      <motion.section
        className="onb-card"
        aria-busy={saving}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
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
            <legend>Kategori usaha (bisa pilih lebih dari satu)</legend>
            <div className="onb-choices">
              {ONBOARDING_CATEGORIES.map((category) => {
                const selectedList = draft.category
                  ? draft.category
                      .split(",")
                      .map((c) => c.trim())
                      .filter(Boolean)
                  : [];
                const checked = selectedList.includes(category);
                return (
                  <label
                    key={category}
                    className={cn("onb-choice", checked && "is-selected")}
                  >
                    <input
                      type="checkbox"
                      name="category"
                      value={category}
                      checked={checked}
                      onChange={() => {
                        const next = checked
                          ? selectedList.filter((item) => item !== category)
                          : [...selectedList, category];
                        update("category", next.join(", "));
                      }}
                    />
                    <span>{category}</span>
                  </label>
                );
              })}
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
            <label htmlFor={`${baseId}-city`}>
              Cari kecamatan / kota se-Indonesia
            </label>
            <input
              id={`${baseId}-city`}
              type="search"
              role="combobox"
              aria-autocomplete="list"
              aria-controls={`${baseId}-city-list`}
              aria-expanded={cityOpen}
              value={cityOpen ? cityQuery : (activeLocation?.label ?? "")}
              onFocus={() => {
                setCityQuery("");
                setCityResults([]);
                setCityOpen(true);
              }}
              onChange={(event) => {
                const val = event.target.value;
                setCityQuery(val);
                if (val.trim().length < 2) setCityResults([]);
                setCityOpen(true);
              }}
              placeholder="Ketik nama kecamatan/kota (mis. Pati, Malang, Sleman)..."
              aria-invalid={Boolean(errors.city)}
            />
            {cityOpen ? (
              <div
                id={`${baseId}-city-list`}
                role="listbox"
                style={{
                  marginTop: 6,
                  maxHeight: 220,
                  overflowY: "auto",
                  borderRadius: 12,
                  border: "1px solid #cdebd9",
                  background: "#ffffff",
                  padding: 6,
                  boxShadow: "0 10px 24px rgba(12,41,24,0.1)",
                }}
              >
                {cityQuery.trim().length < 2 ? (
                  <p style={{ padding: "8px 10px", fontSize: 12, color: "#4a6655", margin: 0 }}>
                    Ketik min. 2 huruf nama kecamatan/kota di Indonesia...
                  </p>
                ) : null}
                {searchingCity ? (
                  <p style={{ padding: "8px 10px", fontSize: 12, color: "#4a6655", margin: 0 }}>
                    Mencari lokasi...
                  </p>
                ) : null}
                {cityResults.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    role="option"
                    aria-selected={draft.city === loc.id}
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        city: loc.id,
                        customLocation: {
                          id: loc.id,
                          label: loc.label,
                          lat: loc.lat,
                          lng: loc.lon,
                        },
                      }));
                      setErrors((prev) => ({ ...prev, city: undefined }));
                      setCityQuery(loc.label);
                      setCityOpen(false);
                    }}
                    style={{
                      display: "flex",
                      width: "100%",
                      minHeight: 42,
                      alignItems: "center",
                      borderRadius: 8,
                      border: 0,
                      background: "transparent",
                      padding: "8px 10px",
                      textAlign: "left",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#0c2918",
                      cursor: "pointer",
                    }}
                  >
                    {loc.label}
                  </button>
                ))}
                {!searchingCity &&
                cityQuery.trim().length >= 2 &&
                cityResults.length === 0 ? (
                  <p style={{ padding: "8px 10px", fontSize: 12, color: "#4a6655", margin: 0 }}>
                    Lokasi tidak ditemukan. Coba nama kecamatan/kota lain.
                  </p>
                ) : null}
              </div>
            ) : null}
            {errors.city ? (
              <p className="onb-error" role="alert">
                {errors.city}
              </p>
            ) : null}

            {activeLocation ? (
              <div className="onb-location">
                <span className="onb-location-icon">
                  <Icon name="pin" size={20} />
                </span>
                <div>
                  <strong>{activeLocation.label}</strong>
                  <span>
                    {activeLocation.lat.toFixed(4)},{" "}
                    {activeLocation.lng.toFixed(4)} · Prakiraan cuaca Open-Meteo
                  </span>
                  <span className="onb-location-note">
                    Koordinat ini dipakai untuk memetakan prakiraan cuaca lokasi
                    usahamu secara otomatis.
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
    </motion.section>
    </SmoothScrollProvider>
  );
}
