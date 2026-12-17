"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";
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
  const [costStatus, setCostStatus] = useState<{
    tone: "ok" | "err";
    text: string;
  } | null>(null);
  const [accountBusy, setAccountBusy] = useState(false);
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
    const parsed = JSON.parse(savedProfileJson) as Partial<UsahaProfile> | null;
    if (parsed && typeof parsed.name === "string") {
      const loc = parsed.location;
      const hasLocation =
        loc != null &&
        typeof loc.id === "string" &&
        typeof loc.adm4 === "string" &&
        typeof loc.lat === "number" &&
        Number.isFinite(loc.lat) &&
        typeof loc.lon === "number" &&
        Number.isFinite(loc.lon);
      storedProfile = {
        ...DEFAULT_USAHA_PROFILE,
        ...parsed,
        name: parsed.name,
        category: CATEGORIES.includes(
          parsed.category as UsahaCategory,
        )
          ? (parsed.category as UsahaCategory)
          : DEFAULT_USAHA_PROFILE.category,
        openTime:
          typeof parsed.openTime === "string" && parsed.openTime
            ? parsed.openTime
            : DEFAULT_USAHA_PROFILE.openTime,
        closeTime:
          typeof parsed.closeTime === "string" && parsed.closeTime
            ? parsed.closeTime
            : DEFAULT_USAHA_PROFILE.closeTime,
        guestEmail:
          typeof parsed.guestEmail === "string" ? parsed.guestEmail : null,
        location: hasLocation
          ? (loc as UsahaProfile["location"])
          : DEFAULT_USAHA_PROFILE.location,
      };
    }
  } catch {
    storedProfile = DEFAULT_USAHA_PROFILE;
  }
  const profile = draftProfile ?? storedProfile;
  const hasUnsavedProfile = draftProfile !== null;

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
        text: "Profil usaha dan koordinat cuaca tersimpan di browser ini (mode demo). Belum tersinkron ke server.",
      });
    } catch {
      setProfileStatus({
        tone: "err",
        text: "Gagal menyimpan perubahan di penyimpanan browser. Perubahan belum tersimpan.",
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
      setCostStatus({
        tone: "ok",
        text: "Biaya per satuan tersimpan di browser ini (mode demo).",
      });
    } catch {
      setCostStatus({
        tone: "err",
        text: "Gagal menyimpan biaya di penyimpanan browser. Biaya belum berubah.",
      });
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
      ...storedProfile,
      guestEmail: emailInput.trim(),
    };
    try {
      window.localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(nextProfile),
      );
      window.dispatchEvent(new Event("pas:storage"));
      // Draft profil yang belum disimpan tetap dipertahankan apa adanya.
      // Hanya emailnya yang diselaraskan agar tidak hilang saat profil
      // disimpan kemudian.
      setDraftProfile((prev) =>
        prev ? { ...prev, guestEmail: nextProfile.guestEmail } : prev,
      );
    } catch {
      setAccountStatus({
        tone: "err",
        text: "Gagal menyimpan email di penyimpanan browser. Email belum tersimpan.",
      });
      return;
    }
    setEmailInput("");
    setAccountStatus({
      tone: "ok",
      text: `Email ${nextProfile.guestEmail} disimpan hanya di browser ini (demo). Email belum diverifikasi, belum terhubung ke akun, dan data belum dipindahkan atau tersinkron.`,
    });
  };

  const handleLogout = async () => {
    if (accountBusy) return;
    setAccountBusy(true);
    setAccountStatus(null);
    try {
      // Akhiri sesi server bila ada. Di mode demo tanpa sesi atau tanpa
      // konfigurasi Supabase, langkah ini dilewati dan pengguna tetap
      // diarahkan ke halaman masuk.
      await createClient().auth.signOut();
    } catch {
      // Tidak ada sesi yang bisa diakhiri di mode demo.
    }
    router.push("/login");
    router.refresh();
  };

  const handleDeleteAccount = () => {
    try {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
      window.localStorage.removeItem(COST_STORAGE_KEY);
      window.dispatchEvent(new Event("pas:storage"));
    } catch {
      setAccountStatus({
        tone: "err",
        text: "Gagal menghapus data demo di penyimpanan browser. Data belum terhapus.",
      });
      return;
    }
    setDeleteConfirm(false);
    setDraftProfile(null);
    setEmailInput("");
    setCostStatus(null);
    setProfileStatus(null);
    setAccountStatus({
      tone: "ok",
      text: "Data demo di browser ini terhapus. Akun server bila ada tidak terhapus dari halaman ini.",
    });
  };

  return (
    <div className="pas-usaha-wrap">
      <header className="pas-usaha-head">
        <div>
          <div className="pas-usaha-title-row">
            <p className="pas-usaha-eyebrow">Usaha</p>
            <span className="pas-usaha-tag">
              {profile.location.isSample
                ? "lokasi contoh"
                : hasUnsavedProfile
                  ? "lokasi dipilih, belum tersimpan"
                  : "lokasi usaha tersimpan lokal"}
            </span>
          </div>
          <h1>Pengaturan usaha, lokasi cuaca &amp; akun</h1>
          <p className="pas-usaha-sub">
            Semua pengaturan di halaman ini disimpan hanya di browser ini
            (mode demo), bukan di server. Pilih lokasi usaha sebenarnya
            untuk cuaca. Lokasi contoh tidak dianggap lokasi usaha.
          </p>
        </div>

        <div className="pas-usaha-quick">
          <Link href="/pengaturan" className="pas-btn pas-btn--primary">
            <Icon name="menu" size={16} />
            Kelola menu (Pengaturan demo)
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
            ) : hasUnsavedProfile ? (
              <span className="pas-usaha-warn-badge">
                Dipilih, belum tersimpan
              </span>
            ) : (
              <span className="pas-usaha-ok-badge">
                Lokasi usaha tersimpan lokal
              </span>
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
            Koordinat pilihan:{" "}
            <strong>
              {profile.location.lat.toFixed(4)}, {profile.location.lon.toFixed(4)}
            </strong>{" "}
            - Kode wilayah <strong>{profile.location.adm4}</strong>.
            {profile.location.isSample
              ? " Ini masih lokasi contoh, pilih lokasi usaha sebenarnya sebelum menyimpan."
              : hasUnsavedProfile
                ? " Koordinat baru berlaku setelah profil disimpan."
                : " Mode demo menyimpan koordinat ini hanya di browser ini. Cuaca server memakai lokasi usaha pada akun server bila sudah masuk."}
          </p>

          {hasUnsavedProfile ? (
            <p className="pas-coord-note">
              Perubahan profil dan lokasi belum tersimpan. Tekan tombol
              simpan di bawah.
            </p>
          ) : null}

          {profileStatus ? (
            <p
              id="usaha-profile-feedback"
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
                <h2 id="usaha-menu-cost-title">
                  Menu contoh &amp; biaya per satuan
                </h2>
                <p className="pas-usaha-desc">
                  Ubah biaya per satuan menu contoh di daftar ini. Nilai
                  tersimpan di browser ini (mode demo) dan belum terbaca di
                  halaman Hasil mode demo untuk estimasi biaya terbuang.
                  Kelola menu lengkap belum tersedia. Halaman Pengaturan
                  masih berupa contoh.
                </p>
              </div>
              <Link href="/pengaturan" className="pas-link-inline">
                Pengaturan demo
              </Link>
            </div>

            <div className="pas-usaha-costs">
              {menuCosts.map((item) => (
                <div key={item.id} className="pas-usaha-cost-row">
                  <div className="pas-usaha-cost-label">
                    <strong>{item.name}</strong>
                    <span>Saat ini: {formatRupiahId(item.unitCost)}</span>
                  </div>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={500}
                    aria-label={`Biaya per satuan ${item.name}`}
                    value={item.unitCost}
                    onChange={(e) => handleCostChange(item.id, e.target.value)}
                  />
                </div>
              ))}
            </div>

            {costStatus ? (
              <p
                className={
                  costStatus.tone === "ok"
                    ? "pas-feedback is-ok"
                    : "pas-feedback is-err"
                }
                role="status"
              >
                {costStatus.text}
              </p>
            ) : null}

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
                {profile.guestEmail ? "email tersimpan lokal" : "mode demo"}
              </span>
            </div>

            <p className="pas-usaha-desc" id="usaha-account-hint">
              Halaman demo ini tidak menghubungkan email ke akun server dan
              tidak memindahkan data tamu secara otomatis. Email berikut
              hanya dicatat di browser ini, belum diverifikasi dan belum
              tersinkron. Untuk akun sungguhan, masuk atau daftar dengan
              email lewat halaman masuk (kode OTP). Data demo di browser
              ini tetap hanya ada di perangkat ini.
            </p>

            {profile.guestEmail ? (
              <p className="pas-coord-note">
                Email tersimpan lokal sebelumnya:{" "}
                <strong>{profile.guestEmail}</strong> (belum terverifikasi
                dan tidak tersinkron).
              </p>
            ) : null}

            <form className="pas-email-form" onSubmit={handleLinkEmail}>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={254}
                value={emailInput}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  setAccountStatus(null);
                }}
                placeholder="email@usahaanda.id"
                aria-label="Email untuk dicatat di perangkat ini (mode demo)"
                aria-describedby="usaha-account-hint"
              />
              <button type="submit" className="pas-btn pas-btn--primary">
                Simpan email di perangkat ini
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
              <Link href="/login" className="pas-btn pas-btn--primary">
                Masuk / daftar dengan email
              </Link>
              <button
                type="button"
                className="pas-btn pas-btn--ghost"
                onClick={() => void handleLogout()}
                disabled={accountBusy}
              >
                <Icon name="logout" size={16} />
                {accountBusy ? "Keluar..." : "Keluar"}
              </button>

              {!deleteConfirm ? (
                <button
                  type="button"
                  className="pas-btn-danger-outline"
                  onClick={() => setDeleteConfirm(true)}
                >
                  Hapus data demo
                </button>
              ) : (
                <div className="pas-delete-confirm" role="alert">
                  <span>
                    Hapus profil dan biaya demo yang tersimpan di browser
                    ini? Akun server bila ada tidak terhapus dari sini.
                  </span>
                  <button
                    type="button"
                    className="pas-btn-danger"
                    onClick={handleDeleteAccount}
                  >
                    Ya, hapus data lokal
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
            <p className="pas-coord-note">
              Keluar mengakhiri sesi server bila ada, lalu kembali ke
              halaman masuk. Data demo di browser ini tidak terhapus saat
              keluar.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
