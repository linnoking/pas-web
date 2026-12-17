"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Icon } from "@/components/icons";
import PageHead, { FlowToast } from "@/components/pages/PageHead";
import ItemsEditor from "@/components/pages/ItemsEditor";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/menu";
import {
  DEMO_NOTAS,
  ORDER_TYPES,
  ORDER_TYPE_LABELS,
  draftTotal,
  formatOrderItems,
  menuName,
  nextOrderCode,
  orderPortions,
  orderTotal,
  parseQuantity,
  validateSaleForm,
  type DraftItem,
  type Order,
  type OrderType,
  type SaleFormErrors,
  type SaleFormValues,
} from "@/lib/order";
import "./nota.css";

type NotaFilter = "semua" | "perlu" | "sudah";

const FILTERS: Array<{ id: NotaFilter; label: string }> = [
  { id: "semua", label: "Semua nota" },
  { id: "perlu", label: "Perlu dicek" },
  { id: "sudah", label: "Sudah dicatat" },
];

const TYPE_HINT: Record<OrderType, string> = {
  "dine-in": "Dimakan di warung",
  takeaway: "Dibungkus untuk dibawa",
  preorder: "Diambil di waktu lain",
};

function emptyForm(items: DraftItem[]): SaleFormValues {
  return {
    customer: "",
    type: "dine-in",
    note: "",
    items,
  };
}

