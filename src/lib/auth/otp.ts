export const OTP_LENGTH = 8;
export const RESEND_COOLDOWN_SECONDS = 60;

export interface OtpAuthErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

export interface OtpAuthClient {
  signInWithOtp: (params: {
    email: string;
    options?: { shouldCreateUser?: boolean };
  }) => Promise<{ data: unknown; error: OtpAuthErrorLike | null }>;
  verifyOtp: (params: {
    email: string;
    token: string;
    type: "email";
  }) => Promise<{ data: unknown; error: OtpAuthErrorLike | null }>;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const email = normalizeEmail(raw);
  if (email.length === 0 || email.length > 254) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

/**
 * Keeps digits only and preserves leading zeros (e.g. "0012-3456" -> "00123456").
 */
export function sanitizeOtpInput(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, OTP_LENGTH);
}

export function isOtpComplete(code: string): boolean {
  return /^\d{8}$/.test(code);
}

export function sanitizePostLoginRedirect(
  raw: string | null | undefined,
  fallback: string = "/beranda",
): string {
  if (!raw) {
    return fallback;
  }
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed === "/login" ||
    trimmed.startsWith("/login?") ||
    trimmed === "/register" ||
    trimmed.startsWith("/register?") ||
    trimmed.startsWith("/auth/")
  ) {
    return fallback;
  }
  return trimmed;
}

export function mapOtpAuthError(
  error: OtpAuthErrorLike | null | undefined,
): string {
  if (!error) {
    return "Belum berhasil memproses permintaan. Coba lagi sebentar.";
  }

  const code = (error.code ?? "").toLowerCase();
  const message = (error.message ?? "").toLowerCase();
  const status = error.status;

  if (
    status === 429 ||
    code.includes("rate_limit") ||
    message.includes("rate limit") ||
    message.includes("only request this after") ||
    message.includes("too many")
  ) {
    return "Terlalu banyak permintaan kode. Tunggu sebentar sebelum mengirim ulang.";
  }

  if (
    code === "otp_disabled" ||
    code === "user_not_found" ||
    message.includes("signups not allowed") ||
    message.includes("user not found")
  ) {
    return "Email belum terdaftar. Silakan daftar terlebih dahulu di tab Daftar.";
  }

  if (code === "otp_expired" || message.includes("expired")) {
    return "Kode sudah kedaluwarsa. Klik Kirim ulang kode untuk mendapatkan kode baru.";
  }

  if (
    code.includes("otp") ||
    message.includes("invalid") ||
    message.includes("token") ||
    message.includes("otp")
  ) {
    return "Kode 8 angka tidak cocok. Periksa ulang emailmu dan coba lagi.";
  }

  if (
    message.includes("network") ||
    message.includes("fetch") ||
    message.includes("timeout")
  ) {
    return "Koneksi sedang bermasalah. Periksa internetmu lalu coba lagi.";
  }

  return "Belum berhasil memproses permintaan. Coba lagi sebentar.";
}

export async function requestEmailOtp(
  authClient: OtpAuthClient,
  rawEmail: string,
  options?: { shouldCreateUser?: boolean },
): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    return { ok: false, error: "Masukkan alamat email yang valid." };
  }

  const shouldCreateUser = options?.shouldCreateUser ?? true;

  try {
    const { error } = await authClient.signInWithOtp({
      email,
      options: { shouldCreateUser },
    });
    if (error) {
      return { ok: false, error: mapOtpAuthError(error) };
    }
    return { ok: true, email };
  } catch (err) {
    return {
      ok: false,
      error: mapOtpAuthError(
        err instanceof Error ? { message: err.message } : null,
      ),
    };
  }
}

export async function verifyEmailOtp(
  authClient: OtpAuthClient,
  rawEmail: string,
  rawCode: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = normalizeEmail(rawEmail);
  const token = sanitizeOtpInput(rawCode);

  if (!isValidEmail(email)) {
    return { ok: false, error: "Alamat email tidak valid." };
  }
  if (!isOtpComplete(token)) {
    return {
      ok: false,
      error: `Masukkan lengkap ${OTP_LENGTH} angka dari emailmu.`,
    };
  }

  try {
    const { error } = await authClient.verifyOtp({
      email,
      token,
      type: "email",
    });
    if (error) {
      return { ok: false, error: mapOtpAuthError(error) };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: mapOtpAuthError(
        err instanceof Error ? { message: err.message } : null,
      ),
    };
  }
}
