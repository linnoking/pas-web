"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { buildBerandaData } from "@/components/beranda/beranda-data";
import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/cn";

type NavItem = {
  href: string;
  label: string;
  icon: IconName;
  badge?: string;
  badgeTone?: "default" | "ocr";
};

const MAIN_NAV: NavItem[] = [
  { href: "/beranda", label: "Beranda", icon: "home" },
  { href: "/order", label: "Order", icon: "bag", badge: "34" },
  {
    href: "/nota",
    label: "Upload nota",
    icon: "receipt",
    badge: "OCR",
    badgeTone: "ocr",
  },
  { href: "/stok", label: "Stok", icon: "store" },
  { href: "/laporan", label: "Laporan", icon: "chart" },
  { href: "/prediksi", label: "Prediksi", icon: "bulb" },
];

const SECONDARY_NAV: NavItem[] = [
  { href: "/pengaturan", label: "Pengaturan", icon: "settings" },
  { href: "/", label: "Lihat landing page", icon: "arrow-up-right" },
];

const DEMO = buildBerandaData();

function isActivePath(pathname: string, href: string) {
  return href !== "/" && (pathname === href || pathname.startsWith(`${href}/`));
}

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link href="/beranda" className="pas-brand" onClick={onNavigate}>
      <span className="pas-brand-mark" aria-hidden="true">
        <Image
          src="/images/pas-logo.jpg"
          alt=""
          width={40}
          height={40}
          className="pas-brand-img"
        />
      </span>
      <span className="pas-brand-copy">
        <span className="pas-brand-name">PAS</span>
        <span className="pas-brand-sub">Warung Bu Sari · Panel produksi</span>
      </span>
    </Link>
  );
}

