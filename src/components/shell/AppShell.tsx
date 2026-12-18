"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "@/components/icons";
import SmoothScrollProvider from "@/components/motion/SmoothScrollProvider";
import { cn } from "@/lib/cn";
import { WEATHER_LOCATION_PRESETS } from "@/lib/usaha";
import DemoBanner from "./DemoBanner";
import OnboardingTourModal from "./OnboardingTourModal";

gsap.registerPlugin(ScrollTrigger);

const TOUR_STORAGE_KEY = "pas:onboarding-tour-seen:v1";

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
    match: ["/beranda"],
  },
  {
    href: "/catat",
    label: "Catat",
    icon: "edit",
    match: ["/catat", "/stok", "/order", "/nota"],
  },
  {
    href: "/hasil",
    label: "Hasil",
    icon: "chart",
    match: ["/hasil", "/prediksi", "/laporan"],
  },
  {
    href: "/usaha",
    label: "Usaha",
    icon: "store",
    match: ["/usaha", "/pengaturan"],
  },
];

type SubTabItem = {
  href: string;
  label: string;
  exact?: boolean;
};

const SUB_TAB_GROUPS: Array<{ prefixes: string[]; items: SubTabItem[] }> = [
  {
    prefixes: ["/catat", "/stok", "/order", "/nota"],
    items: [
      { href: "/catat", label: "Penjualan", exact: true },
      { href: "/stok", label: "Stok", exact: true },
      { href: "/order", label: "Pesanan & PO", exact: true },
      { href: "/nota", label: "Nota", exact: true },
    ],
  },
  {
    prefixes: ["/hasil", "/prediksi", "/laporan"],
    items: [
      { href: "/hasil", label: "Ringkasan", exact: true },
      { href: "/prediksi", label: "Prediksi & Cuaca", exact: true },
      { href: "/laporan", label: "Laporan Omzet", exact: true },
    ],
  },
  {
    prefixes: ["/usaha", "/pengaturan"],
    items: [
      { href: "/usaha", label: "Profil & Lokasi", exact: true },
      { href: "/usaha/menu", label: "Kelola Menu", exact: true },
    ],
  },
];

function getSubTabs(pathname: string): SubTabItem[] {
  const matched = SUB_TAB_GROUPS.find((group) =>
    group.prefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    ),
  );
  return matched ? matched.items : [];
}

const DEMO_BUSINESS = {
  name: "Warung Bu Sari",
  city: "Yogyakarta",
};

type BizStatus = "loading" | "live" | "demo";

type ActiveBusinessState = {
  status: BizStatus;
  id: string | null;
  name: string;
  city: string;
  ownerName: string | null;
  email: string | null;
  stockCheckCount: number;
};

function resolveCityLabel(business: {
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}): string {
  const cleaned = business.address?.replace(/\s*\(adm4:[^)]*\)/gi, "").trim();
  if (cleaned) return cleaned;
  if (
    typeof business.latitude === "number" &&
    typeof business.longitude === "number"
  ) {
    const preset = WEATHER_LOCATION_PRESETS.find(
      (item) =>
        Math.abs(item.lat - business.latitude!) < 0.01 &&
        Math.abs(item.lon - business.longitude!) < 0.01,
    );
    if (preset) return preset.label;
    return `${business.latitude.toFixed(2)}, ${business.longitude.toFixed(2)}`;
  }
  return "Lokasi belum diatur";
}

