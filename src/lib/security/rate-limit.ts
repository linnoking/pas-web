export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
  maxEntries?: number;
  now?: () => number;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

export class FixedWindowRateLimiter {
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly maxEntries: number;
  private readonly now: () => number;
  private readonly store = new Map<string, BucketEntry>();

  constructor(options: RateLimitOptions) {
    if (!Number.isInteger(options.limit) || options.limit <= 0) {
      throw new Error("Rate limit harus berupa bilangan bulat positif.");
    }
    if (!Number.isFinite(options.windowMs) || options.windowMs <= 0) {
      throw new Error("windowMs harus lebih besar dari 0.");
    }
    this.limit = options.limit;
    this.windowMs = options.windowMs;
    this.maxEntries = options.maxEntries ?? 5_000;
    this.now = options.now ?? (() => Date.now());
  }

  private evictIfFull(currentTime: number): void {
    if (this.store.size < this.maxEntries) return;

    for (const [key, bucket] of this.store.entries()) {
      if (bucket.resetAt <= currentTime) {
        this.store.delete(key);
      }
    }

    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
  }

  check(key: string): RateLimitResult {
    const currentTime = this.now();
    const existing = this.store.get(key);

    if (!existing || existing.resetAt <= currentTime) {
      if (!existing) {
        this.evictIfFull(currentTime);
      }
      const resetAt = currentTime + this.windowMs;
      this.store.set(key, { count: 1, resetAt });
      return {
        allowed: true,
        limit: this.limit,
        remaining: Math.max(0, this.limit - 1),
        resetAt,
        retryAfterSeconds: 0,
      };
    }

    if (existing.count < this.limit) {
      existing.count += 1;
      return {
        allowed: true,
        limit: this.limit,
        remaining: Math.max(0, this.limit - existing.count),
        resetAt: existing.resetAt,
        retryAfterSeconds: 0,
      };
    }

    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.resetAt - currentTime) / 1000),
    );
    return {
      allowed: false,
      limit: this.limit,
      remaining: 0,
      resetAt: existing.resetAt,
      retryAfterSeconds,
    };
  }

  reset(): void {
    this.store.clear();
  }
}

export function extractClientKey(
  userId: string | null | undefined,
  headers: Headers,
): string {
  const trimmedUser = userId?.trim();
  if (trimmedUser) {
    return `user:${trimmedUser.slice(0, 64)}`;
  }

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) {
      return `ip:${firstIp.slice(0, 64)}`;
    }
  }

  const realIp =
    headers.get("x-real-ip")?.trim() ||
    headers.get("cf-connecting-ip")?.trim();
  if (realIp) {
    return `ip:${realIp.slice(0, 64)}`;
  }

  return "ip:anonymous";
}

export function buildRateLimitHeaders(
  result: RateLimitResult,
): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };

  if (!result.allowed) {
    headers["Retry-After"] = String(result.retryAfterSeconds);
  }

  return headers;
}

/**
 * Shared in-process limiters for Next.js Route Handlers.
 * Note: On serverless runtimes these protect each warm instance and work
 * alongside Supabase Auth's built-in OTP email rate limiting.
 */
export const recommendRateLimiter = new FixedWindowRateLimiter({
  limit: 20,
  windowMs: 60_000,
});

export const weatherRateLimiter = new FixedWindowRateLimiter({
  limit: 30,
  windowMs: 60_000,
});

export const otpRateLimiter = new FixedWindowRateLimiter({
  limit: 3,
  windowMs: 60_000,
});
