import type { ReactNode } from "react";
import { Icon } from "@/components/icons";

export default function PageHead({
  eyebrow,
  title,
  lede,
  side,
}: {
  eyebrow: string;
  title: string;
  lede: string;
  side?: ReactNode;
}) {
  return (
    <header className="flow-head">
      <div className="flow-head-main">
        <p className="flow-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="flow-lede">{lede}</p>
      </div>
      {side ? <div className="flow-head-side">{side}</div> : null}
    </header>
  );
}

export function FlowToast({ children }: { children: ReactNode }) {
  return (
    <p className="flow-toast" role="status">
      <Icon name="check" size={16} />
      <span>{children}</span>
    </p>
  );
}
