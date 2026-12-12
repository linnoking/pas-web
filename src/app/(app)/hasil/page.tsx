import type { Metadata } from "next";
import HubPage from "@/components/shell/HubPage";

export const metadata: Metadata = {
  title: "Hasil — PAS",
  description: "Ringkasan hasil usaha: laporan dan prediksi produksi.",
};

export default function HasilPage() {
  return (
    <HubPage
      eyebrow="Hasil"
      title="Lihat apa yang sudah terjadi"
      description="Laporan dan prediksi bantu kamu melihat pola penjualan, sisa produksi, dan rencana berikutnya."
      cards={[
        {
          href: "/laporan",
          icon: "chart",
          title: "Laporan",
          description:
            "Omzet, menu terlaris, dan sisa produksi dalam satu ringkasan harian dan mingguan.",
          tag: "Segera hadir",
        },
        {
          href: "/prediksi",
          icon: "bulb",
          title: "Prediksi",
          description:
            "Atur mode hemat, seimbang, atau aman, lalu lihat faktor yang membentuk saran produksi.",
          tag: "Segera hadir",
        },
        {
          href: "/order",
          icon: "bag",
          title: "Order",
          description:
            "Pesanan baru, pre-order, dan riwayat order dengan status yang jelas.",
          tag: "Segera hadir",
        },
      ]}
      note="Angka contoh dari akun demo Warung Bu Sari ada di Beranda. Halaman ini akan terisi setelah catatan harian terkumpul."
    />
  );
}
