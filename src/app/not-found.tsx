import type { Metadata } from "next";
import Link from "next/link";
import "./not-found.css";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan — PAS",
  description: "Halaman yang kamu cari tidak tersedia.",
};

export default function NotFound() {
  return (
    <main className="pas-404">
      <div className="pas-404-card">
        <p className="pas-404-brand">PAS</p>
        <p className="pas-404-code">404</p>
        <h1>Halaman ini belum ada.</h1>
        <p className="pas-404-text">
          Mungkin tautannya berubah atau sudah dipindahkan. Kembali ke halaman
          utama untuk mulai lagi.
        </p>
        <div className="pas-404-actions">
          <Link href="/" className="pas-404-btn is-primary">
            Halaman utama
          </Link>
          <Link href="/beranda" className="pas-404-btn">
            Buka Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
