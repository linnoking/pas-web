export const ONBOARDING_CATEGORIES = [
  "Makanan",
  "Bakery",
  "Minuman",
  "Katering",
  "Snack",
] as const;

export type OnboardingLocation = {
  id: string;
  label: string;
  area: string;
  adm4: string;
  lat: number;
  lng: number;
};

export const ONBOARDING_LOCATIONS: OnboardingLocation[] = [
  {
    id: "yogyakarta",
    label: "Yogyakarta",
    area: "DI Yogyakarta",
    adm4: "34.71.01.1001",
    lat: -7.7956,
    lng: 110.3695,
  },
  {
    id: "bandung",
    label: "Bandung",
    area: "Jawa Barat",
    adm4: "32.73.01.1001",
    lat: -6.9175,
    lng: 107.6191,
  },
  {
    id: "surabaya",
    label: "Surabaya",
    area: "Jawa Timur",
    adm4: "35.78.01.1001",
    lat: -7.2575,
    lng: 112.7521,
  },
  {
    id: "jakarta",
    label: "Jakarta Selatan",
    area: "DKI Jakarta",
    adm4: "31.74.01.1001",
    lat: -6.2615,
    lng: 106.8106,
  },
  {
    id: "denpasar",
    label: "Denpasar",
    area: "Bali",
    adm4: "51.71.01.1001",
    lat: -8.6705,
    lng: 115.2126,
  },
  {
    id: "medan",
    label: "Medan",
    area: "Sumatera Utara",
    adm4: "12.71.01.1001",
    lat: 3.5952,
    lng: 98.6722,
  },
];

export type OnboardingDraft = {
  name: string;
  category: string;
  city: string;
  customLocation?: {
    id: string;
    label: string;
    lat: number;
    lng: number;
  } | null;
  open: string;
  close: string;
};

export type OnboardingFieldErrors = Partial<Record<keyof OnboardingDraft, string>>;

export function validateOnboardingStep(
  draft: OnboardingDraft,
  step: number,
): OnboardingFieldErrors {
  const errors: OnboardingFieldErrors = {};

  if (step === 0) {
    const name = draft.name.trim();
    if (name.length < 2) {
      errors.name = "Isi nama usaha minimal 2 huruf.";
    } else if (name.length > 60) {
      errors.name = "Nama usaha maksimal 60 huruf.";
    }
  }

  if (step === 1 && !draft.category) {
    errors.category = "Pilih satu kategori usaha.";
  }

  if (step === 2 && !draft.city && !draft.customLocation) {
    errors.city = "Pilih lokasi usaha.";
  }

  if (step === 3) {
    if (!draft.open) errors.open = "Isi jam buka.";
    if (!draft.close) errors.close = "Isi jam tutup.";
    if (draft.open && draft.close && draft.open === draft.close) {
      errors.close = "Jam tutup harus berbeda dari jam buka.";
    }
  }

  return errors;
}

export function buildBusinessCreatePayload(draft: OnboardingDraft) {
  if (draft.customLocation) {
    return {
      name: draft.name.trim(),
      category: draft.category || null,
      address: draft.customLocation.label,
      latitude: draft.customLocation.lat,
      longitude: draft.customLocation.lng,
      open_time: draft.open || null,
      close_time: draft.close || null,
      timezone: "Asia/Jakarta",
    };
  }
  const city = ONBOARDING_LOCATIONS.find((item) => item.id === draft.city);
  return {
    name: draft.name.trim(),
    category: draft.category || null,
    address: city ? `${city.label}, ${city.area}` : null,
    latitude: city ? city.lat : null,
    longitude: city ? city.lng : null,
    open_time: draft.open || null,
    close_time: draft.close || null,
    timezone: "Asia/Jakarta",
  };
}
