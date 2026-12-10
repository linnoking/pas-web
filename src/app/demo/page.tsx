import type { Metadata } from "next";
import DemoWorkspace from "@/components/demo/DemoWorkspace";
import {
  DEMO_ANCHOR_DATE,
  getWarungBuSariDemo,
} from "@/lib/demo/warung-bu-sari";

export const metadata: Metadata = {
  title: "Demo Warung Bu Sari - PAS",
  description:
    "Mode coba demo PAS tanpa login dengan dataset contoh 180 hari Warung Bu Sari.",
};

export default function DemoPage() {
  const initialData = getWarungBuSariDemo(DEMO_ANCHOR_DATE);
  return <DemoWorkspace initialData={initialData} />;
}
