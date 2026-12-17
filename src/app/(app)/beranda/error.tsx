"use client";

import { Icon } from "@/components/icons";

export default function BerandaError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <section className="v2-card v2-data-notice" role="alert">
      <Icon name="alert" size={20} />
      <div>
        <h1>Beranda belum bisa dimuat.</h1>
        <p>Periksa koneksi, lalu coba muat ulang data.</p>
        <button
          type="button"
          className="pas-btn pas-btn--primary"
          onClick={retry}
        >
          Coba lagi
        </button>
      </div>
    </section>
  );
}
