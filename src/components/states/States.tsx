"use client";

import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return <span className={cn("pas-skeleton", className)} aria-hidden="true" />;
}

export function LoadingState({
  rows = 3,
  label = "Memuat data terakhir",
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <section
      className="pas-state pas-state--loading"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="pas-visually-hidden">{label}</span>
      <div className="pas-skeleton-grid">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="pas-skeleton-card">
            <Skeleton className="is-eyebrow" />
            <Skeleton className="is-title" />
            <Skeleton className="is-line" />
            <Skeleton className="is-line is-short" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function EmptyState({
  icon = "calendar",
  title = "Kita mulai pelan-pelan. Catat beberapa hari dulu. PAS akan mulai melihat pola usahamu.",
  body,
  actionHref = "/catat",
  actionLabel = "Catat hari ini",
}: {
  icon?: IconName;
  title?: string;
  body?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <section className="pas-state">
      <span className="pas-state-icon">
        <Icon name={icon} size={32} />
      </span>
      <h1 className="pas-state-title">{title}</h1>
      {body ? <p className="pas-state-body">{body}</p> : null}
      <div className="pas-state-actions">
        <Link href={actionHref} className="pas-btn pas-btn--primary">
          <Icon name="plus" size={16} />
          {actionLabel}
        </Link>
      </div>
    </section>
  );
}

export function ErrorState({
  onRetry,
  eyebrow = "Koneksi terputus",
  title = "Ups, data belum bisa dimuat.",
  body = "Data terakhir masih tersimpan.",
  retryLabel = "Coba lagi",
}: {
  onRetry?: () => void;
  eyebrow?: string;
  title?: string;
  body?: string;
  retryLabel?: string;
}) {
  return (
    <section className="pas-state" role="alert">
      <span className="pas-state-icon is-error">
        <Icon name="alert" size={32} />
      </span>
      <p className="pas-state-eyebrow">{eyebrow}</p>
      <h1 className="pas-state-title">{title}</h1>
      <p className="pas-state-body">{body}</p>
      {onRetry ? (
        <div className="pas-state-actions">
          <button
            type="button"
            className="pas-btn pas-btn--primary"
            onClick={onRetry}
          >
            <Icon name="refresh" size={16} />
            {retryLabel}
          </button>
        </div>
      ) : null}
    </section>
  );
}
