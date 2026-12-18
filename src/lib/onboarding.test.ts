import { describe, it } from "vitest";
import assert from "node:assert/strict";
import {
  ONBOARDING_LOCATIONS,
  buildBusinessCreatePayload,
  validateOnboardingStep,
  type OnboardingDraft,
} from "./onboarding";

function draft(overrides: Partial<OnboardingDraft> = {}): OnboardingDraft {
  return {
    name: "Warung Bu Sari",
    category: "Makanan",
    city: "yogyakarta",
    open: "08:00",
    close: "20:00",
    ...overrides,
  };
}

describe("onboarding helpers", () => {
  it("validates each step without losing valid fields", () => {
    assert.deepEqual(validateOnboardingStep(draft({ name: "A" }), 0), {
      name: "Isi nama usaha minimal 2 huruf.",
    });
    assert.deepEqual(validateOnboardingStep(draft({ category: "" }), 1), {
      category: "Pilih satu kategori usaha.",
    });
    assert.deepEqual(validateOnboardingStep(draft({ city: "" }), 2), {
      city: "Pilih lokasi usaha.",
    });
    assert.deepEqual(
      validateOnboardingStep(draft({ open: "08:00", close: "08:00" }), 3),
      { close: "Jam tutup harus berbeda dari jam buka." },
    );
  });

  it("includes coordinates and BMKG adm4 code in every location preset", () => {
    for (const loc of ONBOARDING_LOCATIONS) {
      assert.ok(loc.adm4.length > 0);
      assert.ok(Number.isFinite(loc.lat));
      assert.ok(Number.isFinite(loc.lng));
    }
  });

  it("builds businesses API payload with clean city address and coordinates", () => {
    const payload = buildBusinessCreatePayload(draft());
    assert.equal(payload.name, "Warung Bu Sari");
    assert.equal(payload.category, "Makanan");
    assert.equal(payload.address, "Yogyakarta, DI Yogyakarta");
    assert.equal(payload.latitude, -7.7956);
    assert.equal(payload.longitude, 110.3695);
    assert.equal(payload.open_time, "08:00");
    assert.equal(payload.close_time, "20:00");

    const customPayload = buildBusinessCreatePayload(
      draft({
        city: "geo-123",
        customLocation: {
          id: "geo-123",
          label: "Pati, Kabupaten Pati, Jawa Tengah",
          lat: -6.7559,
          lng: 111.038,
        },
      }),
    );
    assert.equal(customPayload.address, "Pati, Kabupaten Pati, Jawa Tengah");
    assert.equal(customPayload.latitude, -6.7559);
    assert.equal(customPayload.longitude, 111.038);
  });
});
