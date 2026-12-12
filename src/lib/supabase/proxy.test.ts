import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createServerClientMock, getClaimsMock } = vi.hoisted(() => ({
  createServerClientMock: vi.fn(),
  getClaimsMock: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: createServerClientMock,
}));

import { updateSession } from "@/lib/supabase/proxy";
import { config as proxyConfig } from "@/proxy";

const ORIGINAL_ENV = { ...process.env };

describe("updateSession", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";
    createServerClientMock.mockReset();
    getClaimsMock.mockReset();
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("calls auth.getClaims and forwards refreshed cookies and cache headers to response", async () => {
    getClaimsMock.mockImplementation(async () => {
      const options = createServerClientMock.mock.calls[0][2];
      options.cookies.setAll(
        [{ name: "sb-demo-auth-token", value: "refreshed-token", options: { path: "/" } }],
        {
          "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0",
          Pragma: "no-cache",
          Expires: "0",
        },
      );
      return { data: { claims: { sub: "user-123", role: "authenticated" } }, error: null };
    });

    createServerClientMock.mockReturnValue({
      auth: {
        getClaims: getClaimsMock,
      },
    });

    const request = new NextRequest("http://localhost:3000/beranda", {
      headers: { cookie: "sb-demo-auth-token=old-token" },
    });

    const result = await updateSession(request);

    expect(createServerClientMock).toHaveBeenCalledTimes(1);
    expect(getClaimsMock).toHaveBeenCalledTimes(1);
    expect(result.claims?.sub).toBe("user-123");
    expect(result.response.cookies.get("sb-demo-auth-token")?.value).toBe("refreshed-token");
    expect(result.response.headers.get("Cache-Control")).toContain("no-store");
    expect(result.response.headers.get("Pragma")).toBe("no-cache");
  });

  it("returns null claims and allows public routes without redirecting", async () => {
    getClaimsMock.mockResolvedValue({ data: null, error: null });
    createServerClientMock.mockReturnValue({
      auth: {
        getClaims: getClaimsMock,
      },
    });

    const request = new NextRequest("http://localhost:3000/");
    const result = await updateSession(request);

    expect(result.claims).toBeNull();
    expect(result.response.status).toBe(200);
    expect(result.response.headers.get("location")).toBeNull();
  });
});

describe("proxy matcher", () => {
  const matcherSource = proxyConfig.matcher[0];
  const matcherRegex = new RegExp(`^${matcherSource}$`);

  it("matches application routes", () => {
    expect(matcherRegex.test("/")).toBe(true);
    expect(matcherRegex.test("/login")).toBe(true);
    expect(matcherRegex.test("/demo")).toBe(true);
    expect(matcherRegex.test("/beranda")).toBe(true);
  });

  it("skips Next static assets, icons, and 3D models", () => {
    expect(matcherRegex.test("/_next/static/chunks/main.js")).toBe(false);
    expect(matcherRegex.test("/_next/image")).toBe(false);
    expect(matcherRegex.test("/favicon.ico")).toBe(false);
    expect(matcherRegex.test("/images/pas-jar-poster.webp")).toBe(false);
    expect(matcherRegex.test("/models/pas-jar.glb")).toBe(false);
  });
});
