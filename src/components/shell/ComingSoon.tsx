import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import "./coming-soon.css";

type Visual = "stok" | "nota" | "order" | "prediksi" | "laporan";

export default function ComingSoon({
  icon,
  visual,
  eyebrow,
  title,
  description,
  highlights,
  note,
  secondaryHref,
  secondaryLabel,
}: {
  icon: IconName;
  visual: Visual;
  eyebrow: string;
  title: string;
  description: string;
  highlights: string[];
  note?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <section className="pas-soon">
      <div className="pas-soon-copy">
        <p className="pas-soon-eyebrow">{eyebrow}</p>
        <p className="pas-soon-badge">
          <Icon name="clock" size={16} />
          Segera hadir
        </p>
        <h1>{title}</h1>
        <p className="pas-soon-desc">{description}</p>

        <ul className="pas-soon-points">
          {highlights.map((point) => (
            <li key={point}>
              <span className="pas-soon-check" aria-hidden="true">
                <Icon name="check" size={16} />
              </span>
              {point}
            </li>
          ))}
        </ul>

        {note ? (
          <p className="pas-soon-note">
            <Icon name="info" size={16} />
            <span>{note}</span>
          </p>
        ) : null}

        <div className="pas-soon-actions">
          <Link href="/beranda" className="pas-btn pas-btn--primary">
            <Icon name="home" size={16} />
            Kembali ke beranda
          </Link>
          {secondaryHref && secondaryLabel ? (
            <Link href={secondaryHref} className="pas-btn pas-btn--ghost">
              {secondaryLabel}
              <Icon name="arrow-right" size={16} />
            </Link>
          ) : null}
        </div>
      </div>

      <div className="pas-soon-visual" aria-hidden="true">
        <span className="pas-soon-mobile-badge">
          <Icon name="clock" size={16} />
          Segera hadir
        </span>
        <span className="pas-soon-blob" />
        <div className="pas-soon-board">
          <div className="pas-soon-board-top">
            <span className="pas-soon-board-icon">
              <Icon name={icon} size={20} />
            </span>
            <span className="pas-soon-board-title">
              {visual === "stok"
                ? "Stok hari ini"
                : visual === "nota"
                  ? "Periksa nota"
                  : visual === "order"
                    ? "Pesanan masuk"
                    : visual === "prediksi"
                      ? "Saran produksi"
                      : "Laporan minggu ini"}
            </span>
            <span className="pas-soon-board-dots">
              <i />
              <i />
              <i />
            </span>
          </div>

          <Preview visual={visual} />

          <span className="pas-soon-stamp">Pratinjau desain</span>
        </div>
        <span className="pas-soon-caption">
          <Icon name="edit" size={16} />
          Tampilan masih bisa berubah
        </span>
      </div>
    </section>
  );
}

function Preview({ visual }: { visual: Visual }) {
  if (visual === "nota") {
    return (
      <div className="pas-soon-receipt">
        <span className="pas-soon-scan" />
        <div className="pas-soon-receipt-head">
          <strong>NOTA WARUNG</strong>
          <span>Contoh</span>
        </div>
        <i className="pas-soon-rule" />
        <div className="pas-soon-receipt-row">
          <span>Nasi goreng</span>
          <span>2×</span>
        </div>
        <div className="pas-soon-receipt-row">
          <span>Es teh</span>
          <span>2×</span>
        </div>
        <div className="pas-soon-receipt-row">
          <span>Ayam geprek</span>
          <span>1×</span>
        </div>
        <i className="pas-soon-rule" />
        <div className="pas-soon-receipt-row is-total">
          <span>Total</span>
          <span>•••</span>
        </div>
        <span className="pas-soon-read">
          <Icon name="check" size={16} />
          Terbaca
        </span>
      </div>
    );
  }

  if (visual === "order") {
    return (
      <div className="pas-soon-orders">
        <div className="pas-soon-tabs">
          <span className="is-active">Semua</span>
          <span>Pre-order</span>
        </div>
        {[
          ["A", "Meja 3", "Baru", "is-new"],
          ["B", "Bungkus", "Disiapkan", "is-prep"],
          ["C", "Pre-order", "Selesai", "is-done"],
        ].map(([initial, label, status, tone]) => (
          <div className="pas-soon-order-row" key={label}>
            <span className="pas-soon-order-avatar">{initial}</span>
            <span className="pas-soon-order-main">
              <strong>{label}</strong>
              <i />
            </span>
            <span className={`pas-soon-order-status ${tone}`}>{status}</span>
          </div>
        ))}
      </div>
    );
  }

  if (visual === "prediksi") {
    return (
      <div className="pas-soon-predict">
        <div className="pas-soon-modes">
          <span>Hemat</span>
          <span className="is-active">Seimbang</span>
          <span>Aman</span>
        </div>
        <div className="pas-soon-chart">
          {[34, 52, 40, 68, 58, 80, 46].map((height, index) => (
            <i
              key={index}
              style={{ height: `${height}%` }}
              className={index === 5 ? "is-today" : undefined}
            />
          ))}
        </div>
        <div className="pas-soon-chart-foot">
          <span>Sen</span>
          <span>Sel</span>
          <span>Rab</span>
          <span>Kam</span>
          <span>Jum</span>
          <span>Sab</span>
          <span>Min</span>
        </div>
        <div className="pas-soon-predict-note">
          <Icon name="bulb" size={16} />
          <div>
            <strong>Saran untuk besok</strong>
            <i />
          </div>
        </div>
      </div>
    );
  }

  if (visual === "laporan") {
    return (
      <div className="pas-soon-report">
        <div className="pas-soon-report-head">
          <span>Ringkasan</span>
          <span className="pas-soon-chip">Minggu ini</span>
        </div>
        <div className="pas-soon-report-grid">
          <div>
            <span>Omzet</span>
            <strong>•••</strong>
          </div>
          <div>
            <span>Terjual</span>
            <strong>•••</strong>
          </div>
          <div>
            <span>Sisa</span>
            <strong>•••</strong>
          </div>
        </div>
        <div className="pas-soon-report-bars">
          {[46, 62, 54, 78, 88, 70].map((height, index) => (
            <i key={index} style={{ height: `${height}%` }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="pas-soon-stock">
      {[
        ["Ayam Geprek", 72, "is-good"],
        ["Nasi Goreng", 45, "is-mid"],
        ["Es Teh", 28, "is-low"],
      ].map(([name, width, tone]) => (
        <div className="pas-soon-stock-row" key={name}>
          <span className={`pas-soon-stock-dot ${tone}`} />
          <span className="pas-soon-stock-name">{name}</span>
          <span className="pas-soon-stock-bar">
            <i style={{ width: `${width}%` }} />
          </span>
        </div>
      ))}
      <div className="pas-soon-stock-foot">
        <span>Stok awal</span>
        <span>Sisa</span>
        <span>Terbuang</span>
      </div>
      <div className="pas-soon-stock-callout">
        <Icon name="store" size={16} />
        <span>Semua stok dalam satu catatan</span>
      </div>
    </div>
  );
}
