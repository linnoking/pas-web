import Link from "next/link";
import { Icon } from "@/components/icons";

export default function AppNotFound() {
  return (
    <section className="pas-state">
      <span className="pas-state-icon">
        <Icon name="search" size={32} />
      </span>
      <p className="pas-state-eyebrow">Halaman tidak ditemukan</p>
      <h1 className="pas-state-title">Halaman ini tidak ada di PAS.</h1>
      <p className="pas-state-body">
        Cek lagi alamatnya, atau kembali ke Beranda untuk melihat rencana hari
        ini.
      </p>
      <div className="pas-state-actions">
        <Link href="/beranda" className="pas-btn pas-btn--primary">
          Kembali ke Beranda
        </Link>
        <Link href="/hasil" className="pas-btn pas-btn--ghost">
          Lihat Hasil
        </Link>
      </div>
    </section>
  );
}
