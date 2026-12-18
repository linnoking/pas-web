export const USAHA_CATEGORIES = [
  "Makanan",
  "Bakery",
  "Minuman",
  "Katering",
  "Snack",
] as const;

export type UsahaCategory = (typeof USAHA_CATEGORIES)[number] | "Lainnya";

export function parseCategories(raw: string | null | undefined): UsahaCategory[] {
  if (!raw) return ["Makanan"];
  const allowed = new Set<string>(USAHA_CATEGORIES);
  const parsed = raw
    .split(",")
    .map((item) => item.trim())
    .filter((item): item is UsahaCategory => allowed.has(item));
  const unique = Array.from(new Set(parsed));
  return unique.length > 0 ? unique : ["Makanan"];
}

export function formatCategories(list: ReadonlyArray<string>): string {
  const allowed = new Set<string>(USAHA_CATEGORIES);
  const unique = Array.from(
    new Set(list.map((item) => item.trim()).filter((item) => allowed.has(item))),
  );
  return unique.join(", ");
}

export type WeatherLocationOption = {
  id: string;
  label: string;
  adm4: string;
  lat: number;
  lon: number;
  isSample?: boolean;
};

export type UsahaMenuCostItem = {
  id: string;
  name: string;
  unitCost: number;
};

export type UsahaProfile = {
  name: string;
  category: string;
  openTime: string;
  closeTime: string;
  location: WeatherLocationOption;
  guestEmail: string | null;
};

export const DEFAULT_USAHA_MENU_COSTS: UsahaMenuCostItem[] = [
  { id: "ayam-geprek", name: "Ayam Geprek", unitCost: 9500 },
  { id: "nasi-goreng", name: "Nasi Goreng", unitCost: 8500 },
  { id: "es-teh", name: "Es Teh", unitCost: 1500 },
];

export const WEATHER_LOCATION_PRESETS: WeatherLocationOption[] = [
  {
    id: "yogya-gondokusuman",
    label: "Gondokusuman, Kota Yogyakarta",
    adm4: "34.71.03.1001",
    lat: -7.7829,
    lon: 110.3822,
    isSample: true,
  },
  {
    id: "semarang-tembalang",
    label: "Tembalang, Kota Semarang",
    adm4: "33.74.10.1001",
    lat: -7.0519,
    lon: 110.4391,
    isSample: false,
  },
  {
    id: "bandung-coblong",
    label: "Coblong, Kota Bandung",
    adm4: "32.73.02.1001",
    lat: -6.8898,
    lon: 107.6147,
    isSample: false,
  },
  {
    id: "surabaya-gubeng",
    label: "Gubeng, Kota Surabaya",
    adm4: "35.78.08.1001",
    lat: -7.2756,
    lon: 112.7524,
    isSample: false,
  },
];

export const DEFAULT_USAHA_PROFILE: UsahaProfile = {
  name: "Warung Bu Sari",
  category: "Makanan",
  openTime: "07:00",
  closeTime: "20:00",
  location: WEATHER_LOCATION_PRESETS[0],
  guestEmail: null,
};

export function formatRupiahId(value: number): string {
  return `Rp${Math.round(value).toLocaleString("id-ID")}`;
}

export function validateUsahaProfile(profile: UsahaProfile): string | null {
  if (!profile.name.trim()) {
    return "Nama usaha tidak boleh kosong.";
  }
  if (!profile.category.trim()) {
    return "Pilih minimal satu kategori usaha.";
  }
  if (!profile.openTime || !profile.closeTime) {
    return "Jam buka dan jam tutup harus diisi.";
  }
  if (profile.openTime >= profile.closeTime) {
    return "Jam tutup harus lebih akhir dari jam buka.";
  }
  if (profile.location.isSample) {
    return "Pilih lokasi usaha sebenarnya. Lokasi contoh saja belum bisa disimpan sebagai lokasi usaha.";
  }
  if (
    !profile.location.adm4.trim() &&
    profile.location.id !== "saved-location" &&
    !profile.location.id.startsWith("geo-")
  ) {
    return "Lokasi cuaca harus dipilih.";
  }
  if (
    !Number.isFinite(profile.location.lat) ||
    !Number.isFinite(profile.location.lon) ||
    profile.location.lat < -90 ||
    profile.location.lat > 90 ||
    profile.location.lon < -180 ||
    profile.location.lon > 180
  ) {
    return "Koordinat lokasi cuaca tidak valid.";
  }
  return null;
}

export function validateGuestEmailLink(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return "Masukkan alamat email terlebih dahulu.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "Format email belum sesuai.";
  }
  return null;
}
