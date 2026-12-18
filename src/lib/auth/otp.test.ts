import { describe, expect, it, vi } from "vitest";
import {
  OTP_LENGTH,
  isOtpComplete,
  isValidEmail,
  mapOtpAuthError,
  normalizeEmail,
  requestEmailOtp,
  sanitizeOtpInput,
  sanitizePostLoginRedirect,
  verifyEmailOtp,
} from "@/lib/auth/otp";
import { isLoginRoute, isPublicRoute } from "@/lib/auth/routes";

describe("OTP input and validation helpers", () => {
  it("uses 8-digit OTP length and preserves leading zeros", () => {
    expect(OTP_LENGTH).toBe(8);
    expect(sanitizeOtpInput("0012-3456")).toBe("00123456");
    expect(sanitizeOtpInput(" 0000 9999 extra 123 ")).toBe("00009999");
    expect(isOtpComplete("0012345")).toBe(false);
    expect(isOtpComplete("00123456")).toBe(true);
  });

  it("validates and normalizes email addresses", () => {
    expect(normalizeEmail("  Bu.Sari@Example.COM ")).toBe("bu.sari@example.com");
    expect(isValidEmail("bu.sari@example.com")).toBe(true);
    expect(isValidEmail("invalid-email")).toBe(false);
    expect(isValidEmail("user@localhost")).toBe(false);
  });

  it("blocks open redirects and login redirect loops", () => {
    expect(sanitizePostLoginRedirect("/beranda")).toBe("/beranda");
    expect(sanitizePostLoginRedirect("/catat?date=2026-12-10")).toBe(
      "/catat?date=2026-12-10",
    );
    expect(sanitizePostLoginRedirect("https://evil.example/phish")).toBe(
      "/beranda",
    );
    expect(sanitizePostLoginRedirect("//evil.example/phish")).toBe("/beranda");
    expect(sanitizePostLoginRedirect("/login")).toBe("/beranda");
    expect(sanitizePostLoginRedirect("/register")).toBe("/beranda");
    expect(sanitizePostLoginRedirect(null)).toBe("/beranda");
  });
});

describe("Email OTP auth flows (login, wrong code, expired code, resend)", () => {
  it("requests email OTP with normalized email and shouldCreateUser=true", async () => {
    const signInWithOtp = vi.fn().mockResolvedValue({ data: {}, error: null });
    const result = await requestEmailOtp(
      { signInWithOtp, verifyOtp: vi.fn() },
      "  Owner@Warung.ID ",
    );

    expect(result).toEqual({ ok: true, email: "owner@warung.id" });
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "owner@warung.id",
      options: { shouldCreateUser: true },
    });
  });

  it("rejects unregistered email on login when shouldCreateUser=false", async () => {
    const signInWithOtp = vi.fn().mockResolvedValue({
      data: null,
      error: {
        message: "Signups not allowed for otp",
        code: "otp_disabled",
        status: 422,
      },
    });
    const result = await requestEmailOtp(
      { signInWithOtp, verifyOtp: vi.fn() },
      "baru@warung.id",
      { shouldCreateUser: false },
    );

    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "baru@warung.id",
      options: { shouldCreateUser: false },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/belum terdaftar/i);
    }
  });

  it("verifies 8-digit OTP with leading zeros intact as string", async () => {
    const verifyOtp = vi.fn().mockResolvedValue({
      data: { session: { access_token: "tok" }, user: { id: "u-1" } },
      error: null,
    });

    const result = await verifyEmailOtp(
      { signInWithOtp: vi.fn(), verifyOtp },
      "Owner@Warung.ID",
      "00123456",
    );

    expect(result).toEqual({ ok: true });
    expect(verifyOtp).toHaveBeenCalledWith({
      email: "owner@warung.id",
      token: "00123456",
      type: "email",
    });
  });

  it("returns friendly Indonesian error for wrong OTP code", async () => {
    const verifyOtp = vi.fn().mockResolvedValue({
      data: { session: null, user: null },
      error: { message: "Token has invalid value", status: 403 },
    });

    const result = await verifyEmailOtp(
      { signInWithOtp: vi.fn(), verifyOtp },
      "owner@warung.id",
      "12345678",
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/tidak cocok/i);
    }
  });

  it("returns friendly Indonesian error for expired OTP code", async () => {
    const verifyOtp = vi.fn().mockResolvedValue({
      data: { session: null, user: null },
      error: {
        message: "Token has expired or is invalid",
        code: "otp_expired",
        status: 403,
      },
    });

    const result = await verifyEmailOtp(
      { signInWithOtp: vi.fn(), verifyOtp },
      "owner@warung.id",
      "00123456",
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/kedaluwarsa/i);
    }
  });

  it("maps rate-limit errors during resend clearly", () => {
    const message = mapOtpAuthError({
      message: "For security purposes, you can only request this after 60 seconds.",
      code: "over_email_send_rate_limit",
      status: 429,
    });
    expect(message).toMatch(/tunggu/i);
  });

  it("rejects incomplete OTP before calling Supabase", async () => {
    const verifyOtp = vi.fn();
    const result = await verifyEmailOtp(
      { signInWithOtp: vi.fn(), verifyOtp },
      "owner@warung.id",
      "0012345",
    );

    expect(result.ok).toBe(false);
    expect(verifyOtp).not.toHaveBeenCalled();
  });
});

describe("Route protection classification", () => {
  it("allows Welcome, Login, Demo, and Auth routes publicly", () => {
    expect(isPublicRoute("/")).toBe(true);
    expect(isPublicRoute("/login")).toBe(true);
    expect(isPublicRoute("/register")).toBe(true);
    expect(isPublicRoute("/demo")).toBe(true);
    expect(isPublicRoute("/demo/warung")).toBe(true);
    expect(isPublicRoute("/api/demo")).toBe(true);
    expect(isPublicRoute("/auth/signout")).toBe(true);
    expect(isLoginRoute("/login")).toBe(true);
    expect(isLoginRoute("/register")).toBe(true);
    expect(isLoginRoute("/beranda")).toBe(false);
  });

  it("marks application routes as protected", () => {
    expect(isPublicRoute("/beranda")).toBe(false);
    expect(isPublicRoute("/laporan")).toBe(false);
    expect(isPublicRoute("/nota")).toBe(false);
    expect(isPublicRoute("/order")).toBe(false);
    expect(isPublicRoute("/pengaturan")).toBe(false);
    expect(isPublicRoute("/prediksi")).toBe(false);
    expect(isPublicRoute("/stok")).toBe(false);
    expect(isPublicRoute("/catat")).toBe(false);
    expect(isPublicRoute("/hasil")).toBe(false);
    expect(isPublicRoute("/usaha")).toBe(false);
    expect(isPublicRoute("/onboarding")).toBe(false);
    expect(isPublicRoute("/api/forecast")).toBe(false);
  });
});
