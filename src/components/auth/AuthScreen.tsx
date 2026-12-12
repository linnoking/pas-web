"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff } from "lucide-react";

type AuthMode = "login" | "register";

type FieldErrors = Partial<
  Record<"ownerName" | "businessName" | "email" | "password" | "confirmPassword", string>
>;

export default function AuthScreen({ mode }: { mode: AuthMode }) {
  const isRegister = mode === "register";

  const [ownerName, setOwnerName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};

    if (isRegister) {
      if (!ownerName.trim()) {
        next.ownerName = "Nama pemilik wajib diisi.";
      }
      if (!businessName.trim()) {
        next.businessName = "Nama usaha atau warung wajib diisi.";
      }
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Masukkan alamat email yang valid.";
    }

    if (password.length < 8) {
      next.password = "Kata sandi minimal 8 karakter.";
    }

    if (isRegister && confirmPassword !== password) {
      next.confirmPassword = "Konfirmasi kata sandi tidak cocok.";
    }

    return next;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setSubmitted(false);
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="pas-auth">
      <header className="pas-auth-top">
        <Link href="/" className="pas-auth-brand" aria-label="PAS — halaman utama">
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
        <section className="pas-auth-card" aria-labelledby="auth-heading">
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
                Satu tempat untuk cek saran porsi besok, catat penjualan, dan pantau sisa stok harian warungmu.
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
                  {isRegister ? "Mulai usaha bersama PAS" : "Selamat datang kembali"}
                </h1>
                <p className="pas-auth-sub">
                  {isRegister
                    ? "Daftarkan warungmu untuk mulai merencanakan produksi harian."
                    : "Masuk ke panel produksi untuk melihat saran porsi hari ini."}
                </p>
              </div>
            </div>

            <form className="pas-auth-form" onSubmit={handleSubmit} noValidate>
              {isRegister ? (
                <div className="pas-auth-row">
                  <div className="pas-field">
                    <label htmlFor="auth-owner">Nama pemilik</label>
                    <input
                      id="auth-owner"
                      name="ownerName"
                      type="text"
                      className="pas-input"
                      placeholder="Contoh: Bu Sari"
                      autoComplete="name"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      aria-invalid={Boolean(errors.ownerName)}
                    />
                    {errors.ownerName ? (
                      <p className="pas-field-error">{errors.ownerName}</p>
                    ) : null}
                  </div>

                  <div className="pas-field">
                    <label htmlFor="auth-business">Nama usaha</label>
                    <input
                      id="auth-business"
                      name="businessName"
                      type="text"
                      className="pas-input"
                      placeholder="Contoh: Warung Bu Sari"
                      autoComplete="organization"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      aria-invalid={Boolean(errors.businessName)}
                    />
                    {errors.businessName ? (
                      <p className="pas-field-error">{errors.businessName}</p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <div className="pas-field">
                <label htmlFor="auth-email">Email</label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  className="pas-input"
                  placeholder="nama@warung.id"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                />
                {errors.email ? (
                  <p className="pas-field-error">{errors.email}</p>
                ) : null}
              </div>

              <div className="pas-field">
                <label htmlFor="auth-password">Kata sandi</label>
                <div className="pas-input-wrap">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    className="pas-input has-toggle"
                    placeholder="Minimal 8 karakter"
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={Boolean(errors.password)}
                  />
                  <button
                    type="button"
                    className="pas-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.password ? (
                  <p className="pas-field-error">{errors.password}</p>
                ) : null}
              </div>

              {isRegister ? (
                <div className="pas-field">
                  <label htmlFor="auth-confirm">Konfirmasi kata sandi</label>
                  <input
                    id="auth-confirm"
                    name="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    className="pas-input"
                    placeholder="Ulangi kata sandi"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    aria-invalid={Boolean(errors.confirmPassword)}
                  />
                  {errors.confirmPassword ? (
                    <p className="pas-field-error">{errors.confirmPassword}</p>
                  ) : null}
                </div>
              ) : (
                <div className="pas-auth-meta">
                  <label className="pas-check">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Ingat sesi di perangkat ini
                  </label>
                  <span>Autentikasi API segera hadir</span>
                </div>
              )}

              {submitted ? (
                <div className="pas-auth-banner" role="status" aria-live="polite">
                  <strong>
                    {isRegister
                      ? "Pendaftaran siap — masih dalam mode demo"
                      : "Masuk siap — masih dalam mode demo"}
                  </strong>
                  Backend autentikasi belum terhubung ke server. Kamu bisa langsung melihat tampilan panel dengan akun demo Warung Bu Sari.
                  <div>
                    <Link href="/beranda" className="pas-auth-banner-link">
                      Buka panel demo sekarang
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : null}

              <button type="submit" className="pas-auth-submit">
                {isRegister ? "Daftar akun usaha" : "Masuk ke PAS"}
                <ArrowRight size={17} aria-hidden="true" />
              </button>

              <div className="pas-auth-divider">atau</div>

              <Link href="/beranda" className="pas-auth-demo-btn">
                Jelajahi Demo (Warung Bu Sari)
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </form>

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
        </section>
      </main>
    </div>
  );
}
