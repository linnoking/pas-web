"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import "@/components/onboarding/onboarding.css";

export default function OnboardingError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="onb">
      <header className="onb-top">
        <Link href="/" className="onb-brand" aria-label="PAS — halaman utama">
          PAS
        </Link>
        <span className="onb-top-note">Mode demo</span>
      </header>

      <section className="onb-card onb-done" role="alert">
        <span className="onb-done-icon is-error">
          <Icon name="alert" size={32} />
        </span>
        <h1>Ups, data belum bisa dimuat.</h1>
        <p>Data terakhir masih tersimpan. Coba buka lagi formulir profilnya.</p>
        <div className="onb-actions">
          <button
            type="button"
            className="onb-btn onb-btn--primary"
            onClick={reset}
          >
            <Icon name="refresh" size={16} />
            Coba lagi
          </button>
          <Link href="/beranda" className="onb-btn onb-btn--ghost">
            Kembali ke Beranda
          </Link>
        </div>
        <p className="onb-note">
          Profil hanya disimpan di perangkat ini selama mode demo. Tidak ada
          data yang hilang dari server.
        </p>
      </section>
    </main>
  );
}
