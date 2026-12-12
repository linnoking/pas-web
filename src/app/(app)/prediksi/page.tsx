import type { Metadata } from "next";
import ComingSoon from "@/components/shell/ComingSoon";

export const metadata: Metadata = {
  title: "Prediksi — PAS",
  description: "Atur mode risiko dan lihat alasan di balik saran produksi.",
};

export default function PrediksiPage() {
  return (
    <ComingSoon
      icon="bulb"
      visual="prediksi"
      eyebrow="Hasil · Prediksi"
      title="Saran produksi yang bisa kamu atur."
      description="Pilih mode hemat, seimbang, atau aman. PAS menunjukkan alasan di balik sarannya, jadi kamu tetap yang memutuskan."
      highlights={[
        "Tiga mode sesuai selera risiko",
        "Alasan di balik setiap saran",
        "Bisa dibandingkan dengan hasil kemarin",
      ]}
      note="Saran produksi asli belum aktif. Angka di Beranda masih contoh, bukan hasil hitungan PAS."
      secondaryHref="/hasil"
      secondaryLabel="Lihat Hasil"
    />
  );
}
