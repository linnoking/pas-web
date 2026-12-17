"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Mail, RefreshCw, ShieldCheck } from "lucide-react";
import { EmailCodeField } from "@/components/auth/EmailCodeField";
import {
  OTP_LENGTH,
  RESEND_COOLDOWN_SECONDS,
  isOtpComplete,
  isValidEmail,
  requestEmailOtp,
  sanitizePostLoginRedirect,
  verifyEmailOtp,
} from "@/lib/auth/otp";
import { createClient } from "@/lib/supabase/client";

type LoginStep = "email" | "code";

export interface LoginFormProps {
  mode?: "login" | "register";
  embedded?: boolean;
}

export default function LoginForm({
  mode = "login",
  embedded = false,
}: LoginFormProps) {
  const isRegister = mode === "register";
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizePostLoginRedirect(
    searchParams.get("next"),
    "/beranda",
  );

  const [step, setStep] = useState<LoginStep>("email");
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const emailInputRef = useRef<HTMLInputElement>(null);
  const otpInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (step === "code") {
      otpInputRef.current?.focus();
    } else {
      emailInputRef.current?.focus();
    }
  }, [step]);

  async function handleSendOtp(event?: FormEvent) {
    event?.preventDefault();
    if (busy || !isValidEmail(email)) return;

    setBusy(true);
    setError(null);
    setInfo(null);

    const supabase = createClient();
    const result = await requestEmailOtp(supabase.auth, email);

    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setEmail(result.email);
    setCode("");
    setStep("code");
    setCooldown(RESEND_COOLDOWN_SECONDS);
    setInfo("Kode 8 angka sudah dikirim ke emailmu.");
  }

  async function handleResendOtp() {
    if (busy || cooldown > 0) return;

    setBusy(true);
    setError(null);
    setInfo(null);
    // Bersihkan kode lama sebelum kirim ulang sesuai spesifikasi LOM-9.
    setCode("");

    const supabase = createClient();
    const result = await requestEmailOtp(supabase.auth, email);

    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setCooldown(RESEND_COOLDOWN_SECONDS);
    setInfo("Kode baru sudah dikirim. Masukkan 8 angka terbaru dari emailmu.");
    otpInputRef.current?.focus();
  }

  async function handleVerifyOtp(event: FormEvent) {
    event.preventDefault();
    if (busy || !isOtpComplete(code)) return;

    setBusy(true);
    setError(null);
    setInfo(null);

    const supabase = createClient();
    const result = await verifyEmailOtp(supabase.auth, email, code);

    if (!result.ok) {
      setBusy(false);
      setError(result.error);
      return;
    }

    router.replace(nextPath);
    router.refresh();
  }

  function handleChangeEmail() {
    if (busy) return;
    setStep("email");
    setCode("");
    setError(null);
    setInfo(null);
  }

  const errorId = error ? "login-form-error" : undefined;

  const formContent =
    step === "email" ? (
      <form
        onSubmit={handleSendOtp}
        className={embedded ? "pas-auth-form" : "space-y-4"}
        noValidate
      >
        <div className={embedded ? "pas-field" : "space-y-1.5"}>
          <label
            htmlFor="login-email"
            className={
              embedded ? undefined : "block text-sm font-medium text-[#2a1a0f]"
            }
          >
            Alamat email
          </label>
          <input
            ref={emailInputRef}
            id="login-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={254}
            disabled={busy}
            value={email}
            aria-invalid={Boolean(error)}
            aria-describedby={errorId}
            placeholder="nama@warung.id"
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) setError(null);
            }}
            className={
              embedded
                ? "pas-input"
                : "h-12 w-full rounded-xl border border-[#2a1a0f]/20 bg-[#fff6e3]/40 px-3.5 text-base text-[#2a1a0f] placeholder:text-[#2a1a0f]/45 focus:border-[#1e7047] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1e7047]/20 disabled:opacity-60"
            }
          />
        </div>

        <p className="text-xs leading-relaxed text-[#2a1a0f]/70">
          {isRegister
            ? "Tanpa kata sandi: kami kirim kode OTP 8 angka ke emailmu dan akun baru otomatis terdaftar saat verifikasi."
            : "Tanpa kata sandi: kami kirim kode OTP 8 angka ke emailmu untuk masuk dengan aman."}
        </p>

        {error ? (
          <div
            id="login-form-error"
            role="alert"
            aria-live="polite"
            className="rounded-xl border border-[#b83b18]/25 bg-[#fef2f2] px-3.5 py-2.5 text-sm text-[#991b1b]"
          >
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={busy || !isValidEmail(email)}
          className={
            embedded
              ? "pas-auth-submit disabled:cursor-not-allowed disabled:opacity-50"
              : "h-12 w-full rounded-full bg-[#1e7047] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#175838] disabled:cursor-not-allowed disabled:bg-[#2a1a0f]/20 disabled:text-[#2a1a0f]/55"
          }
        >
          {busy
            ? "Mengirim kode..."
            : isRegister
              ? "Kirim kode daftar"
              : "Kirim kode email"}
          {embedded ? <ArrowRight size={17} aria-hidden="true" /> : null}
        </button>

        {embedded ? (
          <>
            <div className="pas-auth-divider">atau</div>
            <Link href="/demo" className="pas-auth-demo-btn">
              Jelajahi Demo (Warung Bu Sari)
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </>
        ) : (
          <div className="pt-1 text-center text-sm text-[#2a1a0f]/75">
            Ingin melihat contoh dulu?{" "}
            <Link
              href="/demo"
              className="font-semibold text-[#1e7047] underline-offset-4 hover:underline"
            >
              Coba demo Warung Bu Sari
            </Link>
          </div>
        )}
      </form>
    ) : (
      <form
        onSubmit={handleVerifyOtp}
        className={embedded ? "pas-auth-form" : "space-y-4"}
        noValidate
      >
        <div className="rounded-xl border border-[#1e7047]/20 bg-[#f0fdf4] px-3.5 py-2.5 text-xs leading-relaxed text-[#166534]">
          Kode {OTP_LENGTH} angka dikirim ke <strong>{email}</strong>. Periksa
          folder spam jika belum terlihat.
        </div>

        <div className="space-y-2">
          <label
            htmlFor="otp-code"
            className="block text-sm font-medium text-[#2a1a0f]"
          >
            Kode {OTP_LENGTH} angka dari email
          </label>
          <EmailCodeField
            ref={otpInputRef}
            id="otp-code"
            value={code}
            disabled={busy}
            invalid={Boolean(error)}
            describedBy={errorId}
            onChange={(nextCode) => {
              setCode(nextCode);
              if (error) setError(null);
            }}
          />
        </div>

        {info && !error ? (
          <p
            aria-live="polite"
            className="rounded-xl bg-[#f0fdf4] px-3.5 py-2 text-xs font-medium text-[#166534]"
          >
            {info}
          </p>
        ) : null}

        {error ? (
          <div
            id="login-form-error"
            role="alert"
            aria-live="polite"
            className="rounded-xl border border-[#b83b18]/25 bg-[#fef2f2] px-3.5 py-2.5 text-sm text-[#991b1b]"
          >
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={busy || !isOtpComplete(code)}
          className={
            embedded
              ? "pas-auth-submit disabled:cursor-not-allowed disabled:opacity-50"
              : "h-12 w-full rounded-full bg-[#1e7047] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#175838] disabled:cursor-not-allowed disabled:bg-[#2a1a0f]/20 disabled:text-[#2a1a0f]/55"
          }
        >
          {busy
            ? "Memverifikasi..."
            : isRegister
              ? "Verifikasi & mulai"
              : "Verifikasi & masuk"}
          {embedded ? <ArrowRight size={17} aria-hidden="true" /> : null}
        </button>

        <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={busy || cooldown > 0}
            onClick={handleResendOtp}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-[#1e7047] hover:bg-[#1e7047]/5 disabled:cursor-not-allowed disabled:text-[#2a1a0f]/45"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {cooldown > 0
              ? `Kirim ulang dalam ${cooldown} detik`
              : "Kirim ulang kode"}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleChangeEmail}
            className="min-h-10 rounded-xl px-2 text-sm font-medium text-[#2a1a0f]/75 hover:bg-[#2a1a0f]/5 hover:text-[#2a1a0f] disabled:opacity-50"
          >
            Ubah alamat email
          </button>
        </div>
      </form>
    );

  if (embedded) {
    return formContent;
  }

  return (
    <div className="w-full rounded-2xl border border-[#2a1a0f]/12 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5 space-y-2">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1e7047]/10 text-[#1e7047]">
          {step === "code" ? (
            <Mail className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          )}
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[#2a1a0f] sm:text-2xl">
          {step === "code"
            ? "Periksa emailmu"
            : isRegister
              ? "Mulai usaha bersama PAS"
              : "Masuk ke PAS"}
        </h1>
        <p className="text-sm leading-relaxed text-[#2a1a0f]/75">
          {step === "code"
            ? `Masukkan kode ${OTP_LENGTH} angka yang dikirim ke ${email}. Periksa folder spam jika belum terlihat.`
            : "Kami kirim kode 8 angka ke emailmu tanpa perlu kata sandi. Akun baru otomatis terdaftar saat verifikasi."}
        </p>
      </div>
      {formContent}
    </div>
  );
}
