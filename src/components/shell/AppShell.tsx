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
    match: ["/catat", "/order", "/nota"],
  },
  {
    href: "/hasil",
    label: "Hasil",
    icon: "chart",
    match: ["/hasil", "/laporan", "/prediksi"],
  },
  {
    href: "/usaha",
    label: "Usaha",
    icon: "store",
    match: ["/usaha", "/pengaturan", "/stok"],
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
  const notifOpen = notifPath === pathname;
  const bizOpen = bizPath === pathname;
  const notifRef = useRef<HTMLDivElement>(null);
  const notifBtnRef = useRef<HTMLButtonElement>(null);
  const notifPanelRef = useRef<HTMLDivElement>(null);
  const bizRef = useRef<HTMLDivElement>(null);
  const notifId = useId();
  const bizId = useId();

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
                  {DEMO_BUSINESS.name} · {DEMO_BUSINESS.city}
                </span>
                <Icon
                  name="chevron-right"
                  size={16}
                  className="pas-biz-caret"
                />
              </button>

              {bizOpen ? (
                <div className="pas-biz-menu" id={bizId} role="menu">
                  <p className="pas-menu-label">Usaha aktif (mode demo)</p>
                  <div className="pas-biz-option is-selected">
                    <div>
                      <strong>{DEMO_BUSINESS.name}</strong>
                      <span>{DEMO_BUSINESS.city} · Akun demo</span>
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
              aria-label="Profil Bu Sari"
              title="Bu Sari · Akun demo"
            >
              <span className="pas-avatar" aria-hidden="true">
                BS
              </span>
              <span className="pas-avatar-status" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <DemoBanner />

      <main className="pas-main" id="konten" tabIndex={-1}>
        {children}
      </main>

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
