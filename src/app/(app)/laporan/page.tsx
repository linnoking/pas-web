import type { Metadata } from "next";
import ComingSoon from "@/components/shell/ComingSoon";

export const metadata: Metadata = {
  title: "Laporan — PAS",
  description: "Evaluasi omzet, order, dan sisa produksi.",
};

export default function LaporanPage() {
  return (
    <ComingSoon
      icon="chart"
      visual="laporan"
      eyebrow="Hasil · Laporan"
      title="Lihat pola, bukan cuma angka."
      description="Rangkuman omzet, menu terlaris, dan sisa produksi untuk harian dan mingguan. Cepat dibaca, mudah dibandingkan."
      highlights={[
        "Ringkasan harian dan mingguan",
        "Menu terlaris dan sisa produksi",
        "Perbandingan dengan periode sebelumnya",
      ]}
      note="Laporan masih rancangan. Data di Beranda masih contoh dan belum bisa diekspor."
      secondaryHref="/hasil"
      secondaryLabel="Lihat Hasil"
    />
  );
}
