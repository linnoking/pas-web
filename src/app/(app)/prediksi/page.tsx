import type { Metadata } from "next";
import AppPlaceholder from "@/components/shell/AppPlaceholder";

export const metadata: Metadata = {
  title: "Prediksi — PAS",
  description: "Atur mode risiko dan lihat faktor rekomendasi produksi.",
};

export default function PrediksiPage() {
  return (
    <AppPlaceholder
      icon="bulb"
      title="Prediksi"
      description="Atur mode hemat, seimbang, atau aman, lalu lihat faktor yang membentuk rekomendasi."
      note="Rekomendasi asli menunggu endpoint dan kontrak model dari LOM-17. Angka rekomendasi di Beranda masih data demo, bukan model ML."
    />
  );
}
