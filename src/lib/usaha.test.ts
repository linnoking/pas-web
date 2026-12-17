import { describe, expect, it } from "vitest";
import {
  DEFAULT_USAHA_PROFILE,
  WEATHER_LOCATION_PRESETS,
  validateGuestEmailLink,
  validateUsahaProfile,
} from "./usaha";

describe("LOM-23 Usaha validation helpers", () => {
  it("menerima profil usaha yang valid", () => {
    expect(validateUsahaProfile(DEFAULT_USAHA_PROFILE)).toBeNull();
  });

  it("menolak jam tutup lebih awal atau sama dengan jam buka", () => {
    const err = validateUsahaProfile({
      ...DEFAULT_USAHA_PROFILE,
      openTime: "20:00",
      closeTime: "07:00",
    });
    expect(err).toBeTruthy();
  });

  it("mengubah lokasi memperbarui koordinat dan menandai bukan lokasi contoh", () => {
    const semarang = WEATHER_LOCATION_PRESETS[1];
    expect(semarang.isSample).toBe(false);
    expect(semarang.lat).not.toBe(DEFAULT_USAHA_PROFILE.location.lat);
    expect(semarang.lon).not.toBe(DEFAULT_USAHA_PROFILE.location.lon);
  });

  it("validasi tautan email akun tamu", () => {
    expect(validateGuestEmailLink("")).toBeTruthy();
    expect(validateGuestEmailLink("bukan-email")).toBeTruthy();
    expect(validateGuestEmailLink("busari@warung.id")).toBeNull();
  });
});
