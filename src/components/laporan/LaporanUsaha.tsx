"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import PageHead, { FlowToast } from "@/components/pages/PageHead";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/menu";
import {
  REPORT_MENU_FILTERS,
  REPORT_PERIODS,
  formatReportNumber,
  getReport,
  type ReportBar,
  type ReportMenuFilter,
  type ReportPeriod,
} from "@/lib/report";
import "./laporan.css";

const DEFAULT_TARGETS: Record<ReportPeriod, string> = {
  7: "5500000",
  14: "10000000",
  30: "18500000",
};

type SavedNote = {
  id: string;
  period: ReportPeriod;
  note: string;
  target: string;
  savedAt: string;
};

export default function LaporanUsaha() {
  const [period, setPeriod] = useState<ReportPeriod>(7);
  const [menu, setMenu] = useState<ReportMenuFilter>("Semua menu");
  const [targets, setTargets] = useState<Record<ReportPeriod, string>>(DEFAULT_TARGETS);
  const [notes, setNotes] = useState<Record<ReportPeriod, string>>({
    7: "",
    14: "",
    30: "",
  });
  const [savedNotes, setSavedNotes] = useState<SavedNote[]>([]);
  const [targetError, setTargetError] = useState("");
  const [noteError, setNoteError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const data = useMemo(() => getReport(period, menu), [period, menu]);

  const targetValue = /^\d+$/.test(targets[period].trim())
    ? Number(targets[period])
    : 0;
  const progress =
    targetValue > 0 ? Math.round((data.omzet / targetValue) * 100) : 0;
  const progressWidth = Math.min(100, Math.max(0, progress));
  const progressTone =
    progress >= 100 ? "is-ok" : progress >= 70 ? "is-info" : "is-warn";

  const savedNote = savedNotes.find((item) => item.period === period) ?? null;

  const maxValue = Math.max(
    1,
    ...data.bars.map((bar) => Math.max(bar.sold ?? 0, bar.suggested)),
  );
  const showAllLabels = data.bars.length <= 14;
  const best = data.bars.reduce<ReportBar | null>((current, bar) => {
    if (bar.sold === null) return current;
    if (!current || (bar.sold ?? 0) > (current.sold ?? 0)) return bar;
    return current;
  }, null);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const nextTargetError = !/^\d+$/.test(targets[period].trim())
      ? "Isi target dengan angka."
      : Number(targets[period]) <= 0
        ? "Target harus lebih dari 0."
        : "";
    const nextNoteError =
      notes[period].trim().length > 240
        ? "Catatan maksimal 240 huruf."
        : "";

    setTargetError(nextTargetError);
    setNoteError(nextNoteError);
    if (nextTargetError) {
      document.getElementById("laporan-target")?.focus();
      return;
    }
    if (nextNoteError) {
      document.getElementById("laporan-note")?.focus();
      return;
    }

    setSaving(true);
    window.setTimeout(() => {
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes(),
      ).padStart(2, "0")}`;
      setSavedNotes((prev) => [
        {
          id: `laporan-${Date.now()}`,
          period,
          note: notes[period].trim(),
          target: targets[period],
          savedAt: time,
        },
        ...prev,
      ]);
      setSaving(false);
      setToast(
        `Target dan catatan ${period} hari tersimpan di halaman ini.`,
      );
    }, 320);
  };

  return (
    <section className="flow flow--wide laporan-page">
      <PageHead
        eyebrow="Hasil · Laporan"
        title="Laporan usaha"
        lede="Pilih periode dan menu untuk melihat omzet, porsi terjual, sisa produksi, dan menu terlaris. Angka berasal dari data contoh Warung Bu Sari."
        side={
          <span className="flow-badge">
            <Icon name="calendar" size={16} />
            {data.rangeLabel}
          </span>
        }
      />

      <p className="flow-demo">
        <Icon name="info" size={16} />
        <span>
          Laporan ini memakai data contoh, bukan catatan asli warungmu. Filter
          dan target bisa dicoba, tetapi belum ada ekspor atau penyimpanan
          server.
        </span>
      </p>

      {toast ? <FlowToast>{toast}</FlowToast> : null}

      <div className="laporan-toolbar">
        <div className="flow-tabs" aria-label="Pilih periode laporan">
          {REPORT_PERIODS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cn("flow-tab", period === item.id && "is-active")}
              aria-pressed={period === item.id}
              onClick={() => setPeriod(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label className="laporan-select">
          <Icon name="menu" size={16} />
          <span>Menu</span>
          <select
            value={menu}
            onChange={(event) =>
              setMenu(event.target.value as ReportMenuFilter)
            }
          >
            {REPORT_MENU_FILTERS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>

      <ul className="flow-stats" aria-label="Ringkasan laporan">
        <li className="flow-stat is-primary">
          <span className="flow-stat-label">Omzet</span>
          <strong className="flow-stat-value">{formatRupiah(data.omzet)}</strong>
          <span className="flow-stat-note">
            {data.periodLabel} · {menu.toLocaleLowerCase("id-ID")}
          </span>
        </li>
        <li className="flow-stat">
          <span className="flow-stat-label">Porsi terjual</span>
          <strong className="flow-stat-value">
            {formatReportNumber(data.soldTotal)}
          </strong>
          <span className="flow-stat-note">porsi tercatat</span>
        </li>
        <li className="flow-stat is-warn">
          <span className="flow-stat-label">Sisa produksi</span>
          <strong className="flow-stat-value">
            {formatReportNumber(data.leftover)}
          </strong>
          <span className="flow-stat-note">porsi tidak terjual</span>
        </li>
        <li className="flow-stat">
          <span className="flow-stat-label">Terjual vs siap</span>
          <strong className="flow-stat-value">{data.rate}%</strong>
          <span className="flow-stat-note">dari produksi contoh</span>
        </li>
      </ul>

      <div className="laporan-main">
        <article className="flow-card laporan-chart-card">
          <header className="flow-card-head">
            <div>
              <h2>Porsi terjual</h2>
              <p>
                {data.menu} · {data.periodLabel} terakhir
              </p>
            </div>
            <div className="laporan-legend">
              <span>
                <i className="is-sold" aria-hidden="true" />
                Terjual
              </span>
              <span>
                <i className="is-plan" aria-hidden="true" />
                Saran
              </span>
            </div>
          </header>

          <figure className="laporan-chart">
            <div
              className="laporan-chart-scroll"
              role="region"
              aria-label={`Grafik porsi terjual ${data.menu} ${data.periodLabel} terakhir`}
              tabIndex={0}
            >
              <div
                className="laporan-bars"
                style={{
                  gridTemplateColumns: `repeat(${data.bars.length}, minmax(36px, 1fr))`,
                }}
              >
                {data.bars.map((bar, index) => {
                  const soldHeight =
                    bar.sold === null
                      ? 0
                      : Math.max(4, Math.round((bar.sold / maxValue) * 100));
                  const suggestedHeight = Math.max(
                    4,
                    Math.round((bar.suggested / maxValue) * 100),
                  );
                  const label =
                    showAllLabels ||
                    index % 5 === 0 ||
                    index === data.bars.length - 1
                      ? bar.label
                      : "";
                  const barLabel = `${bar.fullLabel}: ${
                    bar.sold === null
                      ? "tidak ada catatan"
                      : `${bar.sold} porsi terjual`
                  }, saran ${bar.suggested} porsi`;
                  return (
                    <div className="laporan-bar-col" key={bar.id}>
                      <div
                        className="laporan-bar-track"
                        title={barLabel}
                        role="img"
                        aria-label={barLabel}
                      >
                        <span
                          className="laporan-bar-plan"
                          style={{ height: `${suggestedHeight}%` }}
                        />
                        {bar.sold === null ? (
                          <span className="laporan-bar-none" aria-hidden="true">
                            ·
                          </span>
                        ) : (
                          <span
                            className="laporan-bar-sold"
                            style={{ height: `${soldHeight}%` }}
                          />
                        )}
                      </div>
                      <span className="laporan-bar-label">{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <figcaption>
              <span>
                Bar terang adalah porsi terjual. Bar pucat adalah saran
                produksi.
              </span>
              {best ? (
                <span className="laporan-best">
                  <Icon name="trophy" size={16} />
                  Tertinggi: {best.fullLabel} · {best.sold} porsi
                </span>
              ) : null}
            </figcaption>
          </figure>
        </article>

        <aside className="laporan-aside">
          <div className="flow-card">
            <header className="flow-card-head">
              <div>
                <h2>Menu terlaris</h2>
                <p>Porsi terjual pada periode ini.</p>
              </div>
            </header>
            <ul className="laporan-menu-list">
              {data.topMenus.map((row) => (
                <li
                  className={cn(row.name === menu && "is-active")}
                  key={row.menuId}
                >
                  <div className="laporan-menu-head">
                    <strong>{row.name}</strong>
                    <span>{formatReportNumber(row.portions)} porsi</span>
                  </div>
                  <div className="laporan-menu-bar">
                    <span style={{ width: `${row.share}%` }} />
                  </div>
                  <span className="laporan-menu-share">{row.share}%</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flow-card laporan-insight">
            <span className="laporan-insight-icon">
              <Icon name="bulb" size={20} />
            </span>
            <div>
              <strong>Yang terlihat dari data</strong>
              <p>{data.insight}</p>
            </div>
          </div>
        </aside>
      </div>

      <form className="flow-card laporan-target" onSubmit={save} noValidate>
        <header className="flow-card-head">
          <div>
            <p className="laporan-eyebrow">Target & evaluasi</p>
            <h2>Atur target periode ini</h2>
            <p>Target dan catatan hanya bertahan selama halaman ini terbuka.</p>
          </div>
          <span className={cn("flow-chip", progressTone)}>
            {progress}% dari target
          </span>
        </header>

        <div className="laporan-target-grid">
          <div className="flow-field">
            <label htmlFor="laporan-target">Target omzet {data.periodLabel}</label>
            <div className="flow-input-prefix">
              <span aria-hidden="true">Rp</span>
              <input
                id="laporan-target"
                type="text"
                inputMode="numeric"
                value={targets[period]}
                onChange={(event) => {
                  const value = event.target.value;
                  setTargets((prev) => ({ ...prev, [period]: value }));
                  setTargetError("");
                }}
                placeholder="5500000"
                aria-invalid={Boolean(targetError)}
                aria-describedby={
                  targetError ? "laporan-target-error" : "laporan-target-help"
                }
              />
            </div>
            {targetError ? (
              <p className="flow-error" id="laporan-target-error" role="alert">
                {targetError}
              </p>
            ) : (
              <p className="flow-help" id="laporan-target-help">
                Isi angka tanpa titik. Contoh: 5500000.
              </p>
            )}
          </div>

          <div className="laporan-progress" aria-live="polite">
            <div className="laporan-progress-head">
              <span>Progres target</span>
              <strong>{progress}%</strong>
            </div>
            <div className="laporan-progress-bar">
              <span style={{ width: `${progressWidth}%` }} />
            </div>
            <p>
              {formatRupiah(data.omzet)} dari{" "}
              {targetValue > 0 ? formatRupiah(targetValue) : "target belum diisi"}
            </p>
          </div>
        </div>

        <div className="flow-field">
          <label htmlFor="laporan-note">Catatan evaluasi</label>
          <textarea
            id="laporan-note"
            value={notes[period]}
            onChange={(event) => {
              const value = event.target.value;
              setNotes((prev) => ({ ...prev, [period]: value }));
              setNoteError("");
            }}
            placeholder="Contoh: Es Teh sering tersisa saat hujan. Kurangi 5 porsi."
            aria-invalid={Boolean(noteError)}
            aria-describedby={
              noteError ? "laporan-note-error" : "laporan-note-help"
            }
          />
          {noteError ? (
            <p className="flow-error" id="laporan-note-error" role="alert">
              {noteError}
            </p>
          ) : (
            <p className="flow-help" id="laporan-note-help">
              Boleh dikosongkan. Maksimal 240 huruf.
            </p>
          )}
        </div>

        <div className="laporan-target-foot">
          <p>
            <Icon name="info" size={16} />
            Catatan ini untuk dirimu sendiri, tidak dikirim ke siapa pun.
          </p>
          <button
            type="submit"
            className="flow-btn flow-btn--primary"
            disabled={saving}
          >
            {saving ? "Menyimpan…" : "Simpan target & catatan"}
            <Icon
              name={saving ? "refresh" : "check"}
              size={16}
              className={saving ? "flow-spin" : undefined}
            />
          </button>
        </div>
      </form>

      {savedNote ? (
        <div className="laporan-saved-note">
          <span className="laporan-saved-icon">
            <Icon name="check" size={16} />
          </span>
          <div>
            <strong>Catatan {savedNote.period} hari tersimpan</strong>
            <p>{savedNote.note || "Tanpa catatan tambahan."}</p>
            <span>
              Target {formatRupiah(Number(savedNote.target))} · disimpan{" "}
              {savedNote.savedAt}
            </span>
          </div>
        </div>
      ) : null}

      <p className="flow-note">
        Laporan ini belum bisa diekspor dan tidak terhubung ke catatan harian.
        Data contoh dipakai supaya tampilan bisa dicoba.
      </p>
    </section>
  );
}
