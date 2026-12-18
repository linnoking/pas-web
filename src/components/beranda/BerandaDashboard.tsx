"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import gsap from "gsap";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/cn";
import {
  applyForecastRecommendations,
  applyStoredRecommendation,
} from "@/lib/data/beranda-recommendations";
import { forecastResponseSchema } from "@/lib/ml/schemas";
import type {
  BerandaData,
  PlanStockRow,
  PlanStockStatus,
  PlanStockTab,
} from "./beranda-data";
import DotPortionChart from "./DotPortionChart";

type RecommendationStatus =
  | "idle"
  | "loading"
  | "ready"
  | "fallback"
  | "error"
  | "stored";

function useCountUp(target: number, duration = 650) {
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let frame = 0;
    const started = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

const BERANDA_STARTED_EVENT = "pas:beranda-started-changed";

function parseStartedMenus(raw: string | null): Record<string, boolean> {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, boolean] => typeof entry[1] === "boolean",
      ),
    );
  } catch {
    return {};
  }
}

function isHeroPlan(value: unknown): value is BerandaData["heroPlan"] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.menuName !== "string" ||
    typeof candidate.portions !== "number" ||
    !Number.isFinite(candidate.portions) ||
    candidate.portions <= 0 ||
    typeof candidate.unit !== "string" ||
    typeof candidate.context !== "string" ||
    !Array.isArray(candidate.otherMenus)
  ) {
    return false;
  }
  return candidate.otherMenus.every((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    const menu = item as Record<string, unknown>;
    return (
      typeof menu.id === "string" &&
      typeof menu.name === "string" &&
      typeof menu.portions === "number" &&
      Number.isFinite(menu.portions) &&
      typeof menu.unit === "string" &&
      typeof menu.note === "string"
    );
  });
}

function parseStoredPlan(raw: string | null): {
  savedAt: string;
  heroPlan: BerandaData["heroPlan"];
  totalRecommended?: number;
} | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const candidate = parsed as {
      savedAt?: unknown;
      heroPlan?: unknown;
      totalRecommended?: unknown;
    };
    if (
      typeof candidate.savedAt === "string" &&
      isHeroPlan(candidate.heroPlan) &&
      (candidate.totalRecommended === undefined ||
        (typeof candidate.totalRecommended === "number" &&
          Number.isFinite(candidate.totalRecommended) &&
          candidate.totalRecommended >= 0))
    ) {
      return {
        savedAt: candidate.savedAt,
        heroPlan: candidate.heroPlan,
        totalRecommended: candidate.totalRecommended,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function MoreDotsIcon() {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="12" cy="5" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="12" cy="19" r="1.75" />
    </svg>
  );
}

function ProgressRing({ percent }: { percent: number }) {
  const [shownPercent, setShownPercent] = useState(percent);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const id = requestAnimationFrame(() => setShownPercent(percent));
    return () => cancelAnimationFrame(id);
  }, [percent]);

  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - shownPercent / 100);

  return (
    <svg
      className="v2-ring"
      width="36"
      height="36"
      viewBox="0 0 36 36"
      aria-hidden="true"
    >
      <circle
        cx="18"
        cy="18"
        r={radius}
        fill="none"
        stroke="var(--line)"
        strokeWidth="3.5"
      />
      <circle
        cx="18"
        cy="18"
        r={radius}
        fill="none"
        stroke={shownPercent > 0 ? "var(--primary-strong)" : "var(--previous)"}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform="rotate(-90 18 18)"
        style={{ transition: "stroke-dashoffset 600ms ease" }}
      />
    </svg>
  );
}

function statusMeta(status: PlanStockStatus): {
  tone: string;
  icon: IconName;
} {
  switch (status) {
    case "Layak jual":
      return { tone: "is-ok", icon: "check" };
    case "Perlu diperiksa":
      return { tone: "is-check", icon: "alert" };
    case "Lewat batas":
      return { tone: "is-expired", icon: "close" };
    default:
      return { tone: "is-pending", icon: "clock" };
  }
}

