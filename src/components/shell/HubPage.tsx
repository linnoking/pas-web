import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";

export type HubCard = {
  href: string;
  icon: IconName;
  title: string;
  description: string;
  tag?: string;
};

export default function HubPage({
  eyebrow,
  title,
  description,
  cards,
  note,
}: {
  eyebrow: string;
  title: string;
  description: string;
  cards: HubCard[];
  note?: string;
}) {
  return (
    <section className="pas-hub">
      <header className="pas-hub-head">
        <p className="pas-hub-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="pas-hub-desc">{description}</p>
      </header>

      <div className="pas-hub-grid">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className="pas-hub-card">
            <span className="pas-hub-icon">
              <Icon name={card.icon} size={20} />
            </span>
            <span className="pas-hub-copy">
              <span className="pas-hub-title">
                {card.title}
                {card.tag ? <span className="pas-hub-tag">{card.tag}</span> : null}
              </span>
              <span className="pas-hub-text">{card.description}</span>
            </span>
            <Icon name="chevron-right" size={16} className="pas-hub-arrow" />
          </Link>
        ))}
      </div>

      {note ? <p className="pas-hub-note">{note}</p> : null}
    </section>
  );
}
