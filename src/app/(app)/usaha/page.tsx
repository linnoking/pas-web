import type { Metadata } from "next";
import HubPage from "@/components/shell/HubPage";

export const metadata: Metadata = {
  title: "Usaha — PAS",
  description: "Profil usaha, menu, stok, nota, dan pengaturan Warung Bu Sari.",
};

export default function UsahaPage() {
  return (
    <HubPage
      eyebrow="Usaha"
      title="Atur usaha kamu"
      description="Semua yang berkaitan dengan usaha: profil, menu, stok, dan nota yang dipakai PAS."
      cards={[
        {
          href: "/onboarding",
          icon: "user",
          title: "Profil usaha",
          description:
            "Nama, kategori, lokasi, dan jam buka yang dipakai PAS untuk menyusun saran.",
        },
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
            "Catat stok awal, sisa fisik, dan bahan terbuang. Status layak jual dihitung otomatis.",
        },
        {
          href: "/nota",
          icon: "receipt",
          title: "Nota",
          description:
            "Tulis isi nota secara manual, lampirkan foto sebagai pratinjau, lalu tandai sudah dicatat.",
        },
      ]}
      note="Profil dan menu bisa diubah dari halaman ini. Saat ini shell memakai akun demo Warung Bu Sari tanpa autentikasi, jadi perubahan belum tersimpan di server."
    />
  );
}
