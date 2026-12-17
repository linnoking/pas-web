import type { Metadata } from "next";
import HubPage from "@/components/shell/HubPage";

export const metadata: Metadata = {
  title: "Usaha - PAS",
  description: "Profil usaha, stok, nota, dan pengaturan Warung Bu Sari.",
};

export default function UsahaPage() {
  return (
    <HubPage
      eyebrow="Usaha"
      title="Atur usaha kamu"
      description="Semua yang berkaitan dengan usaha: profil, stok, nota, dan menu yang dijual."
      cards={[
        {
          href: "/onboarding",
          icon: "user",
          title: "Profil usaha",
          description:
            "Nama, kategori, lokasi, dan jam buka yang dipakai PAS untuk menyusun saran.",
        },
        {
          href: "/stok",
          icon: "store",
          title: "Stok",
          description:
            "Catat stok awal, sisa tutup warung, dan bahan terbuang dalam satu tempat.",
        },
        {
          href: "/nota",
          icon: "receipt",
          title: "Nota",
          description:
            "Unggah foto nota, periksa hasil bacanya, lalu simpan sebagai catatan order.",
        },
      ]}
      note="Daftar menu menyusul. Saat ini shell memakai akun demo Warung Bu Sari tanpa autentikasi, jadi perubahan profil belum tersimpan di server."
    />
  );
}