export default function NotaMasuk() {
  const formRef = useRef<HTMLFormElement>(null);
  const nextDraft = useRef(1);
  const [notes, setNotes] = useState<Order[]>(DEMO_NOTAS);
  const [filter, setFilter] = useState<NotaFilter>("semua");
  const [form, setForm] = useState<SaleFormValues>(() =>
    emptyForm([{ id: "nota-draft-0", menuId: "ayam-geprek", qty: "1" }]),
  );
  const [errors, setErrors] = useState<SaleFormErrors>({ items: {} });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState("");
  const [photoError, setPhotoError] = useState("");

  useEffect(() => {
    if (!photoUrl) return;
    return () => URL.revokeObjectURL(photoUrl);
  }, [photoUrl]);

  const counts = useMemo(
    () => ({
      semua: notes.length,
      perlu: notes.filter((note) => note.status === "baru").length,
      sudah: notes.filter((note) => note.status === "selesai").length,
    }),
    [notes],
  );

  const visibleNotes = useMemo(
    () =>
      notes.filter((note) => {
        if (filter === "perlu") return note.status === "baru";
        if (filter === "sudah") return note.status === "selesai";
        return true;
      }),
    [filter, notes],
  );

  const makeDraft = (): DraftItem => ({
    id: `nota-draft-${nextDraft.current++}`,
    menuId: "ayam-geprek",
    qty: "1",
  });

  const updateForm = <K extends keyof SaleFormValues>(
    field: K,
    value: SaleFormValues[K],
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({
      ...prev,
      [field]: undefined,
      general: undefined,
    }));
  };

  const updateItems = (items: DraftItem[]) => {
    setForm((prev) => ({ ...prev, items }));
    setErrors((prev) => ({ ...prev, items: {}, general: undefined }));
  };

  const onPhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Pilih file gambar, bukan dokumen lain.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError("Ukuran foto maksimal 5 MB.");
      return;
    }
    setPhotoError("");
    setPhotoName(file.name);
    setPhotoUrl(URL.createObjectURL(file));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const result = validateSaleForm(form, { requireCustomer: true });
    if (!result.ok) {
      setErrors(result.errors);
      window.requestAnimationFrame(() => {
        formRef.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus();
      });
      return;
    }

    setSaving(true);
    window.setTimeout(() => {
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes(),
      ).padStart(2, "0")}`;
      const note: Order = {
        id: `nota-${Date.now()}`,
        code: nextOrderCode(notes, "#N-"),
        customer: result.value.customer,
        type: result.value.type,
        items: result.value.items,
        status: "baru",
        note: result.value.note,
        timeLabel: `Hari ini · ${time}`,
        source: "nota",
      };
      setNotes((prev) => [note, ...prev]);
      setForm(emptyForm([makeDraft()]));
      setErrors({ items: {} });
      setPhotoUrl(null);
      setPhotoName("");
      setPhotoError("");
      setFilter("perlu");
      setSaving(false);
      setToast(
        `Nota ${note.code} tersimpan di halaman ini. Periksa isinya, lalu tandai sudah dicatat.`,
      );
    }, 430);
  };

  const markRecorded = (note: Order) => {
    setNotes((prev) =>
      prev.map((item) =>
        item.id === note.id ? { ...item, status: "selesai" } : item,
      ),
    );
    setToast(`Nota ${note.code} ditandai sudah dicatat.`);
  };

  return (
    <section className="flow nota-page">
      <PageHead
        eyebrow="Usaha · Nota"
        title="Catat nota masuk"
        lede="Tulis isi nota secara manual, lampirkan foto sebagai pratinjau, lalu tandai nota yang sudah masuk ke order. Tidak ada pembacaan otomatis di mode demo."
        side={
          <span className="flow-badge">
            <Icon name="receipt" size={16} />
            <strong>{counts.perlu}</strong> nota perlu dicek
          </span>
        }
      />

      <p className="flow-demo">
        <Icon name="info" size={16} />
        <span>
          PAS belum membaca isi foto nota. Foto hanya pratinjau di perangkatmu,
          tidak diunggah, dan isi nota tetap kamu tulis sendiri.
        </span>
      </p>

      {toast ? <FlowToast>{toast}</FlowToast> : null}

      <div className="nota-layout">
        <form
          className="flow-card nota-form"
          id="nota-form"
          ref={formRef}
          onSubmit={submit}
          noValidate
          aria-busy={saving}
        >
          <header className="flow-card-head">
            <div>
              <p className="nota-form-eyebrow">Nota baru</p>
              <h2>Isi nota</h2>
              <p>
                Nama pelanggan dan minimal satu menu wajib diisi. Catatan dan
                foto boleh dikosongkan.
              </p>
            </div>
            <span className="flow-chip is-info">
              {nextOrderCode(notes, "#N-")}
            </span>
          </header>

          <div className="nota-form-fields">
            <div className="flow-field">
              <label htmlFor="nota-customer">Nama pelanggan atau nomor meja</label>
              <input
                id="nota-customer"
                type="text"
                value={form.customer}
                onChange={(event) => updateForm("customer", event.target.value)}
                placeholder="Contoh: Meja 2 atau Bu Rina"
                autoComplete="off"
                aria-invalid={Boolean(errors.customer)}
                aria-describedby={
                  errors.customer ? "nota-customer-error" : undefined
                }
              />
              {errors.customer ? (
                <p className="flow-error" id="nota-customer-error" role="alert">
                  {errors.customer}
                </p>
              ) : (
                <p className="flow-help">
                  Tulis nama atau nomor meja supaya nota mudah dicocokkan.
                </p>
              )}
            </div>

            <fieldset className="flow-choices">
              <legend>Jenis pesanan</legend>
              {ORDER_TYPES.map((type) => (
                <label
                  className={cn(
                    "flow-choice",
                    form.type === type && "is-selected",
                  )}
                  key={type}
                >
                  <input
                    type="radio"
                    name="nota-type"
                    value={type}
                    checked={form.type === type}
                    onChange={() => updateForm("type", type)}
                  />
                  <span>
                    <strong>{ORDER_TYPE_LABELS[type]}</strong>
                    <small>{TYPE_HINT[type]}</small>
                  </span>
                </label>
              ))}
            </fieldset>

            <div className="nota-form-items">
              <ItemsEditor
                items={form.items}
                errors={errors.items}
                onChange={updateItems}
              />
              {errors.general ? (
                <p className="flow-error" role="alert">
                  {errors.general}
                </p>
              ) : null}
            </div>

            <div className="flow-field">
              <label htmlFor="nota-note">Catatan tambahan</label>
              <textarea
                id="nota-note"
                value={form.note}
                onChange={(event) => updateForm("note", event.target.value)}
                placeholder="Contoh: Sambal dipisah, tanpa kerupuk."
                aria-invalid={Boolean(errors.note)}
                aria-describedby={errors.note ? "nota-note-error" : undefined}
              />
              {errors.note ? (
                <p className="flow-error" id="nota-note-error" role="alert">
                  {errors.note}
                </p>
              ) : (
                <p className="flow-help">Boleh dikosongkan. Maksimal 120 huruf.</p>
              )}
            </div>

            <div className="flow-field nota-photo-field">
              <span className="flow-field-label">Foto nota (opsional)</span>
              <label className="nota-upload" htmlFor="nota-photo">
                <span className="nota-upload-icon">
                  <Icon name="receipt" size={20} />
                </span>
                <span>
                  <strong>
                    {photoName || "Pilih foto nota dari perangkat"}
                  </strong>
                  <small>
                    JPG atau PNG, maksimal 5 MB. Hanya untuk pratinjau.
                  </small>
                </span>
                <span className="nota-upload-action">
                  {photoUrl ? "Ganti foto" : "Pilih foto"}
                </span>
                <input
                  id="nota-photo"
                  className="nota-file"
                  type="file"
                  accept="image/*"
                  onChange={onPhotoChange}
                />
              </label>
              {photoError ? (
                <p className="flow-error" role="alert">
                  {photoError}
                </p>
              ) : null}
              {photoUrl ? (
                <div className="nota-photo-preview">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoUrl}
                    alt={`Pratinjau ${photoName}`}
                    width={82}
                    height={82}
                  />
                  <div>
                    <strong>{photoName}</strong>
                    <p>Foto tidak diunggah dan tidak dibaca PAS.</p>
                    <button
                      type="button"
                      className="flow-btn flow-btn--ghost is-small"
                      onClick={() => {
                        setPhotoUrl(null);
                        setPhotoName("");
                      }}
                    >
                      <Icon name="close" size={16} />
                      Hapus pratinjau
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </form>

        <aside className="nota-aside">
          <div className="flow-card flow-card--soft nota-summary">
            <div className="flow-card-head">
              <div>
                <p className="nota-form-eyebrow">Ringkasan</p>
                <h2>Nota yang akan disimpan</h2>
              </div>
              <span className="flow-chip is-info">
                {form.items.reduce(
                  (sum, item) => sum + (parseQuantity(item.qty) ?? 0),
                  0,
                )}{" "}
                porsi
              </span>
            </div>

            <dl className="nota-summary-list">
              <div>
                <dt>Kode nota</dt>
                <dd>{nextOrderCode(notes, "#N-")}</dd>
              </div>
              <div>
                <dt>Jenis</dt>
                <dd>{ORDER_TYPE_LABELS[form.type]}</dd>
              </div>
              <div>
                <dt>Pelanggan</dt>
                <dd>{form.customer.trim() || "Belum diisi"}</dd>
              </div>
            </dl>

            <ul className="nota-summary-items">
              {form.items.length === 0 ? (
                <li className="nota-summary-empty">Belum ada menu.</li>
              ) : (
                form.items.map((item) => (
                  <li key={item.id}>
                    <span>
                      {item.qty || "0"}× {menuName(item.menuId)}
                    </span>
                  </li>
                ))
              )}
            </ul>

            <p className="nota-summary-total">
              <span>Perkiraan total</span>
              <strong>{formatRupiah(draftTotal(form.items))}</strong>
            </p>
          </div>

          <div className="flow-card nota-guide">
            <h2>
              <Icon name="bulb" size={16} />
              Cara mencatat nota
            </h2>
            <ol>
              <li>
                <span>1</span>
                <p>
                  <strong>Tulis isi nota.</strong> Salin menu dan jumlahnya
                  persis seperti di kertas.
                </p>
              </li>
              <li>
                <span>2</span>
                <p>
                  <strong>Periksa sebelum simpan.</strong> Pastikan nama meja dan
                  jumlah porsi tidak tertukar.
                </p>
              </li>
              <li>
                <span>3</span>
                <p>
                  <strong>Tandai sudah dicatat.</strong> Nota yang sudah masuk
                  order tidak perlu dicek lagi.
                </p>
              </li>
            </ol>
          </div>
        </aside>

        <div className="flow-savebar">
          <div>
            <strong>
              {form.items.length} menu · {formatRupiah(draftTotal(form.items))}
            </strong>
            <span>
              Nota disimpan sebagai catatan baru, bukan order aktif
            </span>
          </div>
          <button
            type="submit"
            form="nota-form"
            className="flow-btn flow-btn--primary"
            disabled={saving}
          >
            {saving ? "Menyimpan nota…" : "Simpan nota"}
            <Icon
              name={saving ? "refresh" : "check"}
              size={16}
              className={saving ? "flow-spin" : undefined}
            />
          </button>
        </div>
      </div>

      <section className="nota-list-section" aria-labelledby="nota-list-title">
        <div className="flow-section-head">
          <div>
            <h2 id="nota-list-title">Nota hari ini</h2>
            <p>Nota tersimpan paling atas. Tandai setelah masuk ke order.</p>
          </div>
          <div className="flow-tabs" aria-label="Saring nota">
            {FILTERS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={cn("flow-tab", filter === tab.id && "is-active")}
                aria-pressed={filter === tab.id}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
                <span className="flow-tab-count">{counts[tab.id]}</span>
              </button>
            ))}
          </div>
        </div>

        {visibleNotes.length === 0 ? (
          <div className="flow-empty">
            <span className="flow-empty-icon">
              <Icon name="receipt" size={20} />
            </span>
            <strong>Belum ada nota di saringan ini.</strong>
            <p>
              Coba pilih “Semua nota” atau simpan nota baru lewat formulir di
              atas.
            </p>
          </div>
        ) : (
          <ul className="nota-list">
            {visibleNotes.map((note) => (
              <li
                className={cn(
                  "flow-card nota-item",
                  note.status === "baru" && "is-new",
                )}
                key={note.id}
              >
                <div className="nota-item-top">
                  <span className="nota-item-code">{note.code}</span>
                  <span
                    className={cn(
                      "flow-chip",
                      note.status === "baru" ? "is-warn" : "is-ok",
                    )}
                  >
                    {note.status === "baru" ? "Perlu dicek" : "Sudah dicatat"}
                  </span>
                  {note.demo ? (
                    <span className="flow-chip is-neutral">Contoh</span>
                  ) : (
                    <span className="flow-chip is-info">Baru saja</span>
                  )}
                </div>

                <div className="nota-item-main">
                  <h3>{note.customer}</h3>
                  <p>
                    {ORDER_TYPE_LABELS[note.type]} ·{" "}
                    {formatOrderItems(note.items)} · {orderPortions(note.items)}{" "}
                    porsi
                  </p>
                  {note.note ? (
                    <p className="nota-item-note">
                      <Icon name="info" size={16} />
                      {note.note}
                    </p>
                  ) : null}
                </div>

                <div className="nota-item-side">
                  <strong>{formatRupiah(orderTotal(note.items))}</strong>
                  <span>{note.timeLabel}</span>
                  {note.status === "baru" ? (
                    <button
                      type="button"
                      className="flow-btn flow-btn--soft is-small"
                      onClick={() => markRecorded(note)}
                    >
                      <Icon name="check" size={16} />
                      Tandai sudah dicatat
                    </button>
                  ) : (
                    <span className="nota-item-done">
                      <Icon name="check" size={16} />
                      Tercatat
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="flow-note">
        Nota di halaman ini belum terhubung ke order atau catatan harian.
        Penyimpanan bersama menunggu koneksi data PAS.
      </p>
    </section>
  );
}
