import type { Metadata } from "next";
import AppShell from "@/components/shell/AppShell";
import BerandaDashboard from "@/components/beranda/BerandaDashboard";
import { buildBerandaData } from "@/components/beranda/beranda-data";
import "@/components/shell/shell.css";
import "@/components/beranda/beranda.css";

export const metadata: Metadata = {
  title: "Demo Warung Bu Sari - PAS",
  description:
    "Mode coba demo PAS tanpa login dengan data contoh Warung Bu Sari.",
};

export default function DemoPage() {
  const data = buildBerandaData();

  return (
    <AppShell>
      <BerandaDashboard data={data} />
    </AppShell>
  );
}
