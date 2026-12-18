import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import BerandaDashboard from "@/components/beranda/BerandaDashboard";
import { loadDashboardData } from "@/lib/dashboard";
import { getAuthenticatedContext, getPrimaryBusiness } from "@/lib/data/context";
import "@/components/beranda/beranda.css";

export const metadata: Metadata = {
  title: "Beranda - PAS",
  description: "Rencana produksi besok dan ringkasan warung hari ini.",
};

async function BerandaContent() {
  await connection();
  const ctx = await getAuthenticatedContext();
  if (ctx) {
    const { business } = await getPrimaryBusiness(ctx.supabase);
    if (!business) {
      redirect("/onboarding");
    }
  }
  const data = await loadDashboardData();
  return <BerandaDashboard data={data} />;
}

function BerandaSkeleton() {
  return (
    <div className="p-6 space-y-4" aria-busy="true" aria-label="Memuat beranda">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-black/5" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-28 animate-pulse rounded-2xl bg-black/5" />
        <div className="h-28 animate-pulse rounded-2xl bg-black/5" />
        <div className="h-28 animate-pulse rounded-2xl bg-black/5" />
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-black/5" />
    </div>
  );
}

export default function BerandaPage() {
  return (
    <Suspense fallback={<BerandaSkeleton />}>
      <BerandaContent />
    </Suspense>
  );
}
