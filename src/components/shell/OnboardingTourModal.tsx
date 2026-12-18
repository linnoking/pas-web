"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "@/components/icons";

type TourStepDef = {
  id: string;
  target: string;
  optional?: boolean;
  label: string;
  title: string;
  desc: string;
  tip: string;
  icon: IconName;
  href?: string;
  hrefLabel?: string;
};

const ALL_TOUR_STEPS: TourStepDef[] = [
  {
    id: "biz-pill",
    target: "biz-pill",
    label: "Identitas & lokasi",
    title: "Usaha aktif & lokasi cuaca",
    desc: "Menampilkan nama usaha dan kecamatan/kota yang dipakai untuk prakiraan cuaca. Klik kapan saja jika ingin mengganti profil atau lokasi.",
    tip: "Lokasi ini langsung tersinkron dengan cuaca di Beranda dan simulasi Prediksi.",
    icon: "store",
  },
  {
    id: "beranda-hero",
    target: "beranda-hero",
    optional: true,
    label: "Saran utama",
    title: "Rekomendasi porsi hari ini",
    desc: "Bagian ini menunjukkan berapa porsi menu yang sebaiknya dimasak pagi ini berdasarkan pola penjualan, stok lama, dan cuaca.",
    tip: "Klik Lihat alasan untuk melihat rincian faktor cuaca, atau Catat hari ini untuk mulai mencatat.",
    icon: "bulb",
  },
  {
    id: "beranda-kpis",
    target: "beranda-kpis",
    optional: true,
    label: "Ringkasan metrik",
    title: "Pantau rencana, sisa & stok",
    desc: "Tiga kartu ini merangkum total rencana produksi hari ini, jumlah sisa 7 hari terakhir, dan berapa stok lama yang perlu dicek.",
    tip: "Klik Lihat di kartu Stok perlu diperiksa untuk langsung membuka daftar stok.",
    icon: "chart",
  },
  {
    id: "beranda-quick",
    target: "beranda-quick",
    optional: true,
    label: "Aksi cepat",
    title: "Jalan pintas operasional harian",
    desc: "Gunakan tombol ini untuk melompat cepat ke pencatatan penjualan, nota masuk, pesanan PO, atau laporan omzet.",
    tip: "Klik Lihat cara PAS menghitung saran di bawahnya jika ingin baca rumus ringkasnya.",
    icon: "edit",
  },
  {
    id: "nav-catat",
    target: "nav-catat",
    label: "Halaman Catat",
    title: "Catat pagi & malam, stok, PO, nota",
    desc: "Di halaman Catat, pencatatan dibagi dua tahap: Sebelum buka (isi porsi dibuat) dan Setelah tutup (isi terjual dan sisa). Sub-tab di atasnya juga memuat Stok, Pesanan & PO, dan Nota.",
    tip: "Isi tahap Sebelum buka pagi hari, lalu selesaikan tahap Setelah tutup saat warung tutup.",
    icon: "edit",
  },
  {
    id: "nav-hasil",
    target: "nav-hasil",
    label: "Halaman Hasil",
    title: "Ringkasan dampak, prediksi & omzet",
    desc: "Halaman Hasil memuat evaluasi pengurangan sisa makanan, simulasi skenario cuaca di Prediksi & Cuaca, serta Laporan Omzet per periode.",
    tip: "Uji skenario Cerah, Hujan ringan, atau Hujan deras di Prediksi sebelum mulai masak.",
    icon: "chart",
  },
  {
    id: "nav-usaha",
    target: "nav-usaha",
    label: "Halaman Usaha",
    title: "Atur profil, kategori & daftar menu",
    desc: "Kelola nama usaha, kategori (bisa pilih lebih dari satu), kecamatan untuk cuaca, jam operasional, serta tambah atau ubah menu di Kelola Menu.",
    tip: "Pastikan harga jual dan biaya per porsi diisi agar perhitungan omzet dan biaya sisa akurat.",
    icon: "settings",
  },
  {
    id: "account-avatar",
    target: "account-avatar",
    label: "Menu akun",
    title: "Info akun, muat ulang & keluar",
    desc: "Klik avatar di pojok kanan atas untuk melihat email akun, memuat ulang data server, atau keluar dari akun. Panduan ini juga bisa diputar ulang lewat ikon info di sebelahnya.",
    tip: "Langkah pertama terbaik: pastikan semua menu usahamu sudah tercatat di Kelola Menu.",
    icon: "check",
    href: "/usaha/menu",
    hrefLabel: "Kelola Menu Sekarang",
  },
];

type RectBox = {
  top: number;
  left: number;
  width: number;
  height: number;
};

type CardPos = {
  top: number;
  left: number;
  width: number;
  placement: "top" | "bottom" | "left" | "right" | "none";
  arrowPos: number;
};

