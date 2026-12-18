import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import OnboardingFlow from "@/components/onboarding/OnboardingFlow";
import { getAuthenticatedContext, getPrimaryBusiness } from "@/lib/data/context";
import "@/components/onboarding/onboarding.css";

export const metadata: Metadata = {
  title: "Profil usaha - PAS",
  description:
    "Isi nama, kategori, lokasi, dan jam buka usaha supaya saran produksi PAS lebih pas.",
};

async function OnboardingContent() {
  await connection();
  const ctx = await getAuthenticatedContext();
  if (ctx) {
    const { business } = await getPrimaryBusiness(ctx.supabase);
    if (business) {
      redirect("/beranda");
    }
  }

  return (
    <>
      <header className="onb-top">
        <Link href="/" className="onb-brand" aria-label="PAS - halaman utama">
          PAS
        </Link>
        <span className="onb-top-note">
          {ctx ? "Akun saya" : "Mode demo"}
        </span>
      </header>
      <OnboardingFlow isAuthenticated={Boolean(ctx)} />
    </>
  );
}

export default function OnboardingPage() {
  return (
    <main className="onb">
      <Suspense
        fallback={
          <div className="onb-card" aria-busy="true" aria-label="Memuat onboarding">
            <p className="onb-eyebrow">Profil usaha</p>
            <p className="onb-lede">Menyiapkan formulir profil usaha...</p>
          </div>
        }
      >
        <OnboardingContent />
      </Suspense>
    </main>
  );
}