function isActiveTab(pathname: string, tab: NavTab) {
  const prefixes = tab.match ?? [tab.href];
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [notifPath, setNotifPath] = useState<string | null>(null);
  const [accountPath, setAccountPath] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [metaTick, setMetaTick] = useState(0);
  const mainRef = useRef<HTMLElement>(null);

  const todayLabel = useSyncExternalStore(
    () => () => {},
    () =>
      new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(new Date()),
    () => "",
  );

  const [activeBiz, setActiveBiz] = useState<ActiveBusinessState>({
    status: "loading",
    id: null,
    name: "Memuat usaha...",
    city: "",
    ownerName: null,
    email: null,
    stockCheckCount: 0,
  });

  const notifOpen = notifPath === pathname;
  const accountOpen = accountPath === pathname;

  const notifRef = useRef<HTMLDivElement>(null);
  const notifBtnRef = useRef<HTMLButtonElement>(null);
  const notifPanelRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const notifId = useId();
  const accountId = useId();

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/business", { cache: "no-store" });
        if (!active) return;
        if (res.status === 401) {
          setActiveBiz({
            status: "demo",
            id: null,
            name: DEMO_BUSINESS.name,
            city: DEMO_BUSINESS.city,
            ownerName: "Bu Sari",
            email: null,
            stockCheckCount: 0,
          });
          return;
        }
        if (!res.ok) return;
        const payload = (await res.json()) as {
          business?: {
            id?: string;
            name?: string;
            address?: string | null;
            latitude?: number | null;
            longitude?: number | null;
          } | null;
          account?: {
            email?: string | null;
            ownerName?: string | null;
          };
        };

        let stockCheckCount = 0;
        try {
          const dashRes = await fetch("/api/dashboard", { cache: "no-store" });
          if (dashRes.ok) {
            const dashPayload = (await dashRes.json()) as {
              beranda?: { metrics?: { stockCheck?: { value?: number } } };
            };
            stockCheckCount =
              dashPayload.beranda?.metrics?.stockCheck?.value ?? 0;
          }
        } catch {
          // Ignore optional dashboard count errors.
        }
        if (!active) return;

        if (payload.business?.name) {
          setActiveBiz({
            status: "live",
            id: payload.business.id ?? null,
            name: payload.business.name,
            city: resolveCityLabel(payload.business),
            ownerName: payload.account?.ownerName ?? null,
            email: payload.account?.email ?? null,
            stockCheckCount,
          });
        } else {
          setActiveBiz({
            status: "live",
            id: null,
            name: "Profil usaha baru",
            city: "Belum diatur",
            ownerName: payload.account?.ownerName ?? null,
            email: payload.account?.email ?? null,
            stockCheckCount: 0,
          });
        }
      } catch {
        // Keep previous state when offline.
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [metaTick]);

  // Auto-open step-by-step welcome tour once for newly created/first-time live accounts.
  useEffect(() => {
    if (activeBiz.status !== "live") return;
    try {
      const params = new URLSearchParams(window.location.search);
      const forcedWelcome = params.get("welcome") === "1";
      const key = activeBiz.id
        ? `${TOUR_STORAGE_KEY}:${activeBiz.id}`
        : TOUR_STORAGE_KEY;
      const seen = window.localStorage.getItem(key) === "1";
      if (forcedWelcome || !seen) {
        const timer = window.setTimeout(() => {
          setGuideOpen(true);
        }, 360);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore storage access issues.
    }
  }, [activeBiz.status, activeBiz.id]);

  // Consistent GSAP ScrollTrigger card reveal across every authenticated page.
  useEffect(() => {
    if (prefersReducedMotion || !mainRef.current) return;
    const scope = mainRef.current;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(
        ".flow-card, .pas-usaha-card, .catat-card, .catat-stock, .pas-hasil-card, .pas-hasil-empty, .menu-card",
      );
      if (cards.length === 0) return;
      cards.forEach((card, index) => {
        gsap.fromTo(
          card,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.36,
            delay: Math.min(index * 0.04, 0.16),
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: card,
              start: "top 95%",
              once: true,
            },
          },
        );
      });
    }, scope);

    return () => ctx.revert();
  }, [pathname, prefersReducedMotion]);

  useEffect(() => {
    const onUpdated = () => {
      setMetaTick((k) => k + 1);
    };
    window.addEventListener("pas:business-updated", onUpdated);
    return () => window.removeEventListener("pas:business-updated", onUpdated);
  }, []);

  const closeTour = () => {
    setGuideOpen(false);
    try {
      const key = activeBiz.id
        ? `${TOUR_STORAGE_KEY}:${activeBiz.id}`
        : TOUR_STORAGE_KEY;
      window.localStorage.setItem(key, "1");
      const url = new URL(window.location.href);
      if (url.searchParams.has("welcome")) {
        url.searchParams.delete("welcome");
        window.history.replaceState({}, "", url.pathname + url.search);
      }
    } catch {
      // Ignore storage errors.
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/auth/signout", { method: "POST" });
    } finally {
      setAccountPath(null);
      router.push("/login");
      router.refresh();
    }
  };

  useEffect(() => {
    if (!notifOpen && !accountOpen) return;

    if (notifOpen) {
      notifPanelRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    }

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (notifOpen && !notifRef.current?.contains(target)) {
        setNotifPath(null);
      }
      if (accountOpen && !accountRef.current?.contains(target)) {
        setAccountPath(null);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (notifOpen) {
          setNotifPath(null);
          notifBtnRef.current?.focus();
        }
        if (accountOpen) setAccountPath(null);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [notifOpen, accountOpen]);

  const reload = () => {
    if (refreshing) return;
    setRefreshing(true);
    setMetaTick((k) => k + 1);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 600);
  };

  const bizInitials =
    activeBiz.status === "loading"
      ? ".."
      : activeBiz.name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((word) => word[0]?.toUpperCase() ?? "")
          .join("") || "PS";

  const pillLabel =
    activeBiz.status === "loading"
      ? "Memuat usaha..."
      : activeBiz.city
        ? `${activeBiz.name} · ${activeBiz.city}`
        : activeBiz.name;

  const subTabs = getSubTabs(pathname);

  return (
    <SmoothScrollProvider>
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
                    width={36}
                    height={36}
                    className="pas-brand-img"
                    priority
                  />
                </span>
                <span className="pas-brand-name">PAS</span>
              </Link>

              <Link
                href="/usaha"
                className="pas-biz-pill"
                data-tour="biz-pill"
                title="Buka pengaturan usaha & lokasi"
              >
                <span className="pas-biz-dot" aria-hidden="true" />
                <span className="pas-biz-label">{pillLabel}</span>
              </Link>
            </div>

            <nav className="pas-nav-pills" aria-label="Navigasi utama">
              {NAV_TABS.map((tab) => {
                const active = isActiveTab(pathname, tab);
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    data-tour={`nav-${tab.href.slice(1)}`}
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
                data-tour="tour-trigger"
                aria-label="Panduan penggunaan PAS"
                title="Panduan penggunaan PAS"
                aria-expanded={guideOpen}
                onClick={() => setGuideOpen(true)}
              >
                <Icon name="info" size={20} />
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
                    setNotifPath((prev) =>
                      prev === pathname ? null : pathname,
                    )
                  }
                >
                  <Icon name="bell" size={20} />
                  {activeBiz.stockCheckCount > 0 ? (
                    <span className="pas-notif-dot" aria-hidden="true" />
                  ) : null}
                </button>

                {notifOpen ? (
                  <div
                    className="pas-notif-panel"
                    id={notifId}
                    ref={notifPanelRef}
                  >
                    <p className="pas-menu-label">Notifikasi</p>
                    {activeBiz.stockCheckCount > 0 ? (
                      <Link
                        href="/stok"
                        className="pas-notif-item"
                        onClick={() => setNotifPath(null)}
                      >
                        <span className="pas-notif-icon is-warning">
                          <Icon name="alert" size={20} />
                        </span>
                        <span className="pas-notif-copy">
                          <strong>
                            {activeBiz.stockCheckCount} stok perlu diperiksa
                          </strong>
                          <span>Buka halaman Stok harian untuk cek sisa</span>
                        </span>
                      </Link>
                    ) : (
                      <p className="pas-notif-empty">
                        Semua aman. Tidak ada peringatan hari ini.
                      </p>
                    )}
                  </div>
                ) : null}
              </div>

              <div className="pas-account-wrap" ref={accountRef}>
                <button
                  type="button"
                  className="pas-avatar-link pas-account-btn"
                  data-tour="account-avatar"
                  aria-label={`Menu akun ${activeBiz.name}`}
                  aria-expanded={accountOpen}
                  aria-controls={accountId}
                  onClick={() =>
                    setAccountPath((prev) =>
                      prev === pathname ? null : pathname,
                    )
                  }
                >
                  <span className="pas-avatar" aria-hidden="true">
                    {bizInitials}
                  </span>
                  <span className="pas-avatar-status" aria-hidden="true" />
                </button>

                {accountOpen ? (
                  <div className="pas-account-menu" id={accountId} role="menu">
                    <div className="pas-account-head">
                      <strong>{activeBiz.ownerName || activeBiz.name}</strong>
                      <span>
                        {activeBiz.email ||
                          (activeBiz.status === "demo"
                            ? "Mode demo (belum masuk)"
                            : activeBiz.name)}
                      </span>
                      <span className="pas-account-biz">
                        {activeBiz.name}
                        {activeBiz.city ? ` · ${activeBiz.city}` : ""}
                      </span>
                    </div>
                    <div className="pas-menu-divider" />
                    <Link
                      href="/usaha"
                      className="pas-menu-link"
                      role="menuitem"
                      onClick={() => setAccountPath(null)}
                    >
                      <Icon name="settings" size={16} />
                      Profil usaha &amp; lokasi
                    </Link>
                    <Link
                      href="/usaha/menu"
                      className="pas-menu-link"
                      role="menuitem"
                      onClick={() => setAccountPath(null)}
                    >
                      <Icon name="menu" size={16} />
                      Kelola menu
                    </Link>
                    <button
                      type="button"
                      className="pas-menu-link pas-menu-action"
                      role="menuitem"
                      onClick={() => {
                        setAccountPath(null);
                        setGuideOpen(true);
                      }}
                    >
                      <Icon name="info" size={16} />
                      Panduan penggunaan
                    </button>
                    <button
                      type="button"
                      className="pas-menu-link pas-menu-action"
                      role="menuitem"
                      onClick={() => {
                        reload();
                        setAccountPath(null);
                      }}
                    >
                      <Icon
                        name="refresh"
                        size={16}
                        className={cn(refreshing && "pas-spin")}
                      />
                      {refreshing ? "Memuat ulang..." : "Muat ulang data"}
                    </button>
                    <Link
                      href="/"
                      className="pas-menu-link"
                      role="menuitem"
                      onClick={() => setAccountPath(null)}
                    >
                      <Icon name="arrow-up-right" size={16} />
                      Halaman utama
                    </Link>
                    <div className="pas-menu-divider" />
                    {activeBiz.status === "live" ? (
                      <button
                        type="button"
                        className="pas-menu-link pas-menu-danger"
                        role="menuitem"
                        disabled={signingOut}
                        onClick={handleSignOut}
                      >
                        <Icon name="logout" size={16} />
                        {signingOut ? "Keluar..." : "Keluar dari akun"}
                      </button>
                    ) : (
                      <Link
                        href="/login"
                        className="pas-menu-link"
                        role="menuitem"
                        onClick={() => setAccountPath(null)}
                      >
                        <Icon name="arrow-right" size={16} />
                        Masuk dengan email OTP
                      </Link>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        {activeBiz.status === "demo" ? <DemoBanner /> : null}

        {pathname !== "/beranda" ? (
          <div className="pas-subbar-wrap">
            <div className="pas-subbar">
              <div className="pas-subbar-left">
                <Link href="/beranda" className="pas-subbar-back">
                  <Icon name="arrow-left" size={16} />
                  Beranda
                </Link>

                {subTabs.length > 0 ? (
                  <nav
                    className="pas-subtabs"
                    aria-label="Sub-halaman bagian ini"
                  >
                    {subTabs.map((item) => {
                      const active = item.exact
                        ? pathname === item.href
                        : pathname === item.href ||
                          pathname.startsWith(`${item.href}/`);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={cn("pas-subtab", active && "is-active")}
                          aria-current={active ? "page" : undefined}
                        >
                          {item.label}
                        </Link>
                      );
                    })}
                  </nav>
                ) : null}
              </div>

              {todayLabel ? (
                <span className="pas-subbar-date">{todayLabel}</span>
              ) : null}
            </div>
          </div>
        ) : null}

        <main className="pas-main" id="konten" tabIndex={-1} ref={mainRef}>
          <motion.div
            key={pathname}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>

        <OnboardingTourModal open={guideOpen} onClose={closeTour} />

        <nav className="pas-bottom-nav" aria-label="Navigasi bawah">
          {NAV_TABS.map((tab) => {
            const active = isActiveTab(pathname, tab);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                data-tour-mobile={`nav-${tab.href.slice(1)}`}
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
    </SmoothScrollProvider>
  );
}