function isElementVisible(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden") return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function findTargetElement(targetName: string): HTMLElement | null {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(
      `[data-tour="${targetName}"], [data-tour-mobile="${targetName}"]`,
    ),
  );
  return candidates.find(isElementVisible) ?? null;
}

function isFixedOrSticky(el: HTMLElement): boolean {
  let node: HTMLElement | null = el;
  while (node && node !== document.body) {
    const pos = window.getComputedStyle(node).position;
    if (pos === "fixed" || pos === "sticky") return true;
    node = node.parentElement;
  }
  return false;
}

export default function OnboardingTourModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [steps, setSteps] = useState<TourStepDef[]>(ALL_TOUR_STEPS);
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<RectBox | null>(null);
  const [cardPos, setCardPos] = useState<CardPos | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Build active steps list based on currently mounted anchors whenever tour opens.
  useEffect(() => {
    if (!open) return;
    const activeSteps = ALL_TOUR_STEPS.filter(
      (step) => !step.optional || findTargetElement(step.target) !== null,
    );
    const frame = window.requestAnimationFrame(() => {
      setSteps(activeSteps.length > 0 ? activeSteps : ALL_TOUR_STEPS);
      setStepIndex(0);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  const current = steps[stepIndex] ?? steps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  const handleClose = useCallback(() => {
    setStepIndex(0);
    setSpotlight(null);
    setCardPos(null);
    onClose();
  }, [onClose]);

  const measureAndPosition = useCallback(() => {
    if (!open || !current) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = Math.min(348, vw - 24);
    const cardH = cardRef.current?.offsetHeight ?? 250;
    const targetEl = findTargetElement(current.target);

    if (!targetEl) {
      setSpotlight(null);
      setCardPos({
        top: Math.max(16, (vh - cardH) / 2),
        left: Math.max(12, (vw - cardW) / 2),
        width: cardW,
        placement: "none",
        arrowPos: cardW / 2,
      });
      return;
    }

    const rect = targetEl.getBoundingClientRect();
    const pad = 6;
    const spotLeft = Math.max(4, rect.left - pad);
    const spotTop = Math.max(4, rect.top - pad);
    const spotRight = Math.min(vw - 4, rect.right + pad);
    const spotBottom = Math.min(vh - 4, rect.bottom + pad);
    const spotWidth = Math.max(24, spotRight - spotLeft);
    const spotHeight = Math.max(24, spotBottom - spotTop);

    setSpotlight({
      top: spotTop,
      left: spotLeft,
      width: spotWidth,
      height: spotHeight,
    });

    const gap = 14;
    const targetCenterX = spotLeft + spotWidth / 2;
    const targetCenterY = spotTop + spotHeight / 2;
    const clampedLeft = Math.max(
      12,
      Math.min(vw - cardW - 12, targetCenterX - cardW / 2),
    );
    const arrowX = Math.max(
      22,
      Math.min(cardW - 22, targetCenterX - clampedLeft),
    );

    const spaceBelow = vh - spotBottom - gap - 12;
    const spaceAbove = spotTop - gap - 12;
    const spaceRight = vw - spotRight - gap - 12;
    const spaceLeft = spotLeft - gap - 12;

    if (spaceBelow >= cardH) {
      setCardPos({
        top: spotBottom + gap,
        left: clampedLeft,
        width: cardW,
        placement: "bottom",
        arrowPos: arrowX,
      });
    } else if (spaceAbove >= cardH) {
      setCardPos({
        top: spotTop - gap - cardH,
        left: clampedLeft,
        width: cardW,
        placement: "top",
        arrowPos: arrowX,
      });
    } else if (spaceRight >= cardW) {
      const top = Math.max(
        12,
        Math.min(vh - cardH - 12, targetCenterY - cardH / 2),
      );
      const arrowY = Math.max(24, Math.min(cardH - 24, targetCenterY - top));
      setCardPos({
        top,
        left: spotRight + gap,
        width: cardW,
        placement: "right",
        arrowPos: arrowY,
      });
    } else if (spaceLeft >= cardW) {
      const top = Math.max(
        12,
        Math.min(vh - cardH - 12, targetCenterY - cardH / 2),
      );
      const arrowY = Math.max(24, Math.min(cardH - 24, targetCenterY - top));
      setCardPos({
        top,
        left: spotLeft - gap - cardW,
        width: cardW,
        placement: "left",
        arrowPos: arrowY,
      });
    } else {
      setCardPos({
        top: Math.max(12, vh - cardH - 16),
        left: clampedLeft,
        width: cardW,
        placement: "none",
        arrowPos: arrowX,
      });
    }
  }, [open, current]);

  // Scroll non-sticky targets into view cleanly when switching steps.
  useEffect(() => {
    if (!open || !current) return;
    const targetEl = findTargetElement(current.target);
    if (targetEl && !isFixedOrSticky(targetEl)) {
      targetEl.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center",
      });
    }

    const raf1 = window.requestAnimationFrame(measureAndPosition);
    const t1 = window.setTimeout(measureAndPosition, 120);
    const t2 = window.setTimeout(measureAndPosition, 340);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open, current, stepIndex, prefersReducedMotion, measureAndPosition]);

  // Keep spotlight locked to element during scroll or window resize.
  useLayoutEffect(() => {
    if (!open) return;
    const onUpdate = () => measureAndPosition();
    window.addEventListener("resize", onUpdate, { passive: true });
    window.addEventListener("scroll", onUpdate, { passive: true, capture: true });
    return () => {
      window.removeEventListener("resize", onUpdate);
      window.removeEventListener("scroll", onUpdate, true);
    };
  }, [open, measureAndPosition]);

  // Keyboard navigation (Escape, ArrowRight, ArrowLeft).
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
      } else if (event.key === "ArrowRight") {
        setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
      } else if (event.key === "ArrowLeft") {
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, steps.length, handleClose]);

  return (
    <AnimatePresence>
      {open && current ? (
        <div
          className="pas-tour-layer"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pas-tour-title"
        >
          <div
            className={`pas-tour-scrim${spotlight ? " has-spotlight" : ""}`}
            onClick={handleClose}
            aria-hidden="true"
          />

          {spotlight ? (
            <div
              className="pas-spotlight-ring"
              aria-hidden="true"
              style={{
                top: spotlight.top,
                left: spotlight.left,
                width: spotlight.width,
                height: spotlight.height,
              }}
            />
          ) : null}

          <motion.div
            ref={cardRef}
            key={current.id}
            className={`pas-tour-card${!spotlight ? " is-centered" : ""}`}
            style={
              cardPos
                ? {
                    top: cardPos.top,
                    left: cardPos.left,
                    width: cardPos.width,
                  }
                : undefined
            }
            initial={
              prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }
            }
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {cardPos && cardPos.placement !== "none" ? (
              <span
                className={`pas-tour-arrow is-${cardPos.placement}`}
                style={
                  cardPos.placement === "left" || cardPos.placement === "right"
                    ? { top: cardPos.arrowPos }
                    : { left: cardPos.arrowPos }
                }
                aria-hidden="true"
              />
            ) : null}

            <div className="pas-guide-head">
              <div className="pas-tour-head-left">
                <span className="pas-tour-badge">
                  <Icon name={current.icon} size={20} />
                </span>
                <p className="pas-guide-eyebrow">
                  {stepIndex + 1}/{steps.length} · {current.label}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup panduan"
                onClick={handleClose}
                className="pas-guide-close"
              >
                <Icon name="close" size={16} />
              </button>
            </div>

            <div className="pas-tour-body">
              <h2 id="pas-tour-title" className="pas-guide-title">
                {current.title}
              </h2>
              <p className="pas-tour-desc">{current.desc}</p>
              <div className="pas-tour-tip">
                <Icon name="bulb" size={16} />
                <span>{current.tip}</span>
              </div>
            </div>

            <div
              className="pas-tour-dots"
              role="tablist"
              aria-label="Langkah panduan"
            >
              {steps.map((step, idx) => (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === stepIndex}
                  aria-label={`Langkah ${idx + 1}: ${step.label}`}
                  className={`pas-tour-dot${idx === stepIndex ? " is-active" : ""}`}
                  onClick={() => setStepIndex(idx)}
                />
              ))}
            </div>

            <div className="pas-tour-foot">
              <button
                type="button"
                className="pas-tour-skip"
                onClick={handleClose}
              >
                Tutup
              </button>

              <div className="pas-tour-nav">
                {!isFirst ? (
                  <button
                    type="button"
                    className="pas-btn pas-btn--ghost pas-btn--small"
                    onClick={() =>
                      setStepIndex((prev) => Math.max(0, prev - 1))
                    }
                  >
                    Sebelumnya
                  </button>
                ) : null}

                {isLast && current.href ? (
                  <Link
                    href={current.href}
                    className="pas-btn pas-btn--primary pas-btn--small"
                    onClick={handleClose}
                  >
                    {current.hrefLabel ?? "Mulai"}
                  </Link>
                ) : isLast ? (
                  <button
                    type="button"
                    className="pas-btn pas-btn--primary pas-btn--small"
                    onClick={handleClose}
                  >
                    Selesai
                  </button>
                ) : (
                  <button
                    type="button"
                    className="pas-btn pas-btn--primary pas-btn--small"
                    onClick={() =>
                      setStepIndex((prev) =>
                        Math.min(steps.length - 1, prev + 1),
                      )
                    }
                  >
                    Lanjut
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
