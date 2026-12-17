import type { Metadata } from "next";
import StokHarian from "@/components/stok/StokHarian";

export const metadata: Metadata = {
  title: "Stok harian · PAS",
  description:
    "Catat stok awal, produksi, sisa fisik, dan bahan terbuang untuk semua menu aktif.",
};

export default function StokPage() {
  return <StokHarian />;
}
