import type { Metadata } from "next";
import HasilUsaha from "@/components/hasil/HasilUsaha";
import "@/components/hasil/hasil.css";

export const metadata: Metadata = {
  title: "Hasil - PAS",
  description:
    "Pemanfaatan sisa tercatat, estimasi biaya terbuang, penjualan harian, dan streak usaha.",
};

export default function HasilPage() {
  return <HasilUsaha />;
}
