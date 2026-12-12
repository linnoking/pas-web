import type { Metadata } from "next";
import ComingSoon from "@/components/shell/ComingSoon";

export const metadata: Metadata = {
  title: "Upload nota — PAS",
  description: "Unggah dan periksa nota untuk mencatat order.",
};

export default function NotaPage() {
  return (
    <ComingSoon
      icon="receipt"
      visual="nota"
      eyebrow="Usaha · Nota"
      title="Dari foto nota jadi catatan order."
      description="Unggah foto nota, periksa hasil bacanya, lalu simpan sebagai order. Lebih cepat daripada mengetik ulang."
      highlights={[
        "Foto nota terbaca otomatis",
        "Kamu tetap memeriksa sebelum simpan",
        "Riwayat order tersusun rapi",
      ]}
      note="Alur unggah nota masih rancangan. Belum ada foto yang diproses atau disimpan."
      secondaryHref="/usaha"
      secondaryLabel="Buka Usaha"
    />
  );
}
