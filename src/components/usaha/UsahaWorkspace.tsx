"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";
import {
  DEFAULT_USAHA_MENU_COSTS,
  DEFAULT_USAHA_PROFILE,
  WEATHER_LOCATION_PRESETS,
  formatCategories,
  formatRupiahId,
  parseCategories,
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
];

type WorkspaceMode = "loading" | "demo" | "live" | "error";
type BusinessResponse = {
  business: Tables<"businesses"> | null;
  account?: {
    ownerName?: string | null;
    email?: string | null;
  };
  error?: string;
};
type MenusResponse = {
  businessId: string | null;
  menus: Tables<"menus">[];
  error?: string;
};

function profileFromBusiness(
  business: Tables<"businesses">,
): UsahaProfile {
  const savedCoordinates =
    typeof business.latitude === "number" &&
    typeof business.longitude === "number"
      ? { lat: business.latitude, lon: business.longitude }
      : null;
  const preset = WEATHER_LOCATION_PRESETS.find(
    (item) =>
      savedCoordinates !== null &&
      Math.abs(item.lat - savedCoordinates.lat) < 0.001 &&
      Math.abs(item.lon - savedCoordinates.lon) < 0.001,
  );
  return {
    name: business.name,
    category: formatCategories(parseCategories(business.category)),
    openTime: business.open_time?.slice(0, 5) || DEFAULT_USAHA_PROFILE.openTime,
    closeTime:
      business.close_time?.slice(0, 5) || DEFAULT_USAHA_PROFILE.closeTime,
    guestEmail: null,
    location: preset
      ? { ...preset, isSample: false }
      : savedCoordinates
        ? {
            id: "saved-location",
            label:
              business.address
                ?.replace(/\s*\(adm4:[^)]*\)/gi, "")
                .trim() || "Koordinat usaha tersimpan",
            adm4: "",
            lat: savedCoordinates.lat,
            lon: savedCoordinates.lon,
            isSample: false,
          }
        : DEFAULT_USAHA_PROFILE.location,
  };
}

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
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("loading");
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [serverBusiness, setServerBusiness] =
    useState<Tables<"businesses"> | null>(null);
  const [serverMenus, setServerMenus] = useState<Tables<"menus">[]>([]);
  const [serverBusinessId, setServerBusinessId] = useState<string | null>(null);
  const [accountInfo, setAccountInfo] = useState<{
    ownerName: string | null;
    email: string | null;
  }>({ ownerName: null, email: null });
  const [ownerNameInput, setOwnerNameInput] = useState("");
  const [cityQuery, setCityQuery] = useState("");
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const categoryComboRef = useRef<HTMLDivElement>(null);
  const cityComboRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!categoryDropdownOpen && !cityDropdownOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (categoryDropdownOpen && !categoryComboRef.current?.contains(target)) {
        setCategoryDropdownOpen(false);
      }
      if (cityDropdownOpen && !cityComboRef.current?.contains(target)) {
        setCityDropdownOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCategoryDropdownOpen(false);
        setCityDropdownOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [categoryDropdownOpen, cityDropdownOpen]);
  const [cityResults, setCityResults] = useState<
    Array<{
      id: string;
      label: string;
      adm4: string;
      lat: number;
      lon: number;
      isSample?: boolean;
    }>
  >([]);
  const [searchingCity, setSearchingCity] = useState(false);

  useEffect(() => {
    const q = cityQuery.trim();
    if (q.length < 2) {
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearchingCity(true);
      try {
        const res = await fetch(
          `/api/weather/search?q=${encodeURIComponent(q)}`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const data = (await res.json()) as {
            results?: typeof cityResults;
          };
          setCityResults(data.results ?? []);
        }
      } finally {
        setSearchingCity(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [cityQuery]);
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
  const [profileBusy, setProfileBusy] = useState(false);
  const [accountBusy, setAccountBusy] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [costDrafts, setCostDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const businessResponse = await fetch("/api/business", {
          cache: "no-store",
        });
        if (businessResponse.status === 401) {
          if (active) setWorkspaceMode("demo");
          return;
        }
        const businessBody =
          (await businessResponse.json()) as BusinessResponse;
        if (!businessResponse.ok) {
          throw new Error(
            businessBody.error ?? "Gagal memuat profil usaha.",
          );
        }

        const menusResponse = await fetch("/api/menus?includeInactive=true", {
          cache: "no-store",
        });
        const menusBody = (await menusResponse.json()) as MenusResponse;
        if (!menusResponse.ok || !Array.isArray(menusBody.menus)) {
          throw new Error(menusBody.error ?? "Gagal memuat daftar menu.");
        }
        if (!active) return;
        setServerBusiness(businessBody.business);
        setServerBusinessId(businessBody.business?.id ?? null);
        setServerMenus(menusBody.menus);
        const loadedOwnerName = businessBody.account?.ownerName ?? null;
        setAccountInfo({
          ownerName: loadedOwnerName,
          email: businessBody.account?.email ?? null,
        });
        setOwnerNameInput(loadedOwnerName ?? "");
        setWorkspaceMode("live");
      } catch (error) {
        if (!active) return;
        setWorkspaceError(
          error instanceof Error
            ? error.message
            : "Gagal memuat pengaturan usaha.",
        );
        setWorkspaceMode("error");
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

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
        category: formatCategories(parseCategories(parsed.category)),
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
  const baseProfile =
    workspaceMode === "live"
      ? serverBusiness
        ? profileFromBusiness(serverBusiness)
        : DEFAULT_USAHA_PROFILE
      : storedProfile;
  const profile = draftProfile ?? baseProfile;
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
  const menuCosts: UsahaMenuCostItem[] =
    workspaceMode === "live"
      ? serverMenus.map((menu) => ({
          id: menu.id,
          name: menu.name,
          unitCost: menu.estimated_cost ?? 0,
        }))
      : DEFAULT_USAHA_MENU_COSTS.map((item) =>
          typeof costOverrides[item.id] === "number" &&
          costOverrides[item.id] >= 0
            ? { ...item, unitCost: costOverrides[item.id] }
            : item,
        );

  const updateProfile = (updater: (prev: UsahaProfile) => UsahaProfile) => {
    setDraftProfile((prev) => updater(prev ?? baseProfile));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateUsahaProfile(profile);
    if (err) {
      setProfileStatus({ tone: "err", text: err });
      return;
    }
    if (workspaceMode === "live") {
      setProfileBusy(true);
      setProfileStatus(null);
      try {
        const response = await fetch("/api/business", {
          method: serverBusinessId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(serverBusinessId ? { id: serverBusinessId } : {}),
            name: profile.name,
            category: profile.category,
            address: profile.location.label,
            latitude: profile.location.lat,
            longitude: profile.location.lon,
            open_time: profile.openTime,
            close_time: profile.closeTime,
            timezone: serverBusiness?.timezone ?? "Asia/Jakarta",
          }),
        });
        const result = (await response.json()) as BusinessResponse;
        if (!response.ok || !result.business) {
          throw new Error(result.error ?? "Profil usaha gagal disimpan.");
        }
        const trimmedOwner = ownerNameInput.trim();
        if (
          trimmedOwner.length > 0 &&
          trimmedOwner !== (accountInfo.ownerName ?? "")
        ) {
          const { error: userUpdateError } =
            await createClient().auth.updateUser({
              data: { full_name: trimmedOwner },
            });
          if (!userUpdateError) {
            setAccountInfo((prev) => ({ ...prev, ownerName: trimmedOwner }));
          }
        }
        setServerBusiness(result.business);
        setServerBusinessId(result.business.id);
        setDraftProfile(null);
        window.dispatchEvent(new Event("pas:business-updated"));
        router.refresh();
        setProfileStatus({
          tone: "ok",
          text: "Profil pemilik, usaha, jam operasional, dan lokasi cuaca tersimpan di server.",
        });
      } catch (error) {
        setProfileStatus({
          tone: "err",
          text:
            error instanceof Error
              ? error.message
              : "Profil usaha gagal disimpan.",
        });
      } finally {
        setProfileBusy(false);
      }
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

  const handleCostChange = (menuId: string, raw: string) => {
    if (workspaceMode === "live") {
      setCostDrafts((prev) => ({ ...prev, [menuId]: raw }));
      setCostStatus(null);
      return;
    }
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

  const handleCostBlur = async (menuId: string) => {
    if (workspaceMode !== "live" || !(menuId in costDrafts)) return;
    const raw = costDrafts[menuId];
    if (raw.trim() === "") {
      setCostDrafts((prev) => {
        const next = { ...prev };
        delete next[menuId];
        return next;
      });
      return;
    }
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < 0) {
      setCostStatus({
        tone: "err",
        text: "Biaya per satuan harus berupa angka nol atau lebih.",
      });
      return;
    }

    try {
      setCostStatus({ tone: "ok", text: "Menyimpan biaya menu..." });
      const response = await fetch(`/api/menus/${menuId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estimated_cost: value }),
      });
      const result = (await response.json()) as {
        menu?: Tables<"menus">;
        error?: string;
      };
      if (!response.ok || !result.menu) {
        throw new Error(result.error ?? "Biaya menu gagal disimpan.");
      }
      const savedMenu = result.menu;
      setServerMenus((current) =>
        current.map((menu) => (menu.id === savedMenu.id ? savedMenu : menu)),
      );
      setCostDrafts((prev) => {
        const next = { ...prev };
        delete next[menuId];
        return next;
      });
      setCostStatus({
        tone: "ok",
        text: `Biaya ${savedMenu.name} tersimpan di server.`,
      });
    } catch (error) {
      setCostStatus({
        tone: "err",
        text:
          error instanceof Error ? error.message : "Biaya menu gagal disimpan.",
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
    router.push(
      `/login?next=%2Fusaha&email=${encodeURIComponent(emailInput.trim())}`,
    );
  };

  const handleLogout = async () => {
    if (accountBusy) return;
    setAccountBusy(true);
    setAccountStatus(null);
    if (workspaceMode === "live") {
      try {
        const { error } = await createClient().auth.signOut();
        if (error) throw error;
      } catch (error) {
        setAccountStatus({
          tone: "err",
          text:
            error instanceof Error
              ? error.message
              : "Sesi gagal diakhiri. Coba lagi.",
        });
        setAccountBusy(false);
        return;
      }
    }
    router.push("/login");
    router.refresh();
    setAccountBusy(false);
  };

  const handleDeleteAccount = () => {
    if (workspaceMode !== "demo") {
      setAccountStatus({
        tone: "err",
        text: "Penghapusan akun server tidak tersedia dari halaman ini.",
      });
      return;
    }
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

  if (workspaceMode === "loading") {
    return (
      <div
        className="pas-skeleton-stack"
        aria-busy="true"
        aria-label="Memuat pengaturan usaha"
      >
        <div className="pas-skeleton-block" style={{ height: 52, maxWidth: 320 }} />
        <div className="pas-skeleton-grid">
          <div className="pas-skeleton-block" style={{ height: 340 }} />
          <div className="pas-skeleton-block" style={{ height: 340 }} />
        </div>
      </div>
    );
  }

  if (workspaceMode === "error") {
    return (
      <div className="pas-usaha-wrap" aria-live="polite">
        <p className="pas-feedback is-err" role="alert">
          {workspaceError ?? "Pengaturan usaha gagal dimuat."}
        </p>
        <button
          type="button"
          className="pas-btn pas-btn--primary"
          onClick={() => window.location.reload()}
        >
          Coba lagi
        </button>
      </div>
    );
  }

  return (
    <div className="pas-usaha-wrap">
      <header className="pas-usaha-head">
        <div>
          <div className="pas-usaha-title-row">
            <p className="pas-usaha-eyebrow">Usaha</p>
            <span className="pas-usaha-tag">
              {workspaceMode === "live"
                ? hasUnsavedProfile
                  ? "perubahan belum tersimpan"
                  : "tersambung ke server"
                : profile.location.isSample
                  ? "lokasi contoh"
                  : hasUnsavedProfile
                    ? "lokasi dipilih, belum tersimpan"
                    : "lokasi usaha tersimpan lokal"}
            </span>
          </div>
          <h1>Profil usaha, cuaca &amp; akun</h1>
          <p className="pas-usaha-sub">
            {workspaceMode === "live"
              ? "Atur nama panggilan, profil usaha, wilayah cuaca, dan biaya menu."
              : "Pengaturan demo disimpan lokal di browser ini, bukan di server."}
          </p>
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

          {workspaceMode === "live" ? (
            <label className="pas-field">
              <span>Nama panggilan / pemilik</span>
              <input
                type="text"
                value={ownerNameInput}
                onChange={(e) => {
                  setOwnerNameInput(e.target.value);
                  setProfileStatus(null);
                }}
                placeholder="Contoh: Fahmi, Reza, Bu Sari"
                maxLength={60}
              />
            </label>
          ) : null}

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

          <div className="pas-field">
            <span>Kategori usaha (bisa pilih lebih dari satu)</span>
            <div className="pas-combo" ref={categoryComboRef}>
              <button
                type="button"
                className="pas-combo-trigger"
                onClick={() => setCategoryDropdownOpen((open) => !open)}
                aria-haspopup="listbox"
                aria-expanded={categoryDropdownOpen}
              >
                <span className="truncate">
                  {profile.category || "Pilih kategori usaha"}
                </span>
                <Icon
                  name="chevron-right"
                  size={16}
                  className="pas-combo-caret"
                />
              </button>
              {categoryDropdownOpen ? (
                <div
                  className="pas-combo-menu"
                  role="listbox"
                  aria-multiselectable="true"
                >
                  <div className="pas-combo-head">
                    <span>Pilih kategori</span>
                    <button
                      type="button"
                      className="pas-combo-close"
                      onClick={() => setCategoryDropdownOpen(false)}
                    >
                      Selesai
                    </button>
                  </div>
                  {CATEGORIES.map((cat) => {
                    const selectedCategories = profile.category
                      ? profile.category
                          .split(",")
                          .map((c) => c.trim())
                          .filter(Boolean)
                      : [];
                    const selected = selectedCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          const next = selected
                            ? selectedCategories.filter((item) => item !== cat)
                            : [...selectedCategories, cat];
                          updateProfile((p) => ({
                            ...p,
                            category: formatCategories(next),
                          }));
                          setProfileStatus(null);
                        }}
                        className={`pas-combo-opt${selected ? " is-selected" : ""}`}
                      >
                        <span className="pas-combo-opt-left">
                          <span
                            className={`pas-combo-check${selected ? " is-checked" : ""}`}
                            aria-hidden="true"
                          >
                            {selected ? <Icon name="check" size={16} /> : null}
                          </span>
                          <span>{cat}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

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
                {workspaceMode === "live"
                  ? "Lokasi usaha tersimpan di server"
                  : "Lokasi usaha tersimpan lokal"}
              </span>
            )}
          </div>

          <div className="pas-field">
            <span>Wilayah usaha (cuaca real-time)</span>
            <div className="pas-combo" ref={cityComboRef}>
              <input
                type="search"
                value={cityDropdownOpen ? cityQuery : profile.location.label}
                onFocus={() => {
                  setCityQuery("");
                  setCityDropdownOpen(true);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setCityQuery(val);
                  if (val.trim().length < 2) {
                    setCityResults([]);
                  }
                  setCityDropdownOpen(true);
                }}
                placeholder="Ketik kecamatan/kota (mis. Pati, Malang, Sleman)..."
                role="combobox"
                aria-autocomplete="list"
                aria-controls="usaha-city-listbox"
                aria-label="Cari dan pilih wilayah usaha"
                aria-expanded={cityDropdownOpen}
              />
              {cityDropdownOpen ? (
                <div
                  id="usaha-city-listbox"
                  className="pas-combo-menu"
                  role="listbox"
                >
                  <div className="pas-combo-head">
                    <span>Wilayah Indonesia</span>
                    <button
                      type="button"
                      className="pas-combo-close"
                      onClick={() => setCityDropdownOpen(false)}
                    >
                      Tutup
                    </button>
                  </div>
                  {cityQuery.trim().length < 2 ? (
                    <p className="pas-combo-empty">
                      Ketik minimal 2 huruf nama kecamatan atau kota.
                    </p>
                  ) : null}
                  {searchingCity ? (
                    <p className="pas-combo-empty">Mencari wilayah...</p>
                  ) : null}
                  {cityResults.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      role="option"
                      aria-selected={profile.location.id === loc.id}
                      onClick={() => {
                        updateProfile((prev) => ({ ...prev, location: loc }));
                        setCityQuery(loc.label);
                        setCityDropdownOpen(false);
                      }}
                      className={`pas-combo-opt${profile.location.id === loc.id ? " is-selected" : ""}`}
                    >
                      <span>{loc.label}</span>
                      {profile.location.id === loc.id ? (
                        <Icon name="check" size={16} />
                      ) : null}
                    </button>
                  ))}
                  {!searchingCity &&
                  cityQuery.trim().length >= 2 &&
                  cityResults.length === 0 ? (
                    <p className="pas-combo-empty">
                      Lokasi tidak ditemukan. Coba kata kunci lain.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <p className="pas-coord-note">
            Koordinat pilihan:{" "}
            <strong>
              {profile.location.lat.toFixed(4)}, {profile.location.lon.toFixed(4)}
            </strong>{" "}
            {profile.location.adm4 ? (
              <>
                - Kode wilayah <strong>{profile.location.adm4}</strong>.
              </>
            ) : (
              " - Koordinat wilayah tersimpan untuk prakiraan cuaca Open-Meteo."
            )}
            {profile.location.isSample
              ? " Ini masih lokasi contoh, pilih lokasi usaha sebenarnya sebelum menyimpan."
              : hasUnsavedProfile
                ? " Koordinat baru berlaku setelah profil disimpan."
                : workspaceMode === "live"
                  ? " Koordinat ini tersimpan pada profil usaha server."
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

          <button
            type="submit"
            className="pas-btn pas-btn--primary"
            disabled={profileBusy}
          >
            {profileBusy ? "Menyimpan profil..." : "Simpan profil & lokasi"}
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
                  {workspaceMode === "live"
                    ? "Biaya per satuan menu"
                    : "Biaya menu contoh"}
                </h2>
                <p className="pas-usaha-desc">
                  Dipakai untuk menghitung estimasi biaya makanan terbuang.
                </p>
              </div>
              <Link href="/usaha/menu" className="pas-link-inline">
                Kelola menu
              </Link>
            </div>

            <div className="pas-usaha-costs">
              {menuCosts.length === 0 ? (
                <p className="pas-usaha-desc">
                  Belum ada menu usaha. Tambahkan menu untuk mengatur biayanya.
                </p>
              ) : null}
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
                    value={costDrafts[item.id] ?? item.unitCost}
                    onChange={(e) => handleCostChange(item.id, e.target.value)}
                    onBlur={() => void handleCostBlur(item.id)}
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
          </section>

          <section
            className="pas-usaha-card"
            aria-labelledby="usaha-account-title"
          >
            <div className="pas-usaha-card-head">
              <h2 id="usaha-account-title">Akun aktif</h2>
              <span className="pas-usaha-tag">
                {workspaceMode === "live"
                  ? "tersambung"
                  : profile.guestEmail
                    ? "lokal"
                    : "mode demo"}
              </span>
            </div>

            {workspaceMode === "live" ? (
              <div className="pas-account-info">
                <div className="pas-account-info-item">
                  <span>Nama pemilik</span>
                  <strong>{accountInfo.ownerName || "Pemilik Usaha"}</strong>
                </div>
                <div className="pas-account-info-item">
                  <span>Email terdaftar</span>
                  <strong>{accountInfo.email || "-"}</strong>
                </div>
                <div className="pas-account-info-item">
                  <span>Usaha aktif</span>
                  <strong>{profile.name || "Belum diisi"}</strong>
                </div>
                <div className="pas-account-info-item">
                  <span>Wilayah cuaca</span>
                  <strong>{profile.location.label || "Belum dipilih"}</strong>
                </div>
              </div>
            ) : (
              <p className="pas-usaha-desc" id="usaha-account-hint">
                Masuk dengan kode OTP email untuk menyinkronkan data ke server.
              </p>
            )}

            {workspaceMode === "demo" && profile.guestEmail ? (
              <p className="pas-coord-note">
                Email tersimpan lokal sebelumnya:{" "}
                <strong>{profile.guestEmail}</strong> (belum terverifikasi
                dan tidak tersinkron).
              </p>
            ) : null}

            {workspaceMode === "demo" ? (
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
                  aria-label="Email untuk masuk atau mendaftar"
                  aria-describedby="usaha-account-hint"
                />
                <button type="submit" className="pas-btn pas-btn--primary">
                  Lanjutkan dengan email
                </button>
              </form>
            ) : null}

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
              {workspaceMode === "demo" ? (
                <Link href="/login" className="pas-btn pas-btn--primary">
                  Masuk / daftar dengan email OTP
                </Link>
              ) : null}
              <button
                type="button"
                className="pas-btn pas-btn--ghost"
                onClick={() => void handleLogout()}
                disabled={accountBusy}
              >
                <Icon name="logout" size={16} />
                {accountBusy ? "Keluar..." : "Keluar"}
              </button>

              {workspaceMode === "demo" && !deleteConfirm ? (
                <button
                  type="button"
                  className="pas-btn-danger-outline"
                  onClick={() => setDeleteConfirm(true)}
                >
                  Hapus data demo
                </button>
              ) : workspaceMode === "demo" ? (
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
              ) : null}
            </div>
            <p className="pas-coord-note">
              {workspaceMode === "live"
                ? "Keluar mengakhiri sesi server. Data usaha di server tidak terhapus."
                : "Keluar membuka halaman masuk. Data demo di browser ini tidak terhapus."}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