function NavList({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <ul className="pas-nav-list">
      {items.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              className={cn("pas-nav-link", active && "is-active")}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
            >
              <span className="pas-nav-icon">
                <Icon name={item.icon} size={20} />
              </span>
              <span className="pas-nav-text">{item.label}</span>
              {item.badge ? (
                <span
                  className={cn(
                    "pas-nav-badge",
                    item.badgeTone === "ocr" && "is-ocr",
                  )}
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function NavSections({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="pas-nav" aria-label="Navigasi utama">
      <section className="pas-nav-section">
        <p className="pas-nav-label">Menu</p>
        <NavList items={MAIN_NAV} pathname={pathname} onNavigate={onNavigate} />
      </section>
      <section className="pas-nav-section">
        <p className="pas-nav-label">Lainnya</p>
        <NavList
          items={SECONDARY_NAV}
          pathname={pathname}
          onNavigate={onNavigate}
        />
      </section>
    </nav>
  );
}

function ServeCard({ onNavigate }: { onNavigate?: () => void }) {
  const { recommendation, weather } = DEMO;
  const tomorrow = weather.dayLabel.split(",")[0];

  return (
    <section className="pas-serve">
      <p className="pas-serve-eyebrow">
        <Icon name="clock" size={16} />
        Rencana besok
      </p>
      <h2 className="pas-serve-title">Siap produksi besok</h2>
      <p className="pas-serve-meta">
        Mode seimbang · {recommendation.qty} porsi
      </p>
      <p className="pas-serve-note">
        {tomorrow}, {weather.condition.toLowerCase()} ·{" "}
        {recommendation.preorderCount} pre-order
      </p>
      <Link href="/prediksi" className="pas-serve-btn" onClick={onNavigate}>
        Atur prediksi
        <Icon name="arrow-right" size={16} />
      </Link>
    </section>
  );
}

function SidebarFooter() {
  return (
    <p className="pas-sidebar-demo">
      <span aria-hidden="true" />
      Data demo · belum terhubung API
    </p>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const navRef = useRef<HTMLDialogElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const notifButtonRef = useRef<HTMLButtonElement>(null);
  const notifPanelRef = useRef<HTMLDivElement>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifId = useId();

  const closeNav = () => {
    if (navRef.current?.open) navRef.current.close();
  };

  useEffect(() => {
    if (navRef.current?.open) navRef.current.close();
  }, [pathname]);

  useEffect(() => {
    if (!notifOpen) return;

    notifPanelRef.current
      ?.querySelector<HTMLAnchorElement>("a")
      ?.focus();

    const onPointerDown = (event: PointerEvent) => {
      if (!notifRef.current?.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNotifOpen(false);
        notifButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [notifOpen]);

  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) closeNav();
  };

  return (
    <div className="pas-app">
      <a className="pas-skip" href="#konten">
        Lewati ke konten
      </a>

      <div className="pas-shell">
        <aside className="pas-sidebar">
          <Brand />
          <NavSections pathname={pathname} />
          <div className="pas-sidebar-bottom">
            <ServeCard />
            <SidebarFooter />
          </div>
        </aside>

        <div className="pas-pane">
          <header className="pas-topbar">
            <button
              type="button"
              className="pas-iconbtn pas-menu-btn"
              onClick={() => navRef.current?.showModal()}
              aria-label="Buka navigasi"
              title="Buka navigasi"
            >
              <Icon name="menu" />
            </button>

            <Link
              href="/beranda"
              className="pas-mobile-brand"
              aria-label="PAS beranda"
            >
              <Image
                src="/images/pas-logo.jpg"
                alt=""
                width={28}
                height={28}
                className="pas-mobile-logo"
              />
              <span>PAS</span>
            </Link>

            <form
              className="pas-search"
              role="search"
              action="/order"
              method="get"
            >
              <Icon name="search" size={20} className="pas-search-icon" />
              <label className="pas-visually-hidden" htmlFor="pas-search">
                Cari order, menu, atau pelanggan
              </label>
              <input
                id="pas-search"
                name="q"
                type="search"
                placeholder="Cari order, menu, pelanggan..."
                autoComplete="off"
              />
            </form>

            <div className="pas-topbar-actions">
              <Link
                href="/nota"
                className="pas-iconbtn"
                aria-label="Upload nota"
                title="Upload nota"
              >
                <Icon name="scan" />
              </Link>

              <div className="pas-notif" ref={notifRef}>
                <button
                  ref={notifButtonRef}
                  type="button"
                  className="pas-iconbtn pas-notif-btn"
                  aria-label="Notifikasi"
                  aria-expanded={notifOpen}
                  aria-controls={notifId}
                  onClick={() => setNotifOpen((open) => !open)}
                >
                  <Icon name="bell" />
                  <span className="pas-notif-count" aria-hidden="true">
                    2
                  </span>
                </button>

                {notifOpen ? (
                  <div
                    className="pas-notif-panel"
                    id={notifId}
                    ref={notifPanelRef}
                  >
                    <p className="pas-notif-title">Notifikasi</p>
                    <Link
                      href="/stok"
                      className="pas-notif-item"
                      onClick={() => setNotifOpen(false)}
                    >
                      <span className="pas-notif-icon is-warning">
                        <Icon name="alert" size={20} />
                      </span>
                      <span className="pas-notif-copy">
                        <strong>Stok Ayam menipis</strong>
                        <span>Sisa 9 porsi (10%) · cek stok</span>
                      </span>
                    </Link>
                    <Link
                      href="/order"
                      className="pas-notif-item"
                      onClick={() => setNotifOpen(false)}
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
                href="/pengaturan"
                className="pas-profile"
                aria-label="Buka pengaturan profil Bu Sari"
              >
                <span className="pas-avatar" aria-hidden="true">
                  BS
                </span>
                <span className="pas-profile-copy">
                  <strong>Bu Sari</strong>
                  <span>Akun demo</span>
                </span>
              </Link>
            </div>
          </header>

          <main className="pas-main" id="konten" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>

      <dialog
        ref={navRef}
        className="pas-nav-dialog"
        aria-label="Navigasi utama"
        onClick={handleDialogClick}
      >
        <div className="pas-nav-dialog-top">
          <Brand onNavigate={closeNav} />
          <button
            type="button"
            className="pas-iconbtn"
            onClick={closeNav}
            aria-label="Tutup navigasi"
          >
            <Icon name="close" />
          </button>
        </div>
        <NavSections pathname={pathname} onNavigate={closeNav} />
        <div className="pas-sidebar-bottom">
          <ServeCard onNavigate={closeNav} />
          <SidebarFooter />
        </div>
      </dialog>
    </div>
  );
}
