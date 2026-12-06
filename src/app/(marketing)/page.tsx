import type { Metadata } from "next";
import Link from "next/link";
import FallbackJar from "@/components/landing/FallbackJar";
import LandingExperience from "@/components/landing/LandingExperience";
import Marquee from "@/components/landing/Marquee";
import ScenarioPicker from "@/components/landing/ScenarioPicker";
import "./landing.css";

export const metadata: Metadata = {
  title: "PAS — Produksi yang pas",
  description:
    "PAS bantu pemilik usaha makanan menentukan berapa yang sebaiknya dibuat hari ini.",
  openGraph: {
    title: "PAS — Produksi yang pas",
    description:
      "PAS bantu pemilik usaha makanan menentukan berapa yang sebaiknya dibuat hari ini.",
    type: "website",
    locale: "id_ID",
    siteName: "PAS",
  },
  twitter: {
    card: "summary",
    title: "PAS — Produksi yang pas",
    description:
      "PAS bantu pemilik usaha makanan menentukan berapa yang sebaiknya dibuat hari ini.",
  },
};

export const viewport = {
  themeColor: "#F5B83D",
};

function Logo() {
  return (
    <span className="logo-lockup">
      <span className="logo-word">PAS</span>
      <svg
        className="logo-swash"
        viewBox="0 0 200 14"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M2 11 C60 3 120 2 198 6 C140 5 70 7 6 13 Z" />
      </svg>
    </span>
  );
}

const steps = [
  "Catat hasil harian",
  "Dapat saran produksi",
  "Bikin yang pas",
];

