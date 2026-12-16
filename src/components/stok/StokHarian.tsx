"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import PageHead, { FlowToast } from "@/components/pages/PageHead";
import { cn } from "@/lib/cn";
import {
  DEMO_STOCK_HISTORY,
  STOCK_MENUS,
  initialStockForms,
  previewStockForm,
  sellByLabel,
  stockMenuById,
  stockStatus,
  summarizeStockForms,
  summarizeStockValues,
  validateStockForm,
  type StockErrors,
  type StockField,
  type StockFormMap,
  type StockRecord,
  type StockValue,
} from "@/lib/stock";
import "./stok.css";

const nf = new Intl.NumberFormat("id-ID");

function n(value: number) {
  return nf.format(value);
}

function statusTone(label: string) {
  if (label === "Layak jual") return "is-ok";
  if (label === "Perlu dihabiskan") return "is-warn";
  if (label === "Habis") return "is-neutral";
  return "is-neutral";
}

function fieldId(menuId: string, field: StockField) {
  return `stok-${menuId}-${field}`;
}

export default function StokHarian() {
  const [forms, setForms] = useState<StockFormMap>(initialStockForms);
  const [errors, setErrors] = useState<Record<string, StockErrors>>({});
  const [records, setRecords] = useState<StockRecord[]>(DEMO_STOCK_HISTORY);
  const [saving, setSaving] = useState(false);
  const [savedToday, setSavedToday] = useState(false);

  const totals = useMemo(() => summarizeStockForms(forms), [forms]);

  const attention = useMemo(
    () =>
      STOCK_MENUS.filter((menu) => {
        const preview = previewStockForm(forms[menu.menuId]);
        return (
          preview.hasLeft && stockStatus(menu, preview.left) === "Perlu dihabiskan"
        );
      }),
    [forms],
  );

  const update = (menuId: string, field: StockField, value: string) => {
    setForms((prev) => ({
      ...prev,
      [menuId]: { ...prev[menuId], [field]: value },
    }));
    setErrors((prev) => ({
      ...prev,
      [menuId]: { ...prev[menuId], [field]: undefined },
    }));
    setSavedToday(false);
  };

  const save = () => {
    if (saving) return;
    const values: StockValue[] = [];
    const nextErrors: Record<string, StockErrors> = {};

    for (const menu of STOCK_MENUS) {
      const result = validateStockForm(menu, forms[menu.menuId]);
      if (!result.ok) {
        nextErrors[menu.menuId] = result.errors;
      } else {
        values.push(result.value);
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstMenu = STOCK_MENUS.find((menu) => nextErrors[menu.menuId]);
      if (firstMenu) {
        const firstField = Object.keys(
          nextErrors[firstMenu.menuId],
        )[0] as StockField;
        document.getElementById(fieldId(firstMenu.menuId, firstField))?.focus();
      }
      return;
    }

    setErrors({});
    setSaving(true);
    window.setTimeout(() => {
      const record: StockRecord = {
        id: "stok-hari-ini",
        label: "Hari ini",
        timeLabel: "Baru saja disimpan",
        values,
      };
      setRecords((prev) => [
        record,
        ...prev.filter((item) => item.id !== record.id),
      ]);
      setSaving(false);
      setSavedToday(true);
      const history = document.getElementById("stok-riwayat");
      history?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start",
      });
    }, 480);
  };

  return (
    <section className="flow stok-page">
      <PageHead
        eyebrow="Usaha · Stok"
        title="Stok hari ini"
        lede="Catat stok awal, jumlah yang dibuat, sisa fisik, dan yang terbuang. PAS menghitung stok layak jual dan menandai menu yang perlu dihabiskan."
        side={
          <span className="flow-badge">
            <Icon name="calendar" size={16} />
            Hari ini · <strong>6 Des</strong>
          </span>
        }
      />

      <p className="flow-demo">
        <Icon name="info" size={16} />
        <span>
          Angka awal mengikuti contoh Warung Bu Sari. Perubahan hanya bertahan
          selama halaman ini terbuka dan belum dikirim ke server.
        </span>
      </p>

      {savedToday ? (
        <FlowToast>
          Stok hari ini tersimpan di halaman ini. Mengubah isian lalu menyimpan
          lagi akan memperbarui catatan hari ini.
        </FlowToast>
      ) : null}

      <ul className="flow-stats" aria-label="Ringkasan stok dari isian saat ini">
        <li className="flow-stat">
          <span className="flow-stat-label">Stok awal</span>
          <strong className="flow-stat-value">{n(totals.start)}</strong>
          <span className="flow-stat-note">porsi dari hari sebelumnya</span>
        </li>
        <li className="flow-stat is-primary">
          <span className="flow-stat-label">Dibuat hari ini</span>
          <strong className="flow-stat-value">{n(totals.made)}</strong>
          <span className="flow-stat-note">porsi menurut isian</span>
        </li>
        <li className="flow-stat">
          <span className="flow-stat-label">Sisa fisik</span>
          <strong className="flow-stat-value">{n(totals.left)}</strong>
          <span className="flow-stat-note">porsi yang masih ada</span>
        </li>
        <li className="flow-stat is-warn">
          <span className="flow-stat-label">Terbuang</span>
          <strong className="flow-stat-value">{n(totals.waste)}</strong>
          <span className="flow-stat-note">porsi tidak layak jual</span>
        </li>
      </ul>

      {attention.length > 0 ? (
        <div className="stok-alert" role="status">
          <span className="stok-alert-icon">
            <Icon name="alert" size={16} />
          </span>
          <div>
            <strong>
              {attention.length} menu perlu dihabiskan hari ini
            </strong>
            <p>
              {attention.map((menu) => menu.name).join(", ")} punya masa jual
              pendek. Utamakan menjual sisa ini sebelum menambah produksi.
            </p>
          </div>
        </div>
      ) : null}

      <div className="stok-cards">
        {STOCK_MENUS.map((menu) => {
          const form = forms[menu.menuId];
          const preview = previewStockForm(form);
          const menuErrors = errors[menu.menuId] ?? {};
          const liveStatus = preview.hasLeft
            ? stockStatus(menu, preview.left)
            : "Belum dicek";
          const errorId = (field: StockField) =>
            `${fieldId(menu.menuId, field)}-error`;

          return (
            <article className="flow-card stok-card" key={menu.menuId}>
              <header className="stok-card-head">
                <div>
                  <h2>{menu.name}</h2>
                  <p>
                    {sellByLabel(menu)} · rencana {n(menu.planQty)} porsi
                  </p>
                </div>
                <span className={cn("flow-chip", statusTone(liveStatus))}>
                  {liveStatus}
                </span>
              </header>

              <div className="stok-fields">
                {(
                  [
                    ["start", "Stok awal", "dari hari sebelumnya"],
                    ["made", "Dibuat hari ini", "produksi baru"],
                    ["left", "Sisa fisik", "hitung langsung"],
                    ["waste", "Terbuang", "tidak layak jual"],
                  ] as Array<[StockField, string, string]>
                ).map(([field, label, help]) => (
                  <div className="flow-field" key={field}>
                    <label htmlFor={fieldId(menu.menuId, field)}>{label}</label>
                    <div className="flow-input-suffix">
                      <input
                        id={fieldId(menu.menuId, field)}
                        type="text"
                        inputMode="numeric"
                        value={form[field]}
                        onChange={(event) =>
                          update(menu.menuId, field, event.target.value)
                        }
                        placeholder="0"
                        aria-invalid={Boolean(menuErrors[field])}
                        aria-describedby={
                          menuErrors[field]
                            ? errorId(field)
                            : `${fieldId(menu.menuId, field)}-help`
                        }
                      />
                      <span aria-hidden="true">porsi</span>
                    </div>
                    {menuErrors[field] ? (
                      <p className="flow-error" id={errorId(field)} role="alert">
                        {menuErrors[field]}
                      </p>
                    ) : (
                      <p
                        className="flow-help"
                        id={`${fieldId(menu.menuId, field)}-help`}
                      >
                        {help}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="stok-readout" aria-live="polite">
                <div>
                  <span>Stok layak jual</span>
                  <strong>
                    {preview.hasLeft
                      ? `${n(preview.left)} porsi`
                      : "Isi sisa fisik"}
                  </strong>
                </div>
                <div>
                  <span>Terjual dihitung</span>
                  <strong>
                    {preview.hasLeft ? `${n(preview.sold)} porsi` : "Belum dihitung"}
                  </strong>
                </div>
                <p>
                  Terjual dihitung dari stok awal + dibuat − sisa fisik −
                  terbuang. Angka ini baru dipakai setelah kamu menyimpan.
                </p>
              </div>
            </article>
          );
        })}
      </div>

      <div className="flow-savebar">
        <div>
          <strong>
            {n(totals.left)} porsi tersisa · {n(totals.waste)} terbuang
          </strong>
          <span>Isian ini belum tersimpan ke server</span>
        </div>
        <button
          type="button"
          className="flow-btn flow-btn--primary"
          onClick={save}
          disabled={saving}
        >
          {saving ? "Menyimpan stok…" : "Simpan stok hari ini"}
          <Icon
            name={saving ? "refresh" : "check"}
            size={16}
            className={saving ? "flow-spin" : undefined}
          />
        </button>
      </div>

      <section className="stok-history" id="stok-riwayat" aria-labelledby="stok-history-title">
        <div className="flow-section-head">
          <div>
            <h2 id="stok-history-title">Riwayat stok</h2>
            <p>Catatan terbaru tampil paling atas.</p>
          </div>
          <span className="flow-chip is-neutral">{records.length} catatan</span>
        </div>

        <div className="stok-records">
          {records.map((record) => {
            const summary = summarizeStockValues(record.values);
            const sold =
              summary.start + summary.made - summary.left - summary.waste;
            return (
              <article
                className={cn("flow-card stok-record", record.demo && "is-demo")}
                key={record.id}
              >
                <header className="stok-record-head">
                  <div>
                    <h3>{record.label}</h3>
                    <p>{record.timeLabel}</p>
                  </div>
                  <span
                    className={cn(
                      "flow-chip",
                      record.demo ? "is-neutral" : "is-ok",
                    )}
                  >
                    {record.demo ? "Contoh" : "Tersimpan di halaman ini"}
                  </span>
                </header>

                <dl className="stok-record-stats">
                  <div>
                    <dt>Dibuat</dt>
                    <dd>{n(summary.made)}</dd>
                  </div>
                  <div>
                    <dt>Sisa</dt>
                    <dd>{n(summary.left)}</dd>
                  </div>
                  <div>
                    <dt>Terbuang</dt>
                    <dd>{n(summary.waste)}</dd>
                  </div>
                  <div>
                    <dt>Terjual dihitung</dt>
                    <dd>{n(Math.max(0, sold))}</dd>
                  </div>
                </dl>

                <details className="stok-record-details">
                  <summary>Lihat rincian per menu</summary>
                  <ul>
                    {record.values.map((value) => {
                      const menu = stockMenuById(value.menuId);
                      return (
                        <li key={value.menuId}>
                          <div>
                            <strong>{menu?.name ?? "Menu"}</strong>
                            <span>
                              Awal {n(value.start)} · dibuat {n(value.made)} ·
                              sisa {n(value.left)} · terbuang {n(value.waste)}
                            </span>
                          </div>
                          <span className={cn("flow-chip", statusTone(value.status))}>
                            {value.status}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              </article>
            );
          })}
        </div>
      </section>

      <p className="flow-note">
        Stok yang disimpan di halaman ini tidak otomatis masuk ke Beranda.
        Penyimpanan bersama dan pengurangan stok otomatis menunggu koneksi data
        PAS.
      </p>
    </section>
  );
}
