import type { Metadata } from "next";
import PrediksiProduksi from "@/components/prediksi/PrediksiProduksi";

export const metadata: Metadata = {
  title: "Prediksi produksi · PAS",
  description:
    "Atur bahan pertimbangan dan mode risiko, lalu lihat saran produksi beserta alasannya.",
};

export default function PrediksiPage() {
  return <PrediksiProduksi />;
}
