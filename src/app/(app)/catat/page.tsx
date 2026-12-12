import type { Metadata } from "next";
import CatatHarian from "@/components/catat/CatatHarian";

export const metadata: Metadata = {
  title: "Catat hari ini — PAS",
  description:
    "Catat produksi, porsi terjual, dan sisa hari ini untuk semua menu aktif.",
};

export default function CatatPage() {
  return <CatatHarian />;
}
