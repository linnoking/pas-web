import type { Metadata } from "next";
import Link from "next/link";
import OnboardingFlow from "@/components/onboarding/OnboardingFlow";
import "@/components/onboarding/onboarding.css";

export const metadata: Metadata = {
  title: "Profil usaha — PAS",
  description:
    "Isi nama, kategori, lokasi, dan jam buka usaha supaya saran produksi PAS lebih pas.",
};

export default function OnboardingPage() {
  return (
    <main className="onb">
      <header className="onb-top">
        <Link href="/" className="onb-brand" aria-label="PAS — halaman utama">
          PAS
        </Link>
        <span className="onb-top-note">Mode demo</span>
      </header>
      <OnboardingFlow />
    </main>
  );
}
