"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
import {
  DEFAULT_USAHA_MENU_COSTS,
  DEFAULT_USAHA_PROFILE,
  WEATHER_LOCATION_PRESETS,
  formatRupiahId,
  validateGuestEmailLink,
  validateUsahaProfile,
  type UsahaCategory,
  type UsahaMenuCostItem,
  type UsahaProfile,
} from "@/lib/usaha";

const PROFILE_STORAGE_KEY = "pas:business-profile";
const COST_STORAGE_KEY = "pas:menu-costs";
const EMPTY_OBJECT_JSON = "{}";
const EMPTY_PROFILE_JSON = "null";

const CATEGORIES: UsahaCategory[] = [
  "Makanan",
  "Bakery",
  "Minuman",
  "Katering",
  "Snack",
  "Lainnya",
];

function subscribeLocalStorage(onStoreChange: () => void) {
  const onStorage = () => onStoreChange();
  window.addEventListener("storage", onStorage);
  window.addEventListener("pas:storage", onStorage);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pas:storage", onStorage);
  };
}

function readStorageString(key: string, fallback: string): string {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export default function UsahaWorkspace() {
  const router = useRouter();
  const [draftProfile, setDraftProfile] = useState<UsahaProfile | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [profileStatus, setProfileStatus] = useState<{
    tone: "ok" | "err";
    text: string;
  } | null>(null);
  const [accountStatus, setAccountStatus] = useState<{
    tone: "ok" | "err";
    text: string;
  } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const savedProfileJson = useSyncExternalStore(
    subscribeLocalStorage,
    () => readStorageString(PROFILE_STORAGE_KEY, EMPTY_PROFILE_JSON),
    () => EMPTY_PROFILE_JSON,
  );
  const savedCostsJson = useSyncExternalStore(
    subscribeLocalStorage,
    () => readStorageString(COST_STORAGE_KEY, EMPTY_OBJECT_JSON),
    () => EMPTY_OBJECT_JSON,
  );

  let storedProfile: UsahaProfile = DEFAULT_USAHA_PROFILE;
  try {
    const parsed = JSON.parse(savedProfileJson) as UsahaProfile | null;
    if (parsed && typeof parsed.name === "string") {
      storedProfile = parsed;
    }
  } catch {
    storedProfile = DEFAULT_USAHA_PROFILE;
  }
  const profile = draftProfile ?? storedProfile;

  let costOverrides: Record<string, number> = {};
  try {
    const parsed = JSON.parse(savedCostsJson) as Record<string, number>;
    if (parsed && typeof parsed === "object") {
      costOverrides = parsed;
    }
  } catch {
    costOverrides = {};
  }
  const menuCosts: UsahaMenuCostItem[] = DEFAULT_USAHA_MENU_COSTS.map((item) =>
    typeof costOverrides[item.id] === "number" && costOverrides[item.id] >= 0
      ? { ...item, unitCost: costOverrides[item.id] }
      : item,
  );

  const updateProfile = (updater: (prev: UsahaProfile) => UsahaProfile) => {
    setDraftProfile((prev) => updater(prev ?? storedProfile));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateUsahaProfile(profile);
    if (err) {
      setProfileStatus({ tone: "err", text: err });
      return;
    }
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      window.dispatchEvent(new Event("pas:storage"));
      setDraftProfile(null);
      setProfileStatus({
        tone: "ok",
        text: "Profil usaha dan koordinat cuaca tersimpan.",
      });
    } catch {
      setProfileStatus({
        tone: "err",
        text: "Gagal menyimpan perubahan di penyimpanan browser.",
      });
    }
  };

  const handleLocationChange = (presetId: string) => {
    const found = WEATHER_LOCATION_PRESETS.find((item) => item.id === presetId);
    if (!found) return;
    updateProfile((prev) => ({
      ...prev,
      location: { ...found, isSample: false },
    }));
    setProfileStatus(null);
  };

  const handleCostChange = (menuId: string, raw: string) => {
    const value = Math.max(0, Number.parseInt(raw || "0", 10) || 0);
    try {
      const map: Record<string, number> = {};
      for (const item of menuCosts) {
        map[item.id] = item.id === menuId ? value : item.unitCost;
      }
      window.localStorage.setItem(COST_STORAGE_KEY, JSON.stringify(map));
      window.dispatchEvent(new Event("pas:storage"));
    } catch {
      // Ignore storage errors in demo mode.
    }
  };

  const handleLinkEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateGuestEmailLink(emailInput);
    if (err) {
      setAccountStatus({ tone: "err", text: err });
      return;
    }
    const nextProfile: UsahaProfile = {
      ...profile,
      guestEmail: emailInput.trim(),
    };
    try {
      window.localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(nextProfile),
      );
      window.dispatchEvent(new Event("pas:storage"));
      setDraftProfile(null);
    } catch {
      // Ignore storage errors.
    }
    setEmailInput("");
    setAccountStatus({
      tone: "ok",
      text: `Email ${nextProfile.guestEmail} terhubung. Data mode tamu siap dipindahkan.`,
    });
  };

  const handleLogout = () => {
    router.push("/login");
  };

  const handleDeleteAccount = () => {
    try {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
      window.localStorage.removeItem(COST_STORAGE_KEY);
      window.dispatchEvent(new Event("pas:storage"));
    } catch {
      // Ignore storage errors.
    }
    setDeleteConfirm(false);
    setDraftProfile(null);
    setAccountStatus({
      tone: "ok",
      text: "Data sesi lokal dihapus. Mengarahkan ke halaman awal...",
    });
    router.push("/");
  };

  return (
    <div className="pas-usaha-wrap">
      <header className="pas-usaha-head">
        <div>
          <div className="pas-usaha-title-row">
            <p className="pas-usaha-eyebrow">Usaha</p>
            <span className="pas-usaha-tag">
              {profile.location.isSample ? "lokasi contoh" : "lokasi tersimpan"}
            </span>
          </div>
          <h1>Pengaturan usaha, lokasi cuaca &amp; akun</h1>
          <p className="pas-usaha-sub">
            Semua pengaturan usaha dalam satu tempat. Lokasi yang dipilih di
            sini dipakai untuk prakiraan cuaca, bukan lokasi contoh.
          </p>
        </div>

        <div className="pas-usaha-quick">
          <Link href="/pengaturan" className="pas-btn pas-btn--primary">
            <Icon name="menu" size={16} />
            Kelola menu
          </Link>
          <Link href="/stok" className="pas-btn pas-btn--ghost">
            Stok harian
          </Link>
        </div>
      </header>

      <div className="pas-usaha-grid">
        <form
          className="pas-usaha-card"
          onSubmit={handleSaveProfile}
          aria-labelledby="usaha-profil-title"
        >
          <div className="pas-usaha-card-head">
            <h2 id="usaha-profil-title">Profil usaha &amp; jam operasional</h2>
          </div>

          <label className="pas-field">
            <span>Nama usaha</span>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => {
                updateProfile((p) => ({ ...p, name: e.target.value }));
                setProfileStatus(null);
              }}
              placeholder="Contoh: Warung Bu Sari"
            />
          </label>

          <label className="pas-field">
            <span>Kategori usaha</span>
            <select
              value={profile.category}
              onChange={(e) => {
                updateProfile((p) => ({
                  ...p,
                  category: e.target.value as UsahaCategory,
                }));
                setProfileStatus(null);
              }}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <div className="pas-field-row">
            <label className="pas-field">
              <span>Jam buka</span>
              <input
                type="time"
                value={profile.openTime}
                onChange={(e) => {
                  updateProfile((p) => ({ ...p, openTime: e.target.value }));
                  setProfileStatus(null);
                }}
              />
            </label>
            <label className="pas-field">
              <span>Jam tutup</span>
              <input
                type="time"
                value={profile.closeTime}
                onChange={(e) => {
                  updateProfile((p) => ({ ...p, closeTime: e.target.value }));
                  setProfileStatus(null);
                }}
              />
            </label>
          </div>

          <div className="pas-usaha-divider" />

          <div className="pas-usaha-card-head">
            <h2>Lokasi untuk cuaca</h2>
            {profile.location.isSample ? (
              <span className="pas-usaha-warn-badge">Masih lokasi contoh</span>
            ) : (
              <span className="pas-usaha-ok-badge">Lokasi usaha aktif</span>
            )}
          </div>

          <label className="pas-field">
            <span>Wilayah (kode BMKG adm4)</span>
            <select
              value={profile.location.id}
              onChange={(e) => handleLocationChange(e.target.value)}
            >
              {WEATHER_LOCATION_PRESETS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.label} ({loc.adm4})
                </option>
              ))}
            </select>
          </label>

          <p className="pas-coord-note">
            Koordinat aktif:{" "}
            <strong>
              {profile.location.lat.toFixed(4)}, {profile.location.lon.toFixed(4)}
            </strong>{" "}
            - Kode wilayah <strong>{profile.location.adm4}</strong>
          </p>

          {profileStatus ? (
            <p
              className={
                profileStatus.tone === "ok"
                  ? "pas-feedback is-ok"
                  : "pas-feedback is-err"
              }
              role="status"
            >
              {profileStatus.text}
            </p>
          ) : null}

          <button type="submit" className="pas-btn pas-btn--primary">
            Simpan profil &amp; lokasi
          </button>
        </form>

        <div className="pas-usaha-col">
          <section
            className="pas-usaha-card"
            aria-labelledby="usaha-menu-cost-title"
          >
            <div className="pas-usaha-card-head">
              <div>
                <h2 id="usaha-menu-cost-title">Menu &amp; biaya per satuan</h2>
                <p className="pas-usaha-desc">
                  Biaya per satuan dipakai untuk menghitung estimasi biaya
                  terbuang di halaman Hasil.
                </p>
              </div>
              <Link href="/pengaturan" className="pas-link-inline">
                Semua menu
              </Link>
            </div>

            <div className="pas-usaha-costs">
              {menuCosts.map((item) => (
                <div key={item.id} className="pas-usaha-cost-row">
                  <div>
                    <strong>{item.name}</strong>
                    <span>Saat ini: {formatRupiahId(item.unitCost)}</span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    aria-label={`Biaya per satuan ${item.name}`}
                    value={item.unitCost}
                    onChange={(e) => handleCostChange(item.id, e.target.value)}
                  />
                </div>
              ))}
            </div>

            <div className="pas-usaha-sublinks">
              <Link href="/stok" className="pas-sublink">
                <span>Stok harian</span>
                <Icon name="chevron-right" size={16} />
              </Link>
              <Link href="/nota" className="pas-sublink">
                <span>Catat nota masuk</span>
                <Icon name="chevron-right" size={16} />
              </Link>
            </div>
          </section>

          <section
            className="pas-usaha-card"
            aria-labelledby="usaha-account-title"
          >
            <div className="pas-usaha-card-head">
              <h2 id="usaha-account-title">Akun &amp; sinkronisasi</h2>
              <span className="pas-usaha-tag">
                {profile.guestEmail ? "email terhubung" : "mode tamu"}
              </span>
            </div>

            <p className="pas-usaha-desc">
              {profile.guestEmail
                ? `Terhubung dengan ${profile.guestEmail}. Catatan usahamu siap disinkronkan.`
                : "Hubungkan email untuk memindahkan catatan dari mode tamu agar tidak hilang saat berganti perangkat."}
            </p>

            <form className="pas-email-form" onSubmit={handleLinkEmail}>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  setAccountStatus(null);
                }}
                placeholder="email@usahaanda.id"
                aria-label="Email untuk menghubungkan akun"
              />
              <button type="submit" className="pas-btn pas-btn--primary">
                Hubungkan email
              </button>
            </form>

            {accountStatus ? (
              <p
                className={
                  accountStatus.tone === "ok"
                    ? "pas-feedback is-ok"
                    : "pas-feedback is-err"
                }
                role="status"
              >
                {accountStatus.text}
              </p>
            ) : null}

            <div className="pas-account-actions">
              <button
                type="button"
                className="pas-btn pas-btn--ghost"
                onClick={handleLogout}
              >
                <Icon name="logout" size={16} />
                Keluar
              </button>

              {!deleteConfirm ? (
                <button
                  type="button"
                  className="pas-btn-danger-outline"
                  onClick={() => setDeleteConfirm(true)}
                >
                  Hapus akun
                </button>
              ) : (
                <div className="pas-delete-confirm" role="alert">
                  <span>Yakin hapus akun dan data sesi ini?</span>
                  <button
                    type="button"
                    className="pas-btn-danger"
                    onClick={handleDeleteAccount}
                  >
                    Ya, hapus
                  </button>
                  <button
                    type="button"
                    className="pas-btn pas-btn--ghost"
                    onClick={() => setDeleteConfirm(false)}
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
