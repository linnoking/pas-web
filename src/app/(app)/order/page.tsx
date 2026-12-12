import type { Metadata } from "next";
import ComingSoon from "@/components/shell/ComingSoon";

export const metadata: Metadata = {
  title: "Order — PAS",
  description: "Daftar order dan pre-order Warung Bu Sari.",
};

export default function OrderPage() {
  return (
    <ComingSoon
      icon="bag"
      visual="order"
      eyebrow="Order"
      title="Semua pesanan, satu tempat."
      description="Lihat order baru, pre-order, dan pesanan yang sudah selesai. Statusnya jelas supaya tidak ada yang terlewat."
      highlights={[
        "Pesanan baru dan pre-order terpisah",
        "Status tiap pesanan terlihat",
        "Cari pesanan lama dengan cepat",
      ]}
      note="Daftar order masih rancangan. Belum ada pesanan yang tersimpan di halaman ini."
    />
  );
}
