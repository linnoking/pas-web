import { describe, expect, it } from "vitest";
import {
  DEFAULT_USAHA_PROFILE,
  WEATHER_LOCATION_PRESETS,
  validateGuestEmailLink,
  validateUsahaProfile,
} from "./usaha";

describe("LOM-23 Usaha validation helpers", () => {
  it("menerima profil usaha yang valid dengan lokasi pilihan", () => {
    expect(
      validateUsahaProfile({
        ...DEFAULT_USAHA_PROFILE,
        location: WEATHER_LOCATION_PRESETS[1],
      }),
    ).toBeNull();
  });

  it("menerima koordinat lokasi tersimpan yang tidak berasal dari preset", () => {
    expect(
      validateUsahaProfile({
        ...DEFAULT_USAHA_PROFILE,
        location: {
          id: "saved-location",
          label: "Lokasi usaha tersimpan",
          adm4: "",
          lat: -6.2,
          lon: 106.8,
          isSample: false,
        },
      }),
    ).toBeNull();
  });

  it("menolak lokasi contoh sebagai lokasi usaha", () => {
    expect(DEFAULT_USAHA_PROFILE.location.isSample).toBe(true);
    const err = validateUsahaProfile(DEFAULT_USAHA_PROFILE);
    expect(err).toBeTruthy();
  });

  it("menolak koordinat cuaca di luar rentang valid", () => {
    const err = validateUsahaProfile({
      ...DEFAULT_USAHA_PROFILE,
      location: { ...WEATHER_LOCATION_PRESETS[1], lat: 999 },
    });
    expect(err).toBeTruthy();
  });

  it("menolak jam tutup lebih awal atau sama dengan jam buka", () => {
    const err = validateUsahaProfile({
      ...DEFAULT_USAHA_PROFILE,
      location: WEATHER_LOCATION_PRESETS[1],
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
