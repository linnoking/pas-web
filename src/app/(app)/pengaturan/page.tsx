import type { Metadata } from "next";
import AppPlaceholder from "@/components/shell/AppPlaceholder";

export const metadata: Metadata = {
  title: "Pengaturan — PAS",
  description: "Profil usaha, mode prediksi, dan daftar produk.",
};

export default function PengaturanPage() {
  return (
    <AppPlaceholder
      icon="settings"
      title="Pengaturan"
      description="Profil usaha, mode prediksi default, dan daftar produk akan diatur dari halaman ini."
      note="Belum ada autentikasi atau penyimpanan pengaturan. Shell ini masih memakai akun demo Warung Bu Sari."
    />
  );
}
