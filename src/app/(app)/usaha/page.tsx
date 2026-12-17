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
          href: "/usaha/menu",
          icon: "menu",
          title: "Menu",
          description:
            "Atur harga, modal, masa jual, dan kapasitas tiap menu yang dijual.",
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
      note="Daftar menu bisa diubah di halaman Menu. Saat ini shell memakai akun demo Warung Bu Sari tanpa autentikasi, jadi perubahan belum tersimpan di server."
    />
  );
}
