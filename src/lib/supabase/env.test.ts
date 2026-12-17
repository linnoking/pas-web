import { afterEach, describe, expect, it } from "vitest";
import { getSupabaseEnv } from "@/lib/supabase/env";

const ORIGINAL_ENV = { ...process.env };

function makeJwtWithRole(role: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ iss: "supabase", role })).toString("base64url");
  return `${header}.${payload}.signature`;
}

describe("getSupabaseEnv", () => {
  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("reads NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    expect(getSupabaseEnv()).toEqual({
      url: "https://demo.supabase.co",
      publishableKey: "sb_publishable_test_key",
    });
  });

  it("falls back to NEXT_PUBLIC_SUPABASE_ANON_KEY when publishable key is unset", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co/";
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const anonJwt = makeJwtWithRole("anon");
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = anonJwt;

    expect(getSupabaseEnv()).toEqual({
      url: "https://demo.supabase.co",
      publishableKey: anonJwt,
    });
  });

  it("throws when NEXT_PUBLIC_SUPABASE_URL is missing", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";

    expect(() => getSupabaseEnv()).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it("throws when both public keys are missing", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    expect(() => getSupabaseEnv()).toThrow(/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  });

  it("rejects Supabase URL containing /rest/v1 path", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co/rest/v1";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";

    expect(() => getSupabaseEnv()).toThrow(/origin/i);
  });

  it("rejects sb_secret_ key in public env variables", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_secret_should_never_be_public";

    expect(() => getSupabaseEnv()).toThrow(/secret|service_role/i);
  });

  it("rejects legacy service_role JWT in public env variables", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = makeJwtWithRole("service_role");

    expect(() => getSupabaseEnv()).toThrow(/secret|service_role/i);
  });
});