export default function LandingPage() {
  return (
    <>
      <link
        rel="preload"
        as="fetch"
        href="/models/pas-jar.glb"
        crossOrigin="anonymous"
      />
      <main className="pas intro-pending" id="pas-landing">
      <noscript>
        <style>{`
          #hero.stagefade { opacity: 1 !important; filter: none !important; }
          .intro-pending .intro-fade, .intro-pending .chip-inner { opacity: 1 !important; transform: none !important; }
          .reveal > * { opacity: 1 !important; transform: none !important; filter: none !important; }
          .jar-fallback { display: block !important; }
          .spin-handle, .orbit { display: none !important; }
        `}</style>
      </noscript>
      <LandingExperience />

      <section
        id="hero"
        className="hero stagefade"
        aria-labelledby="hero-title"
      >
        <nav className="hero-nav intro-fade" aria-label="Utama">
          <Link className="logo-link" href="/" aria-label="PAS — beranda">
            <Logo />
          </Link>
          <div className="nav-center">
            <a className="nav-pill nav-pill--cream pill-cream" href="#s2">
              Cara kerja
            </a>
            <a className="nav-pill nav-pill--dark pill-ink" href="/demo">
              Coba demo
            </a>
          </div>
          <a
            className="nav-pill nav-pill--cream nav-login pill-cream"
            href="/login"
          >
            Masuk
          </a>
        </nav>

        <div className="hero-copy">
          <h1 id="hero-title" className="intro-fade">
            <span>
              Masak <span className="accent">secukupnya</span>.
            </span>
            <span>
              Jual lebih <span className="accent">banyak</span>.
            </span>
          </h1>
          <p className="hero-sub intro-fade">
            PAS bantu kamu menentukan berapa yang sebaiknya dibuat hari ini.
          </p>
          <div className="hero-cta intro-fade">
            <a className="pill-btn pill-ink" href="/login">
              Mulai usaha saya
            </a>
            <a className="pill-btn pill-cream" href="/demo">
              Coba demo
            </a>
          </div>
        </div>

        <div className="hero-steps intro-fade">
          <ol className="steps" aria-label="Tiga langkah memakai PAS">
            {steps.map((step, index) => (
              <li key={step}>
                <span className="step-num" aria-hidden="true">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="prop prop-c1" aria-hidden="true" />
        <div className="prop prop-c2" aria-hidden="true" />
        <div className="prop prop-c3" aria-hidden="true" />
        <div className="prop prop-c4" aria-hidden="true" />

        <div className="chip chip-c1">
          <div className="chip-inner">
            <span aria-hidden="true">🌧️</span>
            <span>Kemungkinan hujan sore</span>
          </div>
        </div>
        <div className="chip chip-c2">
          <div className="chip-inner">
            <strong className="pos">+4</strong>
            <span>Rabu biasanya lebih ramai</span>
          </div>
        </div>
        <div className="chip chip-c3">
          <div className="chip-inner">
            <strong>Rp142K</strong>
            <span>biaya terselamatkan</span>
            <span className="chip-example">contoh</span>
          </div>
        </div>

        <div className="orbit intro-fade" aria-hidden="true">
          <svg viewBox="0 0 900 130" preserveAspectRatio="none">
            <ellipse cx="450" cy="65" rx="447" ry="62" />
          </svg>
        </div>

        <button
          type="button"
          className="spin-handle intro-fade"
          id="spin-handle"
          aria-label="Putar produk"
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M7.5 5.5 3 10l4.5 4.5zM12.5 5.5 17 10l-4.5 4.5z" />
          </svg>
        </button>

        <FallbackJar />
      </section>

      <section id="s2" className="panel panel-s2" aria-labelledby="s2-title">
        <Marquee />
        <div className="copy copy-s2 reveal">
          <h2 id="s2-title">
            <span>Satu angka.</span>
            <span>Satu alasan.</span>
            <span>Paham dalam 10 detik.</span>
          </h2>
          <p>
            PAS menghitung berapa porsi yang sebaiknya dibuat dari pola
            penjualan, sisa kemarin, dan cuaca. Lalu menjelaskan alasannya
            dengan bahasa sederhana.
          </p>
          <div className="today-card">
            <span className="today-label">Hari ini sebaiknya bikin</span>
            <span className="today-value">
              <strong>86</strong>
              <span>porsi menu andalanmu</span>
            </span>
          </div>
          <p className="fine-print today-note">
            Contoh: bikin 86, terjual 79, sisa 7.
          </p>
          <a className="pill-btn pill-ink" href="/demo">
            Lihat contoh
          </a>
        </div>
      </section>

      <section id="s3" className="panel panel-s3" aria-labelledby="s3-title">
        <div className="copy copy-s3 reveal">
          <h2 id="s3-title">
            <span>Hujan besok?</span>
            <span>Lihat dulu</span>
            <span>dampaknya.</span>
          </h2>
          <p>
            Coba cerah, hujan ringan, atau hujan deras. Jumlah produksi
            berubah langsung, tanpa mengubah catatan usahamu.
          </p>
          <ScenarioPicker />
        </div>

        <div className="wave" aria-hidden="true">
          <svg viewBox="0 0 1440 300" preserveAspectRatio="none">
            <path d="M-80 150 C 140 60, 330 40, 560 110 S 980 250, 1180 170 S 1420 40, 1540 80" />
          </svg>
        </div>
      </section>

      <section id="s4" className="panel panel-s4" aria-labelledby="s4-title">
        <div className="copy copy-s4 reveal">
          <h2 id="s4-title">
            <span>Makin pas</span>
            <span>tiap hari.</span>
          </h2>
          <p>
            Catat hasil hari ini kurang dari satu menit. PAS belajar dari
            catatanmu, jadi saran besok makin dekat dengan kenyataan usahamu.
            Sisa makanan dimulai dari keputusan produksi. PAS membantu
            memutuskannya lebih pas.
          </p>

          <div className="metrics" role="list" aria-label="Contoh hasil usaha">
            <div className="metric" role="listitem">
              <strong>18%</strong>
              <span>lebih sedikit sisa</span>
            </div>
            <div className="metric" role="listitem">
              <strong>Rp142K</strong>
              <span>biaya terselamatkan</span>
            </div>
            <div className="metric" role="listitem">
              <strong>92%</strong>
              <span>hari sesuai saran PAS</span>
            </div>
          </div>
          <p className="fine-print metrics-note">
            Contoh dari akun demo Warung Bu Sari.
          </p>

          <div className="hero-cta closing-cta">
            <a className="pill-btn pill-ink" href="/login">
              Mulai usaha saya
            </a>
            <a className="pill-btn pill-cream" href="/demo">
              Coba demo
            </a>
          </div>
        </div>

        <p className="footer-note">PAS — Produksi yang pas.</p>
      </section>
      </main>
    </>
  );
}

