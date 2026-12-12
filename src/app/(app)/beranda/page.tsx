import type { Metadata } from "next";
import BerandaDashboard from "@/components/beranda/BerandaDashboard";
import { loadDashboardData } from "@/lib/dashboard";
import "@/components/beranda/beranda.css";

export const metadata: Metadata = {
  title: "Beranda — PAS",
  description: "Rencana produksi besok dan ringkasan warung hari ini.",
};

export default async function BerandaPage() {
  const data = await loadDashboardData();

  return <BerandaDashboard data={data} />;
}
