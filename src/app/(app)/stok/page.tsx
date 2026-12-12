import type { Metadata } from "next";
import AppPlaceholder from "@/components/shell/AppPlaceholder";

export const metadata: Metadata = {
  title: "Stok — PAS",
  description: "Catat stok harian dan sisa tutup warung.",
};

export default function StokPage() {
  return (
    <AppPlaceholder
      icon="store"
      title="Stok"
      description="Catat stok awal, sisa tutup, dan bahan terbuang dalam satu tempat."
      note="Pencatatan stok akan tersambung ke API rekomendasi. Angka stok di Beranda masih data demo."
    />
  );
}
