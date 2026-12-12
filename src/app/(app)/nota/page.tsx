import type { Metadata } from "next";
import AppPlaceholder from "@/components/shell/AppPlaceholder";

export const metadata: Metadata = {
  title: "Upload nota — PAS",
  description: "Unggah dan review nota untuk mencatat order.",
};

export default function NotaPage() {
  return (
    <AppPlaceholder
      icon="receipt"
      title="Upload nota"
      description="Unggah foto nota, review hasil baca, lalu simpan sebagai order."
      note="Alur OCR dan penyimpanan order belum terhubung ke backend. Halaman ini disiapkan untuk tahap berikutnya."
    />
  );
}
