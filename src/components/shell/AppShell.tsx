"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/cn";
import DemoBanner from "./DemoBanner";

type NavTab = {
  href: string;
  label: string;
  icon: IconName;
  match?: string[];
};

const NAV_TABS: NavTab[] = [
  {
    href: "/beranda",
    label: "Beranda",
    icon: "home",
  },
  {
    href: "/catat",
    label: "Catat",
    icon: "edit",
    match: ["/catat"],
  },
  {
    href: "/hasil",
    label: "Hasil",
    icon: "chart",
    match: ["/hasil", "/laporan", "/prediksi", "/order"],
  },
  {
    href: "/usaha",
    label: "Usaha",
    icon: "store",
    match: ["/usaha", "/pengaturan", "/stok", "/nota"],
  },
];

const DEMO_BUSINESS = {
  id: "warung-bu-sari",
  name: "Warung Bu Sari",
  city: "Yogyakarta",
};

function isActiveTab(pathname: string, tab: NavTab) {
  const prefixes = tab.match ?? [tab.href];
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [notifPath, setNotifPath] = useState<string | null>(null);
  const [bizPath, setBizPath] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeBiz, setActiveBiz] = useState<{
    name: string;
    city: string;
    isDemo: boolean;
  }>({ ...DEMO_BUSINESS, isDemo: true });
  const [signingOut, setSigningOut] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [todayLabel, setTodayLabel] = useState("");

  useEffect(() => {
    setTodayLabel(
      new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(new Date()),
    );
  }, []);
  const notifOpen = notifPath === pathname;
  const bizOpen = bizPath === pathname;
  const notifRef = useRef<HTMLDivElement>(null);
  const notifBtnRef = useRef<HTMLButtonElement>(null);
  const notifPanelRef = useRef<HTMLDivElement>(null);
  const bizRef = useRef<HTMLDivElement>(null);
  const notifId = useId();
  const bizId = useId();

  useEffect(() => {
    let cancelled = false;
    fetch("/api/business", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (cancelled || !payload?.business?.name) return;
        setActiveBiz({
          name: payload.business.name,
          city: payload.business.location_label || "Indonesia",
          isDemo: false,
        });
      })
      .catch(() => {
        // Keep demo fallback when unauthenticated or offline.
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/auth/signout", { method: "POST" });
    } finally {
      setBizPath(null);
      router.push("/login");
      router.refresh();
    }
  };

  const bizInitials =
    activeBiz.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("") || "PS";

  useEffect(() => {
    if (!notifOpen && !bizOpen) return;

    if (notifOpen) {
      notifPanelRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();
    }

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (notifOpen && !notifRef.current?.contains(target)) {
        setNotifPath(null);
      }
      if (bizOpen && !bizRef.current?.contains(target)) {
        setBizPath(null);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (notifOpen) {
          setNotifPath(null);
          notifBtnRef.current?.focus();
        }
        if (bizOpen) {
          setBizPath(null);
        }
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [notifOpen, bizOpen]);

  const reload = () => {
    if (refreshing) return;
    setRefreshing(true);
    setNotifPath(null);
    setBizPath(null);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 900);
  };

  return (
    <div className="pas-app">
      <a className="pas-skip" href="#konten">
        Lewati ke konten
      </a>

      <header className="pas-topbar">
        <div className="pas-topbar-inner">
          <div className="pas-topbar-left">
            <Link
              href="/beranda"
              className="pas-brand"
              aria-label="PAS - Beranda"
            >
              <span className="pas-brand-mark" aria-hidden="true">
                <Image
                  src="/images/pas-logo.jpg"
                  alt=""
                  width={38}
                  height={38}
                  className="pas-brand-img"
                  priority
                />
              </span>
              <span className="pas-brand-name">PAS</span>
            </Link>

            <div className="pas-biz" ref={bizRef}>
              <button
                type="button"
                className="pas-biz-pill"
                aria-expanded={bizOpen}
                aria-controls={bizId}
                onClick={() =>
                  setBizPath((prev) => (prev === pathname ? null : pathname))
                }
              >
                <span className="pas-biz-dot" aria-hidden="true" />
                <span className="pas-biz-label">
                  {activeBiz.name} · {activeBiz.city}
                </span>
                <Icon
                  name="chevron-right"
                  size={16}
                  className="pas-biz-caret"
                />
              </button>

              {bizOpen ? (
                <div className="pas-biz-menu" id={bizId} role="menu">
                  <p className="pas-menu-label">
                    {activeBiz.isDemo ? "Usaha aktif (mode demo)" : "Usaha aktif"}
                  </p>
                  <div className="pas-biz-option is-selected">
                    <div>
                      <strong>{activeBiz.name}</strong>
                      <span>
                        {activeBiz.city}
                        {activeBiz.isDemo ? " · Akun demo" : ""}
                      </span>
                    </div>
                    <Icon name="check" size={16} />
                  </div>
                  <div className="pas-menu-divider" />
                  <Link
                    href="/usaha"
                    className="pas-menu-link"
                    role="menuitem"
                    onClick={() => setBizPath(null)}
                  >
                    <Icon name="settings" size={16} />
                    Kelola profil usaha
                  </Link>
                  <Link
                    href="/"
                    className="pas-menu-link"
                    role="menuitem"
                    onClick={() => setBizPath(null)}
                  >
                    <Icon name="arrow-up-right" size={16} />
                    Lihat landing page
                  </Link>
                  <button
                    type="button"
                    className="pas-menu-link w-full text-left"
                    role="menuitem"
                    disabled={signingOut}
                    onClick={handleSignOut}
                  >
                    <Icon name="close" size={16} />
                    {signingOut ? "Keluar…" : "Keluar"}
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <nav className="pas-nav-pills" aria-label="Navigasi utama">
            {NAV_TABS.map((tab) => {
              const active = isActiveTab(pathname, tab);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn("pas-pill-tab", active && "is-active")}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon name={tab.icon} size={16} />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="pas-topbar-right">
            <button
              type="button"
              className="pas-circle-btn"
              aria-label="Panduan singkat PAS"
              title="Panduan singkat"
              aria-expanded={guideOpen}
              onClick={() => setGuideOpen(true)}
            >
              <Icon name="info" size={20} />
            </button>

            <Link
              href="/pengaturan"
              className="pas-circle-btn pas-desktop-only"
              aria-label="Pengaturan"
              title="Pengaturan"
            >
              <Icon name="settings" size={20} />
            </Link>

            <button
              type="button"
              className="pas-reload"
              aria-label="Muat ulang data"
              title="Muat ulang data"
              onClick={reload}
              aria-live="polite"
            >
              <Icon
                name="refresh"
                size={16}
                className={cn(refreshing && "pas-spin")}
              />
              <span className="pas-reload-label">
                {refreshing ? "Memuat…" : "Muat ulang"}
              </span>
            </button>

            <div className="pas-notif pas-desktop-only" ref={notifRef}>
              <button
                ref={notifBtnRef}
                type="button"
                className="pas-circle-btn"
                aria-label="Notifikasi"
                aria-expanded={notifOpen}
                aria-controls={notifId}
                onClick={() =>
                  setNotifPath((prev) => (prev === pathname ? null : pathname))
                }
              >
                <Icon name="bell" size={20} />
                <span className="pas-notif-dot" aria-hidden="true" />
              </button>

              {notifOpen ? (
                <div
                  className="pas-notif-panel"
                  id={notifId}
                  ref={notifPanelRef}
                >
                  <p className="pas-menu-label">Notifikasi</p>
                  <Link
                    href="/stok"
                    className="pas-notif-item"
                    onClick={() => setNotifPath(null)}
                  >
                    <span className="pas-notif-icon is-warning">
                      <Icon name="alert" size={20} />
                    </span>
                    <span className="pas-notif-copy">
                      <strong>2 stok perlu diperiksa</strong>
                      <span>Ayam Geprek sisa 9 porsi · cek stok</span>
                    </span>
                  </Link>
                  <Link
                    href="/catat"
                    className="pas-notif-item"
                    onClick={() => setNotifPath(null)}
                  >
                    <span className="pas-notif-icon is-order">
                      <Icon name="bag" size={20} />
                    </span>
                    <span className="pas-notif-copy">
                      <strong>5 pre-order besok</strong>
                      <span>3 sudah DP · 2 menunggu</span>
                    </span>
                  </Link>
                </div>
              ) : null}
            </div>

            <Link
              href="/usaha"
              className="pas-avatar-link"
              aria-label={`Profil ${activeBiz.name}`}
              title={
                activeBiz.isDemo
                  ? `${activeBiz.name} · Akun demo`
                  : activeBiz.name
              }
            >
              <span className="pas-avatar" aria-hidden="true">
                {bizInitials}
              </span>
              <span className="pas-avatar-status" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {activeBiz.isDemo ? <DemoBanner /> : null}

      <div className="mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-2 px-6 pt-3 text-xs text-[#4a6655]">
        <span>
          Hari ini: <strong className="text-[#0c2918]">{todayLabel}</strong>
        </span>
        {pathname !== "/beranda" ? (
          <Link
            href="/beranda"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#cdebd9] bg-white px-3 py-1 font-bold text-[#0c6b39] hover:bg-[#e5f7ec]"
          >
            <Icon name="arrow-right" size={16} className="rotate-180" />
            Kembali ke Beranda
          </Link>
        ) : null}
      </div>

      <main className="pas-main" id="konten" tabIndex={-1}>
        {children}
      </main>

      {guideOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pas-guide-title"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-2xl border border-[#e0ede5] bg-white p-6 pb-8 text-[#0c2918] shadow-xl sm:rounded-2xl sm:pb-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0c6b39]">
                  Panduan Singkat
                </p>
                <h2
                  id="pas-guide-title"
                  className="mt-1 text-lg font-extrabold"
                >
                  3 Langkah Pakai PAS
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup panduan"
                onClick={() => setGuideOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full border border-[#e0ede5] text-[#4a6655] hover:bg-[#f5faf7]"
              >
                <Icon name="close" size={16} />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-sm">
              <li className="rounded-xl border border-[#e0ede5] bg-[#f5faf7] p-3">
                <Link
                  href="/usaha"
                  onClick={() => setGuideOpen(false)}
                  className="font-bold text-[#0c6b39] hover:underline"
                >
                  1. Atur Usaha &amp; Menu
                </Link>
                <p className="mt-0.5 text-xs text-[#4a6655]">
                  Isi profil usaha, lokasi cuaca, serta daftar menu dan biaya
                  per porsi di halaman Usaha.
                </p>
              </li>
              <li className="rounded-xl border border-[#e0ede5] bg-[#f5faf7] p-3">
                <Link
                  href="/beranda"
                  onClick={() => setGuideOpen(false)}
                  className="font-bold text-[#0c6b39] hover:underline"
                >
                  2. Cek Saran Produksi &amp; Cuaca
                </Link>
                <p className="mt-0.5 text-xs text-[#4a6655]">
                  Lihat saran jumlah porsi tambahan hari ini di Beranda atau
                  simulasi cuaca di halaman Prediksi.
                </p>
              </li>
              <li className="rounded-xl border border-[#e0ede5] bg-[#f5faf7] p-3">
                <Link
                  href="/catat"
                  onClick={() => setGuideOpen(false)}
                  className="font-bold text-[#0c6b39] hover:underline"
                >
                  3. Catat Harian &amp; Evaluasi Hasil
                </Link>
                <p className="mt-0.5 text-xs text-[#4a6655]">
                  Catat porsi dibuat, terjual, dan sisa di akhir hari agar
                  prediksi besok makin akurat.
                </p>
              </li>
            </ol>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-full bg-[#0c2918] px-5 py-2 text-xs font-bold text-white hover:opacity-90"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <nav className="pas-bottom-nav" aria-label="Navigasi bawah">
        {NAV_TABS.map((tab) => {
          const active = isActiveTab(pathname, tab);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn("pas-bottom-link", active && "is-active")}
              aria-current={active ? "page" : undefined}
            >
              <Icon name={tab.icon} size={20} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
