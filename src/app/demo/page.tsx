import type { Metadata } from "next";
import AppShell from "@/components/shell/AppShell";
import DemoV2Dashboard from "@/components/demo/DemoV2Dashboard";
import { buildBerandaData } from "@/components/demo/demo-v2-data";
import "@/components/shell/shell.css";
import "@/components/demo/demo-v2.css";

export const metadata: Metadata = {
  title: "Demo Warung Bu Sari - PAS",
  description:
    "Mode coba demo PAS tanpa login dengan data contoh Warung Bu Sari.",
};

export default function DemoPage() {
  const data = buildBerandaData();

  return (
    <AppShell>
      <DemoV2Dashboard data={data} />
    </AppShell>
  );
}
