"use client";

import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import LoginForm from "@/components/auth/LoginForm";
import SmoothScrollProvider from "@/components/motion/SmoothScrollProvider";

type AuthMode = "login" | "register";

function AuthFormFallback() {
  return (
    <div className="pas-auth-form">
      <div className="h-40 animate-pulse rounded-xl bg-[#1e7047]/10" />
    </div>
  );
}

export default function AuthScreen({ mode }: { mode: AuthMode }) {
  const isRegister = mode === "register";
  const prefersReducedMotion = useReducedMotion();

  return (
    <SmoothScrollProvider>
      <div className="pas-auth">
      <header className="pas-auth-top">
        <Link href="/" className="pas-auth-brand" aria-label="PAS - halaman utama">
          <span className="pas-auth-logo-box" aria-hidden="true">
            <Image
              src="/images/pas-logo.jpg"
              alt=""
              width={40}
              height={40}
              className="pas-auth-logo-img"
              priority
            />
          </span>
          <span className="pas-auth-word">PAS</span>
        </Link>

        <Link href="/" className="pas-auth-back">
          <ArrowLeft size={16} aria-hidden="true" />
          Halaman utama
        </Link>
      </header>

      <main className="pas-auth-stage">
        <motion.section
          className="pas-auth-card"
          aria-labelledby="auth-heading"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        >
          <aside className="pas-auth-aside">
            <span className="pas-auth-kicker">Panel Produksi PAS</span>

            <div className="pas-auth-mascot-wrap">
              <div className="pas-auth-mascot-frame">
                <Image
                  src="/images/pas-logo.jpg"
                  alt="Logo maskot PAS"
                  width={152}
                  height={152}
                  priority
                />
              </div>
            </div>

            <div>
              <h2>
                Masak <span>secukupnya</span>.
                <br />
                Jual lebih <span>banyak</span>.
              </h2>
              <p>
                Satu tempat untuk cek saran porsi besok, catat penjualan, dan
                pantau sisa stok harian warungmu.
              </p>

              <ul className="pas-auth-points">
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  Rekomendasi porsi dari pola jual &amp; cuaca
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  Catat hasil harian kurang dari satu menit
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  Pantau pre-order dan stok dalam satu layar
                </li>
              </ul>
            </div>
          </aside>

          <div className="pas-auth-main">
            <nav className="pas-auth-tabs" aria-label="Pilih mode akun">
              <Link
                href="/login"
                className={`pas-auth-tab${!isRegister ? " is-active" : ""}`}
                aria-current={!isRegister ? "page" : undefined}
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className={`pas-auth-tab${isRegister ? " is-active" : ""}`}
                aria-current={isRegister ? "page" : undefined}
              >
                Daftar
              </Link>
            </nav>

            <div className="pas-auth-header">
              <span className="pas-auth-header-badge" aria-hidden="true">
                <Image
                  src="/images/pas-logo.jpg"
                  alt=""
                  width={42}
                  height={42}
                />
              </span>
              <div>
                <h1 id="auth-heading" className="pas-auth-title">
                  {isRegister
                    ? "Mulai usaha bersama PAS"
                    : "Selamat datang kembali"}
                </h1>
                <p className="pas-auth-sub">
                  {isRegister
                    ? "Daftarkan warungmu dengan kode OTP email 8 angka tanpa kata sandi."
                    : "Masuk ke panel produksi dengan kode OTP email 8 angka."}
                </p>
              </div>
            </div>

            <Suspense fallback={<AuthFormFallback />}>
              <LoginForm mode={mode} embedded />
            </Suspense>

            <p className="pas-auth-switch">
              {isRegister ? (
                <>
                  Sudah punya akun? <Link href="/login">Masuk di sini</Link>
                </>
              ) : (
                <>
                  Belum punya akun? <Link href="/register">Daftar sekarang</Link>
                </>
              )}
            </p>
          </div>
        </motion.section>
      </main>
    </div>
    </SmoothScrollProvider>
  );
}
