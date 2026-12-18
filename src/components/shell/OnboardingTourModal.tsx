"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "@/components/icons";

type TourStep = {
  eyebrow: string;
  title: string;
  desc: string;
  tip: string;
  icon: IconName;
  href?: string;
  hrefLabel?: string;
};

const TOUR_STEPS: TourStep[] = [
  {
    eyebrow: "Langkah 1 dari 5 · Beranda",
    title: "Cek saran porsi setiap pagi",
    desc: "Beranda menampilkan berapa porsi yang sebaiknya dimasak hari ini beserta grafik penjualan 7-30 hari dan daftar tugas harian.",
    tip: "Klik tombol Lihat alasan di kartu utama untuk melihat rincian faktor cuaca dan stok.",
    icon: "home",
    href: "/beranda",
    hrefLabel: "Buka Beranda",
  },
  {
    eyebrow: "Langkah 2 dari 5 · Catat",
    title: "Catat penjualan, stok, pesanan & nota",
    desc: "Di akhir hari, catat porsi dibuat dan terjual di menu Catat. Kamu juga bisa mengelola stok awal, pre-order, dan rekap nota masuk lewat sub-tab di atas.",
    tip: "Cukup kurang dari 1 menit per hari agar saran besok makin akurat.",
    icon: "edit",
    href: "/catat",
    hrefLabel: "Buka Catat",
  },
  {
    eyebrow: "Langkah 3 dari 5 · Hasil",
    title: "Pantau dampak, prediksi cuaca & omzet",
    desc: "Menu Hasil merangkum penghematan sisa makanan, simulasi dampak cuaca (cerah, hujan ringan, hujan deras), serta laporan omzet per periode.",
    tip: "Coba ubah skenario cuaca di Prediksi & Cuaca sebelum mulai produksi.",
    icon: "chart",
    href: "/prediksi",
    hrefLabel: "Buka Prediksi",
  },
  {
    eyebrow: "Langkah 4 dari 5 · Usaha",
    title: "Atur profil, lokasi cuaca & daftar menu",
    desc: "Pilih kecamatan atau kota usahamu di Indonesia agar prakiraan cuaca tepat sasaran, lalu tambahkan menu beserta harga jual dan biaya per porsi.",
    tip: "Kamu juga bisa mengubah nama panggilanmu agar sapaan di Beranda lebih akrab.",
    icon: "store",
    href: "/usaha",
    hrefLabel: "Buka Usaha",
  },
  {
    eyebrow: "Langkah 5 dari 5 · Siap mulai",
    title: "Langkah pertama yang disarankan",
    desc: "Pastikan menu usahamu sudah terdaftar di Kelola Menu, lalu lakukan pencatatan pertama hari ini. Panduan ini bisa dibuka kapan saja dari ikon info di pojok kanan atas.",
    tip: "Semakin rutin dicatat, semakin kecil risiko makanan terbuang atau kehabisan stok.",
    icon: "check",
    href: "/usaha/menu",
    hrefLabel: "Atur Menu Sekarang",
  },
];

export default function OnboardingTourModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const current = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  const handleClose = () => {
    setStepIndex(0);
    onClose();
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="pas-guide-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pas-tour-title"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={handleClose}
        >
          <motion.div
            className="pas-guide-modal"
            initial={
              prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion ? undefined : { opacity: 0, y: 10, scale: 0.98 }
            }
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pas-guide-head">
              <div className="pas-tour-badge">
                <Icon name={current.icon} size={20} />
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
              <p className="pas-guide-eyebrow">{current.eyebrow}</p>
              <h2 id="pas-tour-title" className="pas-guide-title">
                {current.title}
              </h2>
              <p className="pas-tour-desc">{current.desc}</p>
              <div className="pas-tour-tip">
                <Icon name="bulb" size={16} />
                <span>{current.tip}</span>
              </div>
            </div>

            <div className="pas-tour-dots" role="tablist" aria-label="Langkah panduan">
              {TOUR_STEPS.map((step, idx) => (
                <button
                  key={step.eyebrow}
                  type="button"
                  role="tab"
                  aria-selected={idx === stepIndex}
                  aria-label={`Langkah ${idx + 1}`}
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
                Lewati
              </button>

              <div className="pas-tour-nav">
                {!isFirst ? (
                  <button
                    type="button"
                    className="pas-btn pas-btn--ghost pas-btn--small"
                    onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                  >
                    Sebelumnya
                  </button>
                ) : null}

                {isLast ? (
                  <Link
                    href={current.href ?? "/beranda"}
                    className="pas-btn pas-btn--primary pas-btn--small"
                    onClick={handleClose}
                  >
                    {current.hrefLabel ?? "Mulai pakai PAS"}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="pas-btn pas-btn--primary pas-btn--small"
                    onClick={() =>
                      setStepIndex((prev) =>
                        Math.min(TOUR_STEPS.length - 1, prev + 1),
                      )
                    }
                  >
                    Lanjut
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
