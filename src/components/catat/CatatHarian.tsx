"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";
import {
  DAILY_MENUS,
  DEMO_LOTS,
  EMPTY_ENTRY,
  USAGE_LABELS,
  cancelRecord,
  sellByText,
  sortLotsFefo,
  summarizeRecord,
  usageBreakdown,
  validateEntry,
  type EntryErrors,
  type EntryForm,
  type EntryValue,
  type SavedRecord,
  type Usage,
} from "@/lib/daily-log";
import "./catat.css";

const numberFormat = new Intl.NumberFormat("id-ID");

function n(value: number) {
  return numberFormat.format(value);
}

function initialForms(): Record<string, EntryForm> {
  return Object.fromEntries(
    DAILY_MENUS.map((menu) => [menu.id, EMPTY_ENTRY(menu.id)]),
  );
}

function toForm(entry: EntryValue): EntryForm {
  return {
    menuId: entry.menuId,
    made: String(entry.made),
    sold: String(entry.sold),
    keep: String(entry.keep),
    usage: entry.usage,
    mixedDiscard: entry.mixedDiscard ? String(entry.mixedDiscard) : "",
    mixedOther: entry.mixedOther ? String(entry.mixedOther) : "",
  };
}

function preview(
  form: EntryForm,
  initialStock: number,
  shelfLifeDays: number,
) {
  const made = /^\d+$/.test(form.made.trim()) ? Number(form.made) : 0;
  const sold = /^\d+$/.test(form.sold.trim()) ? Number(form.sold) : 0;
  const available = initialStock + made;
  const soldFromMade = Math.max(0, sold - initialStock);
  const stockLeft = Math.max(0, initialStock - sold);
  const leftover = Math.max(0, made - soldFromMade);
  const storable = shelfLifeDays > 1 ? leftover : 0;
  const keep =
    form.keep.trim() === ""
      ? storable
      : /^\d+$/.test(form.keep.trim())
        ? Math.min(Number(form.keep), storable)
        : 0;
  return {
    made,
    sold,
    available,
    stockLeft,
    leftover,
    keep,
    notStored: leftover - keep,
  };
}

