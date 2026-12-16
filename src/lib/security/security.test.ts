import { describe, expect, it } from "vitest";
import { buildSecurityHeaders } from "@/lib/security/headers";
import {
  FixedWindowRateLimiter,
  buildRateLimitHeaders,
  extractClientKey,
  otpRateLimiter,
  recommendRateLimiter,
  weatherRateLimiter,
} from "@/lib/security/rate-limit";

describe("Security headers configuration", () => {
  it("includes CSP, HSTS, X-Content-Type-Options, Referrer-Policy, and clickjacking protection", () => {
    const headers = buildSecurityHeaders(
      "https://xzskrvpmkbrjeslgpqnt.supabase.co",
      { isDev: false },
    );
    const byKey = new Map(headers.map((h) => [h.key, h.value]));

    expect(byKey.get("Strict-Transport-Security")).toContain("max-age=");
    expect(byKey.get("X-Content-Type-Options")).toBe("nosniff");
    expect(byKey.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(byKey.get("X-Frame-Options")).toBe("DENY");
    expect(byKey.get("Permissions-Policy")).toContain("camera=()");

    const csp = byKey.get("Content-Security-Policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("https://xzskrvpmkbrjeslgpqnt.supabase.co");
    expect(csp).toContain("wss://xzskrvpmkbrjeslgpqnt.supabase.co");
    expect(csp).toContain("upgrade-insecure-requests");
    expect(csp).toContain("'wasm-unsafe-eval'");
    expect(csp).toContain("connect-src 'self' blob: data:");
    expect(csp).not.toContain("'unsafe-eval'");
    // Must never leak server-only Render ML URL into client CSP
    expect(csp).not.toContain("pas-ml-api.onrender.com");
  });

  it("falls back to wildcard supabase.co origin when env URL is omitted or malformed", () => {
    const headers = buildSecurityHeaders("not-a-valid-url", { isDev: false });
    const csp =
      headers.find((h) => h.key === "Content-Security-Policy")?.value ?? "";
    expect(csp).toContain("https://*.supabase.co");
    expect(csp).toContain("wss://*.supabase.co");
  });

  it("enables unsafe-eval and omits upgrade-insecure-requests only in development mode", () => {
    const devHeaders = buildSecurityHeaders(
      "https://demo.supabase.co",
      { isDev: true },
    );
    const devCsp =
      devHeaders.find((h) => h.key === "Content-Security-Policy")?.value ?? "";
    expect(devCsp).toContain("'unsafe-eval'");
    expect(devCsp).not.toContain("upgrade-insecure-requests");
  });
});

describe("FixedWindowRateLimiter", () => {
  it("allows requests within limit and blocks excess requests with retryAfterSeconds", () => {
    let now = 1_000_000;
    const limiter = new FixedWindowRateLimiter({
      limit: 2,
      windowMs: 60_000,
      now: () => now,
    });

    const first = limiter.check("user-1");
    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);
    expect(buildRateLimitHeaders(first)["Retry-After"]).toBeUndefined();

    const second = limiter.check("user-1");
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);

    const third = limiter.check("user-1");
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
    expect(buildRateLimitHeaders(third)["Retry-After"]).toBe(
      String(third.retryAfterSeconds),
    );

    // Different user is unaffected
    expect(limiter.check("user-2").allowed).toBe(true);

    // Window resets after expiry
    now += 61_000;
    const afterWindow = limiter.check("user-1");
    expect(afterWindow.allowed).toBe(true);
    expect(afterWindow.remaining).toBe(1);
  });

  it("evicts expired or oldest buckets when maxEntries capacity is reached", () => {
    let now = 10_000;
    const limiter = new FixedWindowRateLimiter({
      limit: 1,
      windowMs: 1_000,
      maxEntries: 2,
      now: () => now,
    });

    expect(limiter.check("k1").allowed).toBe(true);
    expect(limiter.check("k2").allowed).toBe(true);
    // k3 triggers FIFO eviction of k1
    expect(limiter.check("k3").allowed).toBe(true);
    // k1 was evicted so it gets a fresh window
    expect(limiter.check("k1").allowed).toBe(true);
    now += 2_000;
    expect(limiter.check("k2").allowed).toBe(true);
  });

  it("derives stable client key from userId or forwarded IP headers", () => {
    expect(extractClientKey("uid-123", new Headers())).toBe("user:uid-123");
    expect(
      extractClientKey(
        null,
        new Headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }),
      ),
    ).toBe("ip:203.0.113.5");
    expect(
      extractClientKey(undefined, new Headers({ "x-real-ip": "198.51.100.8" })),
    ).toBe("ip:198.51.100.8");
    expect(extractClientKey(null, new Headers())).toBe("ip:anonymous");
  });

  it("exposes pre-configured shared limiters for recommend, weather, and OTP endpoints", () => {
    expect(recommendRateLimiter).toBeInstanceOf(FixedWindowRateLimiter);
    expect(weatherRateLimiter).toBeInstanceOf(FixedWindowRateLimiter);
    expect(otpRateLimiter).toBeInstanceOf(FixedWindowRateLimiter);
  });
});
