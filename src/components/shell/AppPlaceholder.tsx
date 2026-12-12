import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";

export default function AppPlaceholder({
  title,
  description,
  note,
  icon,
}: {
  title: string;
  description: string;
  note?: string;
  icon: IconName;
}) {
  return (
    <section className="pas-placeholder">
      <span className="pas-placeholder-icon">
        <Icon name={icon} size={32} />
      </span>
      <p className="pas-placeholder-eyebrow">Segera hadir</p>
      <h1>{title}</h1>
      <p className="pas-placeholder-desc">{description}</p>
      {note ? <p className="pas-placeholder-note">{note}</p> : null}
      <div className="pas-placeholder-actions">
        <Link href="/beranda" className="pas-btn pas-btn--primary">
          Kembali ke beranda
        </Link>
      </div>
    </section>
  );
}
