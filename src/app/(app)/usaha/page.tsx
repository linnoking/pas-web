import type { Metadata } from "next";
import UsahaWorkspace from "@/components/usaha/UsahaWorkspace";
import "@/components/usaha/usaha.css";

export const metadata: Metadata = {
  title: "Usaha - PAS",
  description:
    "Profil usaha, daftar menu, biaya per satuan, lokasi cuaca, dan akun.",
};

export default function UsahaPage() {
  return <UsahaWorkspace />;
}
