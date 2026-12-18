import type { Metadata } from "next";
import DemoWorkspace from "@/components/demo/DemoWorkspace";
import { getWarungBuSariDemo } from "@/lib/demo/warung-bu-sari";

export const metadata: Metadata = {
  title: "Demo Warung Bu Sari - PAS",
  description:
    "Simulasi interaktif PAS tanpa login dengan data contoh 180 hari Warung Bu Sari.",
};

export default function DemoPage() {
  const initialData = getWarungBuSariDemo(undefined, "cerah");
  return <DemoWorkspace initialData={initialData} />;
}