export default function CatatHarian() {
  const [forms, setForms] = useState<Record<string, EntryForm>>(initialForms);
  const [errors, setErrors] = useState<Record<string, EntryErrors>>({});
  const [confirmed, setConfirmed] = useState(false);
  const [confirmError, setConfirmError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<SavedRecord | null>(null);
  const [showCancel, setShowCancel] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const stockByMenu = useMemo(
    () =>
      Object.fromEntries(DAILY_MENUS.map((menu) => [menu.id, menu.initialStock])),
    [],
  );

  const live = useMemo(
    () =>
      DAILY_MENUS.reduce(
        (total, menu) => {
          const state = preview(
            forms[menu.id],
            stockByMenu[menu.id],
            menu.shelfLifeDays,
          );
          return {
            kept: total.kept + state.keep,
            leftover: total.leftover + state.leftover,
          };
        },
        { kept: 0, leftover: 0 },
      ),
    [forms, stockByMenu],
  );

  useEffect(() => {
    if (!highlightId) return;
    const card = document.getElementById(`catat-${highlightId}`);
    card?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "center",
    });
    card?.querySelector<HTMLInputElement>("input")?.focus();
    const timer = window.setTimeout(() => setHighlightId(null), 1800);
    return () => window.clearTimeout(timer);
  }, [highlightId]);

  const update = (menuId: string, field: keyof EntryForm, value: string) => {
    setForms((prev) => ({
      ...prev,
      [menuId]: { ...prev[menuId], [field]: value },
    }));
    setErrors((prev) => ({
      ...prev,
      [menuId]: { ...prev[menuId], [field]: undefined },
    }));
  };

  const save = () => {
    if (saving) return;
    const values: EntryValue[] = [];
    const nextErrors: Record<string, EntryErrors> = {};

    for (const menu of DAILY_MENUS) {
      const result = validateEntry(forms[menu.id], {
        initialStock: stockByMenu[menu.id],
        shelfLifeDays: menu.shelfLifeDays,
      });
      if (!result.ok) {
        nextErrors[menu.id] = result.errors;
      } else {
        values.push(result.value);
      }
    }

    const totalKeep = values.reduce((sum, value) => sum + value.keep, 0);
    const needsConfirmation = totalKeep > 0 && !confirmed;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setConfirmError(
        needsConfirmation
          ? "Centang konfirmasi pemeriksaan sisa setelah jumlahnya benar."
          : "",
      );
      const firstMenu = DAILY_MENUS.find((menu) => nextErrors[menu.id]);
      if (firstMenu) {
        const firstField = Object.keys(nextErrors[firstMenu.id])[0];
        document
          .getElementById(`catat-${firstMenu.id}-${firstField}`)
          ?.focus();
      }
      return;
    }

    setErrors({});
    if (needsConfirmation) {
      setConfirmError(
        "Centang konfirmasi pemeriksaan sisa sebelum menyimpan catatan.",
      );
      document.getElementById("catat-confirm")?.focus();
      return;
    }

    setConfirmError("");
    setSaving(true);
    window.setTimeout(() => {
      setSaved({ savedAt: Date.now(), entries: values, streak: 4 });
      setSaving(false);
      setConfirmed(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 520);
  };

  const editMenu = (menuId: string) => {
    if (!saved) return;
    const nextForms = { ...forms };
    for (const entry of saved.entries) {
      nextForms[entry.menuId] = toForm(entry);
    }
    setForms(nextForms);
    setErrors({});
    setConfirmError("");
    setConfirmed(false);
    setSaved(null);
    setShowCancel(false);
    setHighlightId(menuId);
  };

  if (saved) {
    const totals = summarizeRecord(saved.entries);
    return (
      <section className="catat-success">
        <div className="catat-success-head">
          <span className="catat-success-icon">
            <Icon name="check" size={32} />
          </span>
          <div>
            <p className="catat-eyebrow">Catat · Hari ini</p>
            <h1>Catatan hari ini tersimpan.</h1>
            <p className="catat-success-lede">
              Terima kasih sudah mencatat. PAS akan memakai catatan ini untuk
              melihat pola usahamu.
            </p>
          </div>
          <span className="catat-streak">
            <Icon name="streak" size={16} />
            {saved.streak} hari berturut-turut
          </span>
        </div>

        <dl className="catat-summary">
          <div>
            <dt>Dibuat</dt>
            <dd>{n(totals.made)} porsi</dd>
          </div>
          <div>
            <dt>Terjual</dt>
            <dd>{n(totals.sold)} porsi</dd>
          </div>
          <div>
            <dt>Disimpan</dt>
            <dd>{n(totals.kept)} porsi</dd>
          </div>
          <div>
            <dt>Tidak disimpan</dt>
            <dd>{n(totals.discarded + totals.shared)} porsi</dd>
          </div>
        </dl>

        <ul className="catat-saved-list">
          {saved.entries.map((entry) => {
            const menu = DAILY_MENUS.find((item) => item.id === entry.menuId);
            if (!menu) return null;
            const breakdown = usageBreakdown(entry);
            return (
              <li key={entry.menuId}>
                <div className="catat-saved-main">
                  <h2>{menu.name}</h2>
                  <p>
                    Dibuat {n(entry.made)} · terjual {n(entry.sold)} · sisa{" "}
                    {n(entry.leftover)} porsi
                  </p>
                  <p className="catat-saved-note">
                    <span>
                      Sisa ini dari produksi hari ini. Stok lama tetap mengikuti
                      umur lotnya.
                    </span>
                    {entry.keep > 0 ? (
                      <span className="catat-saved-keep">
                        <Icon name="check" size={16} />
                        Disimpan {n(entry.keep)} porsi · dibuat hari ini ·{" "}
                        {sellByText(menu, entry.keep).toLocaleLowerCase("id-ID")}
                      </span>
                    ) : (
                      <span>Tidak ada sisa yang disimpan.</span>
                    )}
                    {entry.notStored > 0 ? (
                      <span>
                        {USAGE_LABELS[entry.usage]}
                        {breakdown.isMixed
                          ? ` · ${n(breakdown.discarded)} dibuang, ${n(
                              breakdown.shared,
                            )} dibagikan/dipakai`
                          : ` · ${n(entry.notStored)} porsi`}
                      </span>
                    ) : null}
                  </p>
                </div>
                <button
                  type="button"
                  className="catat-btn catat-btn--ghost is-small"
                  onClick={() => editMenu(entry.menuId)}
                >
                  Ubah menu ini
                </button>
              </li>
            );
          })}
        </ul>

        <p className="catat-note">
          Hari tanpa catatan tidak dianggap penjualan nol. Kalau hari ini tidak
          berjualan, biarkan saja tanpa catatan.
        </p>

        <div className="catat-success-actions">
          <button
            type="button"
            className="catat-btn catat-btn--primary"
            onClick={() => editMenu(saved.entries[0]?.menuId ?? "")}
          >
            <Icon name="edit" size={16} />
            Ubah catatan
          </button>
          <button
            type="button"
            className="catat-btn catat-btn--ghost"
            onClick={() => setShowCancel((prev) => !prev)}
          >
            Batalkan catatan
          </button>
        </div>

        {showCancel ? (
          <div className="catat-cancel" role="alert">
            <div>
              <strong>Batalkan catatan hari ini?</strong>
              <p>
                Catatan yang baru disimpan akan dihapus. Hari ini tidak otomatis
                dianggap penjualan nol.
              </p>
            </div>
            <div className="catat-cancel-actions">
              <button
                type="button"
                className="catat-btn catat-btn--danger"
                onClick={() => {
                  setSaved(cancelRecord(saved, true));
                  setForms(initialForms());
                  setConfirmed(false);
                  setShowCancel(false);
                }}
              >
                Ya, batalkan
              </button>
              <button
                type="button"
                className="catat-btn catat-btn--ghost"
                onClick={() => setShowCancel(false)}
              >
                Lanjut simpan
              </button>
            </div>
          </div>
        ) : null}
      </section>
    );
  }

  const lotRows = sortLotsFefo(DEMO_LOTS);

  return (
    <section className="catat">
      <header className="catat-head">
        <div>
          <p className="catat-eyebrow">Catat · Hari ini</p>
          <h1>Catat hari ini</h1>
          <p className="catat-lede">
            Isi yang dibuat dan terjual. Sisa dihitung otomatis, lalu kamu
            putuskan mana yang disimpan untuk besok.
          </p>
        </div>
        <span className="catat-date">Hari ini</span>
      </header>

      <section className="catat-stock" aria-labelledby="catat-stock-title">
        <div className="catat-stock-head">
          <span className="catat-stock-icon">
            <Icon name="store" size={20} />
          </span>
          <div>
            <h2 id="catat-stock-title">Cek stok awal</h2>
            <p>
              Stok dari hari sebelumnya. Yang paling dekat batas jual dipakai
              lebih dulu.
            </p>
          </div>
          <button
            type="button"
            className="catat-btn catat-btn--ghost is-small"
            aria-expanded={stockOpen}
            onClick={() => setStockOpen((prev) => !prev)}
          >
            {stockOpen ? "Tutup rincian" : "Lihat rincian"}
          </button>
        </div>

        <ul className="catat-stock-chips">
          {DAILY_MENUS.map((menu) => {
            const menuLots = lotRows.filter((lot) => lot.menuId === menu.id);
            const earliest = menuLots[0];
            return (
              <li key={menu.id}>
                <strong>{menu.name}</strong>
                <span>
                  {menu.initialStock > 0
                    ? `${n(menu.initialStock)} porsi${
                        earliest
                          ? ` · ${
                              earliest.sellInDays === 0
                                ? "batas jual hari ini"
                                : "batas jual besok"
                            }`
                          : ""
                      }`
                    : "Tidak ada stok awal"}
                </span>
              </li>
            );
          })}
        </ul>

        {stockOpen ? (
          <ol className="catat-lots">
            {lotRows.map((lot, index) => {
              const menu = DAILY_MENUS.find((item) => item.id === lot.menuId);
              return (
                <li key={lot.id}>
                  <span className="catat-lot-order" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div>
                    <strong>{menu?.name}</strong>
                    <span>
                      Dibuat {lot.madeLabel} ·{" "}
                      {lot.sellInDays === 0
                        ? "batas jual hari ini"
                        : lot.sellInDays === 1
                          ? "batas jual besok"
                          : `batas jual ${lot.sellInDays} hari lagi`}
                    </span>
                  </div>
                  <span className="catat-lot-qty">{n(lot.qty)} porsi</span>
                </li>
              );
            })}
          </ol>
        ) : null}
      </section>

      <div className="catat-cards">
        {DAILY_MENUS.map((menu) => {
          const form = forms[menu.id];
          const state = preview(form, menu.initialStock, menu.shelfLifeDays);
          const menuErrors = errors[menu.id] ?? {};
          const fieldErrorId = (field: string) => `catat-${menu.id}-${field}-error`;
          return (
            <article
              key={menu.id}
              id={`catat-${menu.id}`}
              className={cn(
                "catat-card",
                highlightId === menu.id && "is-highlight",
              )}
            >
              <header className="catat-card-head">
                <div>
                  <h2>{menu.name}</h2>
                  <p>
                    Masa jual {menu.shelfLifeDays} hari · stok awal{" "}
                    {n(menu.initialStock)} porsi
                  </p>
                </div>
                <span className="catat-card-stock">
                  Stok awal {n(menu.initialStock)}
                </span>
              </header>

              <div className="catat-inputs">
                <div className="catat-field">
                  <label htmlFor={`catat-${menu.id}-made`}>Dibuat</label>
                  <div className="catat-input-suffix">
                    <input
                      id={`catat-${menu.id}-made`}
                      type="text"
                      inputMode="numeric"
                      value={form.made}
                      onChange={(event) =>
                        update(menu.id, "made", event.target.value)
                      }
                      placeholder="0"
                      aria-invalid={Boolean(menuErrors.made)}
                      aria-describedby={
                        menuErrors.made ? fieldErrorId("made") : undefined
                      }
                    />
                    <span aria-hidden="true">porsi</span>
                  </div>
                  {menuErrors.made ? (
                    <p className="catat-error" id={fieldErrorId("made")} role="alert">
                      {menuErrors.made}
                    </p>
                  ) : null}
                </div>

                <div className="catat-field">
                  <label htmlFor={`catat-${menu.id}-sold`}>Terjual</label>
                  <div className="catat-input-suffix">
                    <input
                      id={`catat-${menu.id}-sold`}
                      type="text"
                      inputMode="numeric"
                      value={form.sold}
                      onChange={(event) =>
                        update(menu.id, "sold", event.target.value)
                      }
                      placeholder="0"
                      aria-invalid={Boolean(menuErrors.sold)}
                      aria-describedby={
                        menuErrors.sold ? fieldErrorId("sold") : undefined
                      }
                    />
                    <span aria-hidden="true">porsi</span>
                  </div>
                  {menuErrors.sold ? (
                    <p className="catat-error" id={fieldErrorId("sold")} role="alert">
                      {menuErrors.sold}
                    </p>
                  ) : null}
                </div>

                <div className="catat-sisa" aria-live="polite">
                  <span>Sisa hari ini</span>
                  <strong>{n(state.leftover)} porsi</strong>
                  <small>
                    Stok awal tersisa {n(state.stockLeft)} porsi · total terjual{" "}
                    {n(Math.min(state.sold, state.available))}
                  </small>
                </div>
              </div>

              <div className="catat-leftover">
                <div className="catat-field">
                  <label htmlFor={`catat-${menu.id}-keep`}>
                    Simpan ke stok besok
                  </label>
                  <div className="catat-input-suffix">
                    <input
                      id={`catat-${menu.id}-keep`}
                      type="text"
                      inputMode="numeric"
                      value={form.keep}
                      onChange={(event) =>
                        update(menu.id, "keep", event.target.value)
                      }
                      placeholder={String(state.keep)}
                      disabled={menu.shelfLifeDays <= 1}
                      aria-invalid={Boolean(menuErrors.keep)}
                      aria-describedby={
                        menuErrors.keep
                          ? fieldErrorId("keep")
                          : `catat-${menu.id}-keep-help`
                      }
                    />
                    <span aria-hidden="true">porsi</span>
                  </div>
                  {menuErrors.keep ? (
                    <p className="catat-error" id={fieldErrorId("keep")} role="alert">
                      {menuErrors.keep}
                    </p>
                  ) : (
                    <p
                      className="catat-help"
                      id={`catat-${menu.id}-keep-help`}
                    >
                      {menu.shelfLifeDays <= 1
                        ? "Masa jual 1 hari, jadi sisa tidak bisa disimpan untuk besok."
                        : `Kosongkan untuk menyimpan semua sisa. ${sellByText(
                            menu,
                            state.keep,
                          )}.`}
                    </p>
                  )}
                </div>

                <div className="catat-field">
                  <label htmlFor={`catat-${menu.id}-usage`}>
                    Sisa tidak disimpan
                  </label>
                  <select
                    id={`catat-${menu.id}-usage`}
                    value={form.usage}
                    onChange={(event) =>
                      update(menu.id, "usage", event.target.value as Usage)
                    }
                    disabled={state.notStored <= 0}
                  >
                    {Object.entries(USAGE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <p className="catat-help">
                    {state.notStored <= 0
                      ? "Semua sisa disimpan."
                      : `${n(state.notStored)} porsi tidak disimpan.`}
                  </p>
                </div>
              </div>

              {form.usage === "campuran" && state.notStored > 0 ? (
                <div className="catat-mixed">
                  <div className="catat-field">
                    <label htmlFor={`catat-${menu.id}-mixedDiscard`}>
                      Dibuang
                    </label>
                    <div className="catat-input-suffix">
                      <input
                        id={`catat-${menu.id}-mixedDiscard`}
                        type="text"
                        inputMode="numeric"
                        value={form.mixedDiscard}
                        onChange={(event) =>
                          update(menu.id, "mixedDiscard", event.target.value)
                        }
                        placeholder="0"
                      />
                      <span aria-hidden="true">porsi</span>
                    </div>
                  </div>
                  <div className="catat-field">
                    <label htmlFor={`catat-${menu.id}-mixedOther`}>
                      Dibagikan / dipakai sendiri
                    </label>
                    <div className="catat-input-suffix">
                      <input
                        id={`catat-${menu.id}-mixedOther`}
                        type="text"
                        inputMode="numeric"
                        value={form.mixedOther}
                        onChange={(event) =>
                          update(menu.id, "mixedOther", event.target.value)
                        }
                        placeholder={String(state.notStored)}
                      />
                      <span aria-hidden="true">porsi</span>
                    </div>
                  </div>
                  {menuErrors.usage ? (
                    <p className="catat-error is-wide" role="alert">
                      {menuErrors.usage}
                    </p>
                  ) : (
                    <p className="catat-help is-wide">
                      Campuran tidak dihitung semuanya dibuang. Isi dua angka
                      yang jumlahnya {n(state.notStored)} porsi.
                    </p>
                  )}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      <label className="catat-confirm" htmlFor="catat-confirm">
        <input
          id="catat-confirm"
          type="checkbox"
          checked={confirmed}
          onChange={(event) => {
            setConfirmed(event.target.checked);
            setConfirmError("");
          }}
          aria-invalid={Boolean(confirmError)}
        />
        <span>
          Saya sudah memeriksa kondisi sisa dan memastikan yang disimpan masih
          layak jual.
        </span>
      </label>
      {confirmError ? (
        <p className="catat-error catat-confirm-error" role="alert">
          {confirmError}
        </p>
      ) : null}

      <div className="catat-savebar">
        <div>
          <strong>
            {DAILY_MENUS.length} menu · sisa {n(live.leftover)} porsi
          </strong>
          <span>Disimpan untuk besok: {n(live.kept)} porsi</span>
        </div>
        <button
          type="button"
          className="catat-btn catat-btn--primary"
          onClick={save}
          disabled={saving}
        >
          {saving ? "Menyimpan catatan…" : "Simpan catatan"}
          <Icon
            name={saving ? "refresh" : "check"}
            size={16}
            className={saving ? "catat-spin" : undefined}
          />
        </button>
      </div>

      <p className="catat-note">
        Draf hanya bertahan selama halaman ini terbuka. Catatan belum dikirim ke
        server karena PAS masih dalam mode demo.
      </p>
    </section>
  );
}
