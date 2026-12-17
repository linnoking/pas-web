import Link from "next/link";
import { Icon } from "@/components/icons";

export default function DemoBanner() {
  return (
    <div className="pas-demo-banner" role="note">
      <span className="pas-demo-badge">Mode demo</span>
      <p>
        Kamu sedang mencoba akun contoh <strong>Warung Bu Sari</strong>. Tidak
        ada data asli yang diubah.
      </p>
      <Link href="/login" className="pas-demo-link">
        Mulai usaha saya
        <Icon name="arrow-right" size={16} />
      </Link>
    </div>
  );
}
