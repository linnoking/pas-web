import type { Metadata } from "next";
import LaporanUsaha from "@/components/laporan/LaporanUsaha";

export const metadata: Metadata = {
  title: "Laporan usaha · PAS",
  description:
    "Lihat omzet, porsi terjual, sisa produksi, menu terlaris, dan atur target periode.",
};

export default function LaporanPage() {
  return <LaporanUsaha />;
}
