import type { Metadata } from "next";
import AppPlaceholder from "@/components/shell/AppPlaceholder";

export const metadata: Metadata = {
  title: "Laporan — PAS",
  description: "Evaluasi omzet, order, dan sisa produksi.",
};

export default function LaporanPage() {
  return (
    <AppPlaceholder
      icon="chart"
      title="Laporan"
      description="Laporan harian dan mingguan akan merangkum omzet, order, menu terlaris, dan sisa produksi."
      note="Data laporan masih berupa contoh di Beranda. Ekspor dan filter akan menyusul bersama integrasi API."
    />
  );
}
