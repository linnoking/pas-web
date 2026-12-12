import type { Metadata } from "next";
import ComingSoon from "@/components/shell/ComingSoon";

export const metadata: Metadata = {
  title: "Stok — PAS",
  description: "Catat stok harian dan sisa tutup warung.",
};

export default function StokPage() {
  return (
    <ComingSoon
      icon="store"
      visual="stok"
      eyebrow="Usaha · Stok"
      title="Stok yang rapi, sisa yang jelas."
      description="Catat stok awal, sisa tutup warung, dan bahan terbuang. PAS memakai catatan ini supaya saran produksi tidak menumpuk."
      highlights={[
        "Stok awal dan sisa dalam satu layar",
        "Tandai bahan yang terbuang",
        "Lihat stok yang mendekati batas jual",
      ]}
      note="Halaman ini masih rancangan. Belum ada stok yang tersimpan; angka stok di Beranda masih contoh."
      secondaryHref="/usaha"
      secondaryLabel="Buka Usaha"
    />
  );
}
