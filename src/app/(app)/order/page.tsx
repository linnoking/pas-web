import type { Metadata } from "next";
import AppPlaceholder from "@/components/shell/AppPlaceholder";

export const metadata: Metadata = {
  title: "Order — PAS",
  description: "Daftar order dan pre-order Warung Bu Sari.",
};

export default function OrderPage() {
  return (
    <AppPlaceholder
      icon="bag"
      title="Order"
      description="Daftar order, filter tanggal, dan pre-order akan tampil di halaman ini."
      note="Tahap ini fokus di shell dan Beranda. Ringkasan transaksi terbaru sudah bisa dilihat di Beranda."
    />
  );
}