export default function BerandaDashboard({ data }: { data: BerandaData }) {
  const [dashboardData, setDashboardData] = useState(data);
  const [recommendationStatus, setRecommendationStatus] =
    useState<RecommendationStatus>(
      data.isExampleData || !data.businessId ? "idle" : "loading",
    );
  const [recommendationError, setRecommendationError] = useState<string | null>(
    null,
  );
  const [recommendationRetry, setRecommendationRetry] = useState(0);
  const {
    metrics,
    chart,
    planStockTabs,
    planStockRows,
    tasks,
    heroPlan,
    weather,
    streakDays,
    recordedDaysCount,
    greeting,
    dateLabel,
    isExampleData = false,
    recommendationNotice = null,
  } = dashboardData;

  const planVal = useCountUp(metrics.planToday.value);
  const leftoverVal = useCountUp(metrics.leftover7d.value);
  const stockVal = useCountUp(metrics.stockCheck.value);

  const [activeTab, setActiveTab] = useState<PlanStockTab>("today");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<PlanStockRow[]>(planStockRows);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const isLearningMode = recordedDaysCount < 7;
  const startedKey = `pas:beranda-started:${dateLabel}`;
  const planStorageKey = data.businessId
    ? `pas:beranda-last-plan:${data.businessId}`
    : "pas:beranda-last-plan";
  const activeRecommendationStatus =
    data.isExampleData || !data.businessId || !data.targetDate
      ? "idle"
      : recommendationStatus;
  const subscribeStorage = useCallback((onStoreChange: () => void) => {
    const handler = () => onStoreChange();
    window.addEventListener("storage", handler);
    window.addEventListener(BERANDA_STARTED_EVENT, handler);
    return () => {
      window.removeEventListener("storage", handler);
      window.removeEventListener(BERANDA_STARTED_EVENT, handler);
    };
  }, []);
  const getStartedSnapshot = useCallback(() => {
    try {
      return window.localStorage.getItem(startedKey) ?? "";
    } catch {
      return "";
    }
  }, [startedKey]);
  const getStoredSnapshot = useCallback(() => {
    try {
      return window.localStorage.getItem(planStorageKey) ?? "";
    } catch {
      return "";
    }
  }, [planStorageKey]);
  const startedRaw = useSyncExternalStore(
    subscribeStorage,
    getStartedSnapshot,
    () => "",
  );
  const storedRaw = useSyncExternalStore(
    subscribeStorage,
    getStoredSnapshot,
    () => "",
  );
  const startedMenus = useMemo(
    () => parseStartedMenus(startedRaw || null),
    [startedRaw],
  );
  const storedPlan = useMemo(
    () => parseStoredPlan(storedRaw || null),
    [storedRaw],
  );

  useEffect(() => {
    if (data.isExampleData || !data.businessId || !data.targetDate) {
      return;
    }

    let active = true;
    const controller = new AbortController();
    const loadRecommendation = async () => {
      setRecommendationStatus("loading");
      setRecommendationError(null);
      try {
        let response: Response;
        try {
          response = await fetch("/api/forecast/recommend", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              businessId: data.businessId,
              targetDate: data.targetDate,
            }),
            signal: controller.signal,
          });
        } catch {
          throw new Error("Koneksi ke saran produksi terganggu. Coba lagi.");
        }
        let rawBody: unknown;
        try {
          rawBody = await response.json();
        } catch {
          throw new Error("Saran produksi belum bisa dibaca. Coba lagi.");
        }
        if (
          !rawBody ||
          typeof rawBody !== "object" ||
          Array.isArray(rawBody)
        ) {
          throw new Error("Saran produksi belum bisa dibaca. Coba lagi.");
        }
        const body = rawBody as Record<string, unknown>;
        if (!response.ok) {
          throw new Error(
            typeof body.error === "string"
              ? body.error
              : "Saran produksi gagal dimuat.",
          );
        }
        const forecast = forecastResponseSchema.safeParse(body.data);
        if (
          !forecast.success ||
          forecast.data.menu_recommendations.length === 0
        ) {
          throw new Error("Saran produksi belum tersedia untuk menu aktif.");
        }

        if (!active) return;
        const nextData = applyForecastRecommendations(data, forecast.data);
        if (body.isTemporaryFallback === true) {
          nextData.recommendationNotice =
            typeof body.fallbackNotice === "string"
              ? body.fallbackNotice
              : "Layanan prediksi belum tersedia. Ini perkiraan lokal sementara.";
          setRecommendationStatus("fallback");
        } else {
          setRecommendationStatus("ready");
        }
        setDashboardData(nextData);
        setRows(nextData.planStockRows);
        try {
          window.localStorage.setItem(
            planStorageKey,
            JSON.stringify({
              savedAt: data.dateLabel,
              heroPlan: nextData.heroPlan,
              totalRecommended: nextData.metrics.planToday.value,
            }),
          );
        } catch {
          setRecommendationError(
            "Saran dimuat, tetapi tidak dapat disimpan di perangkat ini.",
          );
        }
        window.dispatchEvent(new Event("storage"));
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        const message =
          error instanceof Error
            ? error.message
            : "Saran produksi gagal dimuat.";
        setRecommendationError(message);
        if (data.hasCurrentRecommendation) {
          try {
            window.localStorage.setItem(
              planStorageKey,
              JSON.stringify({
                savedAt: data.dateLabel,
                heroPlan: data.heroPlan,
                totalRecommended: data.metrics.planToday.value,
              }),
            );
          } catch {
            setRecommendationError(
              `${message} Rekomendasi tersedia, tetapi tidak dapat disimpan di perangkat ini.`,
            );
          }
          setRecommendationStatus("error");
          return;
        }
        try {
          const previous = parseStoredPlan(
            window.localStorage.getItem(planStorageKey),
          );
          if (previous && !data.hasCurrentRecommendation) {
            const storedData = applyStoredRecommendation(
              data,
              previous.heroPlan,
              previous.totalRecommended,
            );
            setDashboardData(storedData);
            setRows(storedData.planStockRows);
            setRecommendationStatus("stored");
            return;
          }
        } catch {
          setRecommendationError(
            `${message} Rekomendasi tersimpan tidak dapat dibaca.`,
          );
        }
        setRecommendationStatus("error");
      }
    };

    void loadRecommendation();
    return () => {
      active = false;
      controller.abort();
    };
  }, [data, planStorageKey, recommendationRetry]);

  const toggleStartCooking = (menuId: string) => {
    const next = {
      ...startedMenus,
      [menuId]: !startedMenus[menuId],
    };
    try {
      window.localStorage.setItem(startedKey, JSON.stringify(next));
    } catch {
      // Ignore storage errors when browser storage is unavailable.
    }
    window.dispatchEvent(new Event(BERANDA_STARTED_EVENT));
  };

  const prefersReducedMotion = useReducedMotion();
  const layoutRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion || !layoutRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".v2-card",
        { opacity: 0, y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.055,
          ease: "power2.out",
          clearProps: "transform",
        },
      );
    }, layoutRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!openMenuId) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!tableRef.current?.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenuId(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenuId]);

  const trimmedQuery = query.trim().toLowerCase();
  const filteredRows = rows
    .filter((row) => row.tabs.includes(activeTab))
    .filter((row) =>
      trimmedQuery ? row.menu.toLowerCase().includes(trimmedQuery) : true,
    );
  const visibleRows = trimmedQuery ? filteredRows : filteredRows.slice(0, 3);

  const handleRowAction = (row: PlanStockRow, action: "confirm" | "usage") => {
    if (action === "confirm") {
      setRows((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? {
                ...item,
                madeQty: item.planQty,
                status: "Layak jual",
              }
            : item,
        ),
      );
      setActionFeedback(
        `${row.menu} dikonfirmasi ${row.planQty} porsi. Catat hasil akhirnya di menu Catat.`,
      );
    } else {
      setActionFeedback(
        `Catatan penggunaan ${row.menu} siap diisi di halaman Catat.`,
      );
    }
    setOpenMenuId(null);
  };

  const quickActions: {
    label: string;
    icon: IconName;
    href: string;
    tone: string;
  }[] = [
    { label: "Catat penjualan", icon: "edit", href: "/catat", tone: "is-green" },
    { label: "Catat nota", icon: "receipt", href: "/nota", tone: "is-blue" },
    { label: "Pesanan & PO", icon: "bag", href: "/order", tone: "is-mint" },
    {
      label: "Laporan omzet",
      icon: "chart",
      href: "/laporan",
      tone: "is-amber",
    },
  ];

  return (
    <div className="v2-layout" ref={layoutRef}>
        <div className="v2-left">
          <header className="v2-top-strip" aria-label="Sapaan dan cuaca hari ini">
            <div className="v2-top-greet">
              <h1>{greeting}</h1>
              <p>{dateLabel}</p>
            </div>
            <div className="v2-top-chips">
              <span className="v2-weather-chip">
                <Icon name="cloud-rain" size={16} />
                <span>
                  {[weather.summary, weather.tempLabel, weather.note]
                    .filter(Boolean)
                    .join(" - ")}
                </span>
              </span>
              <span className="v2-streak-chip">
                <Icon name="streak" size={16} />
                <span>{streakDays} hari konsisten</span>
              </span>
            </div>
          </header>

          <section
            className="v2-card v2-hero-card"
            data-tour="beranda-hero"
            aria-labelledby="v2-hero-title"
          >
            <div className="v2-hero-head">
              <div>
                <p id="v2-hero-title" className="v2-hero-eyebrow">
                  {heroPlan.portions === 0 && planStockRows.length > 0
                    ? "Saran produksi hari ini"
                    : "Hari ini sebaiknya bikin"}
                </p>
                <div className="v2-hero-main">
                  {heroPlan.portions === 0 && planStockRows.length > 0 ? (
                    <div className="v2-hero-unit-wrap">
                      <strong className="v2-hero-status-title">
                        Stok {heroPlan.menuName} masih cukup
                      </strong>
                      <span className="v2-hero-context">
                        {heroPlan.context}
                      </span>
                    </div>
                  ) : (
                    <>
                      <strong className="v2-hero-qty">
                        {heroPlan.portions}
                      </strong>
                      <div className="v2-hero-unit-wrap">
                        <span className="v2-hero-unit">
                          {heroPlan.unit} {heroPlan.menuName}
                        </span>
                        <span className="v2-hero-context">
                          {heroPlan.context}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="v2-hero-actions">
                <Link href="/prediksi" className="pas-btn pas-btn--primary">
                  Lihat alasan
                </Link>
                <Link href="/catat" className="pas-btn pas-btn--ghost">
                  Catat hari ini
                </Link>
              </div>
            </div>

            {activeRecommendationStatus === "loading" &&
            !dashboardData.hasCurrentRecommendation ? (
              <div className="v2-data-notice" role="status">
                <Icon name="clock" size={16} />
                <p>Memuat saran produksi hari ini.</p>
              </div>
            ) : null}

            {activeRecommendationStatus === "fallback" ? (
              <div className="v2-data-notice" role="status">
                <Icon name="alert" size={16} />
                <p>{recommendationNotice}</p>
              </div>
            ) : null}

            {activeRecommendationStatus === "error" ||
            activeRecommendationStatus === "stored" ||
            recommendationError ? (
              <div
                className="v2-data-notice"
                role={activeRecommendationStatus === "error" ? "alert" : "status"}
              >
                <Icon name="alert" size={16} />
                <p>
                  {activeRecommendationStatus === "stored"
                    ? `${recommendationError ?? "Saran terbaru gagal dimuat."} ${recommendationNotice ?? ""}`
                    : recommendationError ??
                      recommendationNotice ??
                      "Saran terbaru belum dapat dimuat."}
                </p>
                <button
                  type="button"
                  className="pas-btn pas-btn--ghost"
                  onClick={() =>
                    setRecommendationRetry((attempt) => attempt + 1)
                  }
                >
                  Coba lagi
                </button>
              </div>
            ) : null}

            {isExampleData ||
            (recommendationNotice &&
              recommendationStatus !== "fallback" &&
              recommendationStatus !== "stored") ? (
              <div className="v2-data-notice" role="status">
                <Icon name="bulb" size={16} />
                <p>
                  {isExampleData ? (
                    <>
                      <strong>Data contoh.</strong>{" "}
                      {recommendationNotice ?? "Tampilan ini memakai data contoh."}
                    </>
                  ) : (
                    recommendationNotice
                  )}
                </p>
              </div>
            ) : null}

            {storedPlan && heroPlan.portions <= 0 ? (
              <div className="v2-data-notice" role="status">
                <Icon name="clock" size={16} />
                <p>
                  <strong>Rekomendasi tersimpan terakhir di perangkat ini.</strong>{" "}
                  {storedPlan.heroPlan.portions} {storedPlan.heroPlan.unit}{" "}
                  {storedPlan.heroPlan.menuName} ({storedPlan.savedAt}).
                </p>
              </div>
            ) : null}

            {isLearningMode && !recommendationNotice ? (
              <div className="v2-learning-banner" role="status">
                <Icon name="bulb" size={16} />
                <p>
                  <strong>PAS masih belajar pola usahamu.</strong> Catatan masih
                  di bawah 7 hari, jadi saran disusun dari estimasi awal.
                </p>
              </div>
            ) : null}

            {planStockRows.length === 0 ? (
              <div className="v2-hero-checklist" aria-label="Daftar menu">
                <div className="v2-data-notice" role="status">
                  <Icon name="bulb" size={16} />
                  <p>
                    Belum ada menu aktif. Tambahkan menu pertamamu di halaman{" "}
                    <Link href="/usaha/menu" className="font-bold underline">
                      Kelola menu
                    </Link>{" "}
                    agar PAS bisa menghitung rencana produksi harian.
                  </p>
                </div>
              </div>
            ) : planStockRows.length > 1 &&
              (heroPlan.portions > 0 ||
                heroPlan.otherMenus.some((item) => item.portions > 0)) ? (
              <div
                className="v2-hero-checklist"
                aria-label="Daftar menu rekomendasi hari ini"
              >
                <div className="v2-hero-checklist-head">
                  <span>Checklist produksi hari ini</span>
                </div>
                <div className="v2-hero-menu-grid">
                  {[
                    {
                      id: "primary-hero",
                      name: heroPlan.menuName,
                      portions: heroPlan.portions,
                      unit: heroPlan.unit,
                      note: heroPlan.context,
                    },
                    ...heroPlan.otherMenus,
                  ]
                    .filter((item) => item.portions > 0)
                    .map((item, index) => {
                      const started = Boolean(startedMenus[item.id]);
                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "v2-hero-menu-item",
                            started && "is-started",
                          )}
                        >
                          <div className="v2-hero-menu-info">
                            <strong>{item.name}</strong>
                            <span>
                              {item.portions} {item.unit}
                            </span>
                            {index > 0 && item.note ? (
                              <span className="v2-hero-menu-note">
                                {item.note}
                              </span>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            className={cn(
                              "v2-cook-btn",
                              started && "is-started",
                            )}
                            aria-pressed={started}
                            onClick={() => toggleStartCooking(item.id)}
                          >
                            <Icon
                              name={started ? "check" : "plus"}
                              size={16}
                            />
                            <span>
                              {started ? "Sedang dimasak" : "Mulai masak"}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            ) : null}
          </section>

          <section
            className="v2-metrics"
            data-tour="beranda-kpis"
            aria-label="Ringkasan metrik utama"
          >
            <article className="v2-card v2-metric" data-plot="Rencana hari ini">
              <div className="v2-metric-top">
                <h2>Rencana hari ini</h2>
                <span className="v2-chip is-positive">
                  <Icon name="arrow-up-right" size={16} />
                  {metrics.planToday.chip}
                </span>
              </div>
              <div className="v2-metric-bottom">
                <p className="v2-metric-num">
                  <strong>{planVal}</strong>
                  <span>porsi</span>
                </p>
                <div className="v2-metric-compare">
                  <span>{metrics.planToday.compare}</span>
                </div>
              </div>
            </article>

            <article className="v2-card v2-metric" data-plot="Sisa 7 hari">
              <div className="v2-metric-top">
                <h2>Sisa 7 hari</h2>
                <span className="v2-chip is-positive">
                  <Icon name="arrow-down-right" size={16} />
                  {metrics.leftover7d.chip}
                </span>
              </div>
              <div className="v2-metric-bottom">
                <p className="v2-metric-num">
                  <strong>{leftoverVal}</strong>
                  <span>porsi</span>
                </p>
                <div className="v2-metric-compare">
                  <span>{metrics.leftover7d.compare}</span>
                </div>
              </div>
            </article>

            <article className="v2-card v2-metric" data-plot="Stok perlu diperiksa">
              <div className="v2-metric-top">
                <h2>Stok perlu diperiksa</h2>
                <Link href="/stok" className="v2-chip-link">
                  Lihat
                </Link>
              </div>
              <div className="v2-metric-bottom">
                <p className="v2-metric-num">
                  <strong>{stockVal}</strong>
                  <span>stok</span>
                </p>
                <div className="v2-metric-compare">
                  <span>{metrics.stockCheck.compare}</span>
                </div>
              </div>
            </article>
          </section>

          <DotPortionChart
            menuOptions={chart.menuOptions}
            whyPortions={heroPlan.portions}
            insights={chart.insights}
            series7d={chart.series7d}
            series14d={chart.series14d}
            series30d={chart.series30d}
          />

          <section
            className="v2-card v2-table-card"
            aria-labelledby="v2-table-title"
            ref={tableRef}
          >
            <div className="v2-card-head">
              <div className="v2-card-head-title">
                <h2
                  id="v2-table-title"
                  className="v2-card-title"
                  data-plot="Rencana dan Stok"
                >
                  Rencana &amp; Stok
                </h2>
              </div>

              <div className="v2-table-tools">
                {searchOpen ? (
                  <div className="v2-inline-search">
                    <Icon name="search" size={16} />
                    <label
                      className="pas-visually-hidden"
                      htmlFor="v2-table-search"
                    >
                      Cari menu di rencana dan stok
                    </label>
                    <input
                      id="v2-table-search"
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Cari menu..."
                      autoFocus
                    />
                  </div>
                ) : null}
                <button
                  type="button"
                  className="v2-icon-square"
                  onClick={() => {
                    setSearchOpen((prev) => !prev);
                    if (searchOpen) setQuery("");
                  }}
                  aria-label={searchOpen ? "Tutup pencarian" : "Cari menu"}
                  aria-expanded={searchOpen}
                >
                  <Icon name={searchOpen ? "close" : "search"} size={16} />
                </button>
              </div>
            </div>

            <div className="v2-tabs" role="tablist" aria-label="Filter rencana dan stok">
              {planStockTabs.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={cn("v2-tab-pill", active && "is-active")}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    <span>{tab.label}</span>
                    <span className="v2-tab-count">{tab.count}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence>
              {actionFeedback ? (
                <motion.p
                  key={actionFeedback}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="v2-action-toast"
                  role="status"
                  aria-live="polite"
                >
                  {actionFeedback}
                </motion.p>
              ) : null}
            </AnimatePresence>

            {/* Desktop & tablet table */}
            <div className="v2-table-wrap">
              <table className="v2-table">
                <thead>
                  <tr>
                    <th scope="col">Menu</th>
                    <th scope="col">Rencana</th>
                    <th scope="col">Dibuat</th>
                    <th scope="col">Batas jual</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="is-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="v2-empty-cell">
                        Tidak ada menu yang cocok dengan pencarian.
                      </td>
                    </tr>
                  ) : (
                    visibleRows.map((row) => {
                      const meta = statusMeta(row.status);
                      const menuOpen = openMenuId === row.id;

                      return (
                        <tr key={row.id}>
                          <td>
                            <div className="v2-menu-cell">
                              <span className="v2-menu-avatar" aria-hidden="true">
                                {row.initials}
                                <i className={cn("v2-avatar-dot", meta.tone)} />
                              </span>
                              <span className="v2-menu-name">{row.menu}</span>
                            </div>
                          </td>
                          <td>
                            <strong className="v2-plan-qty">
                              {row.planQty} porsi
                            </strong>
                            <span className="v2-plan-sub">dari saran PAS</span>
                          </td>
                          <td>
                            {row.madeQty === null ? (
                              <span className="v2-unrecorded-text">
                                belum dicatat
                              </span>
                            ) : (
                              <span className="v2-made-qty">
                                {row.madeQty} porsi
                              </span>
                            )}
                          </td>
                          <td>
                            <span className="v2-sellby">
                              <Icon name="calendar" size={16} />
                              {row.sellBy}
                            </span>
                          </td>
                          <td>
                            <span className={cn("v2-status-chip", meta.tone)}>
                              <Icon name={meta.icon} size={16} />
                              {row.status}
                            </span>
                          </td>
                          <td className="is-right">
                            <div className="v2-row-actions">
                              <button
                                type="button"
                                className="v2-dots-btn"
                                aria-label={`Aksi untuk ${row.menu}`}
                                aria-expanded={menuOpen}
                                onClick={() =>
                                  setOpenMenuId(menuOpen ? null : row.id)
                                }
                              >
                                <MoreDotsIcon />
                              </button>

                              {menuOpen ? (
                                <div className="v2-row-menu" role="menu">
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() =>
                                      handleRowAction(row, "confirm")
                                    }
                                  >
                                    Konfirmasi jumlah
                                  </button>
                                  <Link
                                    href="/prediksi"
                                    role="menuitem"
                                    onClick={() => setOpenMenuId(null)}
                                  >
                                    Ubah rencana
                                  </Link>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => handleRowAction(row, "usage")}
                                  >
                                    Catat penggunaan
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards (< 700px) */}
            <div className="v2-mobile-rows">
              {visibleRows.map((row) => {
                const meta = statusMeta(row.status);
                const menuOpen = openMenuId === row.id;
                return (
                  <article key={row.id} className="v2-mobile-row">
                    <div className="v2-mobile-row-top">
                      <div className="v2-menu-cell">
                        <span className="v2-menu-avatar" aria-hidden="true">
                          {row.initials}
                          <i className={cn("v2-avatar-dot", meta.tone)} />
                        </span>
                        <div>
                          <span className="v2-menu-name">{row.menu}</span>
                          <span className="v2-plan-sub">
                            Rencana {row.planQty} porsi ·{" "}
                            {row.madeQty === null
                              ? "belum dicatat"
                              : `dibuat ${row.madeQty}`}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="v2-dots-btn"
                        aria-label={`Aksi untuk ${row.menu}`}
                        aria-expanded={menuOpen}
                        onClick={() => setOpenMenuId(menuOpen ? null : row.id)}
                      >
                        <MoreDotsIcon />
                      </button>
                    </div>

                    <div className="v2-mobile-row-foot">
                      <span className="v2-sellby">
                        <Icon name="calendar" size={16} />
                        Batas {row.sellBy}
                      </span>
                      <span className={cn("v2-status-chip", meta.tone)}>
                        <Icon name={meta.icon} size={16} />
                        {row.status}
                      </span>
                    </div>

                    {menuOpen ? (
                      <div className="v2-mobile-actions" role="menu">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleRowAction(row, "confirm")}
                        >
                          Konfirmasi jumlah
                        </button>
                        <Link
                          href="/prediksi"
                          role="menuitem"
                          onClick={() => setOpenMenuId(null)}
                        >
                          Ubah rencana
                        </Link>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleRowAction(row, "usage")}
                        >
                          Catat penggunaan
                        </button>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>

            <div className="v2-table-foot">
              <Link href="/stok" className="v2-text-link">
                Lihat semua stok
                <Icon name="arrow-right" size={16} />
              </Link>
            </div>
          </section>
        </div>

        <aside className="v2-right" aria-label="Tugas dan aksi cepat">
          <section
            className="v2-card v2-tasks-card"
            aria-labelledby="v2-tasks-title"
          >
            <div className="v2-card-head">
              <h2
                id="v2-tasks-title"
                className="v2-card-title"
                data-plot="Tugas hari ini"
              >
                Tugas hari ini
              </h2>
            </div>

            <ul className="v2-task-list">
              {tasks.map((task) => (
                <li key={task.id}>
                  <Link
                    href={task.href}
                    className={cn(
                      "v2-task-row",
                      task.highlight && "is-highlight",
                    )}
                  >
                    <ProgressRing percent={task.percent} />
                    <span className="v2-task-copy">
                      <span className="v2-task-top">
                        <strong>{task.title}</strong>
                        <span className="v2-task-meta">
                          <Icon name="calendar" size={16} />
                          {task.meta}
                        </span>
                      </span>
                      <span className="v2-task-desc">{task.desc}</span>
                    </span>
                    <Icon
                      name="chevron-right"
                      size={16}
                      className="v2-task-chevron"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section
            className="v2-card v2-quick-card"
            data-tour="beranda-quick"
            aria-labelledby="v2-quick-title"
          >
            <div className="v2-card-head">
              <h2
                id="v2-quick-title"
                className="v2-card-title"
                data-plot="Aksi cepat"
              >
                Aksi cepat
              </h2>
            </div>

            <div className="v2-quick-grid">
              {quickActions.map((action) => (
                <Link
                  key={action.label}
                  href={action.href}
                  className="v2-quick-tile"
                >
                  <span
                    className={cn("v2-quick-tile-icon", action.tone)}
                    aria-hidden="true"
                  >
                    <Icon name={action.icon} size={20} />
                  </span>
                  <span>{action.label}</span>
                </Link>
              ))}
            </div>

            <div className="v2-quick-foot">
              <button
                type="button"
                className="v2-how-btn"
                aria-expanded={howItWorksOpen}
                onClick={() => setHowItWorksOpen((open) => !open)}
              >
                <span>Lihat cara PAS menghitung saran</span>
                <Icon name="chevron-right" size={16} />
              </button>

              {howItWorksOpen ? (
                <p className="v2-how-note">
                  PAS menggabungkan catatan penjualan 7 hari terakhir, sisa stok
                  kemarin, jumlah pre-order, dan prakiraan cuaca besok agar
                  porsi yang kamu buat tidak berlebihan.
                </p>
              ) : null}
            </div>
          </section>
        </aside>
      </div>
  );
}
