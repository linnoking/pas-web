import type { Metadata } from "next";
import { EmptyState } from "@/components/states/States";

export const metadata: Metadata = {
  title: "Catat hari ini — PAS",
  description:
    "Catat produksi, porsi terjual, dan sisa hari ini dalam satu layar.",
};

export default function CatatPage() {
  return (
    <EmptyState
      icon="edit"
      title="Kita mulai pelan-pelan. Catat beberapa hari dulu. PAS akan mulai melihat pola usahamu."
      body="Formulir catat harian sedang disiapkan. Sementara itu, rencana hari ini bisa kamu lihat di Beranda."
      actionHref="/beranda"
      actionLabel="Lihat Beranda"
    />
  );
}
