"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import PageHead, { FlowToast } from "@/components/pages/PageHead";
import ItemsEditor from "@/components/pages/ItemsEditor";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/menu";
import {
  DEMO_ORDERS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  ORDER_TYPES,
  ORDER_TYPE_LABELS,
  draftTotal,
  formatOrderItems,
  nextOrderCode,
  nextOrderStatus,
  orderPortions,
  orderTotal,
  parseQuantity,
  validateSaleForm,
  type DraftItem,
  type Order,
  type OrderStatus,
  type OrderType,
  type SaleFormErrors,
  type SaleFormValues,
} from "@/lib/order";
import "./order.css";

type BoardFilter = "semua" | "aktif" | "preorder" | "selesai";

const FILTERS: Array<{ id: BoardFilter; label: string }> = [
  { id: "semua", label: "Semua" },
  { id: "aktif", label: "Sedang jalan" },
  { id: "preorder", label: "Pre-order" },
  { id: "selesai", label: "Selesai" },
];

const TYPE_HINT: Record<OrderType, string> = {
  "dine-in": "Makan di warung",
  takeaway: "Dibungkus",
  preorder: "Diambil nanti",
};

const TYPE_TONE: Record<OrderType, string> = {
  "dine-in": "is-info",
  takeaway: "is-neutral",
  preorder: "is-warn",
};

const STATUS_HINT: Record<OrderStatus, string> = {
  baru: "Belum diproses",
  disiapkan: "Sedang dibuat",
  selesai: "Sudah diberikan",
};

function emptyForm(items: DraftItem[]): SaleFormValues {
  return {
    customer: "",
    type: "dine-in",
    note: "",
    items,
  };
}

function matchesFilter(order: Order, filter: BoardFilter) {
  if (filter === "aktif") {
    return order.status !== "selesai" && order.type !== "preorder";
  }
  if (filter === "preorder") return order.type === "preorder";
  if (filter === "selesai") return order.status === "selesai";
  return true;
}

export default function OrderBoard() {
  const formRef = useRef<HTMLFormElement>(null);
  const nextDraft = useRef(1);
  const [orders, setOrders] = useState<Order[]>(DEMO_ORDERS);
  const [filter, setFilter] = useState<BoardFilter>("semua");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<SaleFormValues>(() =>
    emptyForm([{ id: "order-draft-0", menuId: "ayam-geprek", qty: "1" }]),
  );
  const [errors, setErrors] = useState<SaleFormErrors>({ items: {} });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const counts = useMemo(
    () => ({
      semua: orders.length,
      aktif: orders.filter((order) => matchesFilter(order, "aktif")).length,
      preorder: orders.filter((order) => matchesFilter(order, "preorder")).length,
      selesai: orders.filter((order) => matchesFilter(order, "selesai")).length,
    }),
    [orders],
  );

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    return orders.filter((order) => {
      if (!matchesFilter(order, filter)) return false;
      if (!query) return true;
      return [order.customer, order.code, order.note, formatOrderItems(order.items)]
        .join(" ")
        .toLocaleLowerCase("id-ID")
        .includes(query);
    });
  }, [filter, orders, search]);

  const columns = useMemo(
    () =>
      ORDER_STATUSES.map((status) => ({
        status,
        list: visible.filter((order) => order.status === status),
      })),
    [visible],
  );

  const makeDraft = (): DraftItem => ({
    id: `order-draft-${nextDraft.current++}`,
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
      const order: Order = {
        id: `order-${Date.now()}`,
        code: nextOrderCode(orders),
        customer: result.value.customer,
        type: result.value.type,
        items: result.value.items,
        status: "baru",
        note: result.value.note,
        timeLabel: `Hari ini · ${time}`,
        source: "manual",
      };
      setOrders((prev) => [order, ...prev]);
      setForm(emptyForm([makeDraft()]));
      setErrors({ items: {} });
      setFilter("semua");
      setSearch("");
      setSaving(false);
      setToast(`Order ${order.code} masuk ke kolom Baru di halaman ini.`);
    }, 430);
  };

  const advance = (order: Order) => {
    const next = nextOrderStatus(order.status);
    if (!next) return;
    setOrders((prev) =>
      prev.map((item) =>
        item.id === order.id ? { ...item, status: next } : item,
      ),
    );
    setToast(
      `Order ${order.code} dipindah ke “${ORDER_STATUS_LABELS[next]}”.`,
    );
  };

  return (
    <section className="flow flow--wide order-page">
      <PageHead
        eyebrow="Hasil · Order"
        title="Papan order hari ini"
        lede="Catat order baru, pantau yang sedang disiapkan, dan tandai yang sudah selesai. Pre-order besok ikut terlihat supaya tidak terlewat."
        side={
          <span className="flow-badge">
            <Icon name="bag" size={16} />
            <strong>{counts.preorder}</strong> pre-order besok
          </span>
        }
      />

      <p className="flow-demo">
        <Icon name="info" size={16} />
        <span>
          Papan ini berisi contoh order Warung Bu Sari. Order baru dan perubahan
          status hanya bertahan selama halaman ini terbuka.
        </span>
      </p>

      {toast ? <FlowToast>{toast}</FlowToast> : null}

      <div className="order-layout">
        <form
          className="flow-card order-form"
          id="order-form"
          ref={formRef}
          onSubmit={submit}
          noValidate
          aria-busy={saving}
        >
          <header className="flow-card-head">
            <div>
              <p className="order-form-eyebrow">Order baru</p>
              <h2>Buat pesanan</h2>
              <p>Isi pelanggan, jenis pesanan, dan menu yang dipesan.</p>
            </div>
            <span className="flow-chip is-info">{nextOrderCode(orders)}</span>
          </header>

          <div className="order-form-fields">
            <div className="flow-field">
              <label htmlFor="order-customer">Nama pelanggan atau nomor meja</label>
              <input
                id="order-customer"
                type="text"
                value={form.customer}
                onChange={(event) => updateForm("customer", event.target.value)}
                placeholder="Contoh: Meja 2 atau Pak Joko"
                autoComplete="off"
                aria-invalid={Boolean(errors.customer)}
                aria-describedby={
                  errors.customer ? "order-customer-error" : undefined
                }
              />
              {errors.customer ? (
                <p className="flow-error" id="order-customer-error" role="alert">
                  {errors.customer}
                </p>
              ) : (
                <p className="flow-help">
                  Nama atau nomor meja dipakai untuk memanggil pesanan.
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
                    name="order-type"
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

            <div className="order-form-items">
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
              <label htmlFor="order-note">Catatan untuk dapur</label>
              <textarea
                id="order-note"
                value={form.note}
                onChange={(event) => updateForm("note", event.target.value)}
                placeholder="Contoh: Sambal dipisah, tanpa kerupuk."
                aria-invalid={Boolean(errors.note)}
                aria-describedby={errors.note ? "order-note-error" : undefined}
              />
              {errors.note ? (
                <p className="flow-error" id="order-note-error" role="alert">
                  {errors.note}
                </p>
              ) : (
                <p className="flow-help">Boleh dikosongkan. Maksimal 120 huruf.</p>
              )}
            </div>
          </div>
        </form>

        <aside className="order-aside">
          <div className="flow-card flow-card--soft order-summary">
            <div className="flow-card-head">
              <div>
                <p className="order-form-eyebrow">Ringkasan</p>
                <h2>Order yang akan dibuat</h2>
              </div>
              <span className="flow-chip is-info">
                {form.items.reduce(
                  (sum, item) => sum + (parseQuantity(item.qty) ?? 0),
                  0,
                )}{" "}
                porsi
              </span>
            </div>

            <dl className="order-summary-list">
              <div>
                <dt>Kode order</dt>
                <dd>{nextOrderCode(orders)}</dd>
              </div>
              <div>
                <dt>Pelanggan</dt>
                <dd>{form.customer.trim() || "Belum diisi"}</dd>
              </div>
              <div>
                <dt>Jenis</dt>
                <dd>{ORDER_TYPE_LABELS[form.type]}</dd>
              </div>
            </dl>

            <p className="order-summary-total">
              <span>Total pesanan</span>
              <strong>{formatRupiah(draftTotal(form.items))}</strong>
            </p>
          </div>

          <div className="flow-card order-guide">
            <h2>
              <Icon name="bag" size={16} />
              Alur status
            </h2>
            <ol>
              {ORDER_STATUSES.map((status) => (
                <li key={status}>
                  <span
                    className={cn(
                      "order-guide-dot",
                      status === "baru" && "is-new",
                      status === "disiapkan" && "is-prep",
                      status === "selesai" && "is-done",
                    )}
                  />
                  <p>
                    <strong>{ORDER_STATUS_LABELS[status]}</strong>
                    {STATUS_HINT[status]}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </aside>

        <div className="flow-savebar">
          <div>
            <strong>
              {form.items.length} menu · {formatRupiah(draftTotal(form.items))}
            </strong>
            <span>Order baru masuk ke kolom Baru</span>
          </div>
          <button
            type="submit"
            form="order-form"
            className="flow-btn flow-btn--primary"
            disabled={saving}
          >
            {saving ? "Menyimpan order…" : "Simpan order"}
            <Icon
              name={saving ? "refresh" : "check"}
              size={16}
              className={saving ? "flow-spin" : undefined}
            />
          </button>
        </div>
      </div>

      <section className="order-board-section" aria-labelledby="order-board-title">
        <div className="order-board-head">
          <div>
            <h2 id="order-board-title">Papan order</h2>
            <p>
              {visible.length} order tampil · pilih tombol di kartu untuk
              memindah status.
            </p>
          </div>
          <div className="order-search">
            <Icon name="search" size={16} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama, kode, atau menu"
              aria-label="Cari order"
            />
          </div>
        </div>

        <div className="flow-tabs order-filters" aria-label="Saring order">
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

        <div className="order-board" hidden={visible.length === 0}>
          {columns.map((column) => (
            <section className="order-column" key={column.status}>
              <header className="order-column-head">
                <h3>{ORDER_STATUS_LABELS[column.status]}</h3>
                <span>{column.list.length}</span>
              </header>

              {column.list.length === 0 ? (
                <p className="order-column-empty">
                  Tidak ada order di kolom ini.
                </p>
              ) : (
                <div className="order-column-cards">
                  {column.list.map((order) => {
                    const next = nextOrderStatus(order.status);
                    return (
                      <article
                        className={cn(
                          "order-card",
                          order.status === "selesai" && "is-done",
                        )}
                        key={order.id}
                      >
                        <div className="order-card-top">
                          <span className="order-card-code">{order.code}</span>
                          <span
                            className={cn("flow-chip", TYPE_TONE[order.type])}
                          >
                            {ORDER_TYPE_LABELS[order.type]}
                          </span>
                        </div>

                        <h3>{order.customer}</h3>
                        <p>{formatOrderItems(order.items)}</p>
                        {order.note ? (
                          <p className="order-card-note">
                            <Icon name="info" size={16} />
                            {order.note}
                          </p>
                        ) : null}

                        <dl className="order-card-meta">
                          <div>
                            <dt>Total</dt>
                            <dd>{formatRupiah(orderTotal(order.items))}</dd>
                          </div>
                          <div>
                            <dt>Porsi</dt>
                            <dd>{orderPortions(order.items)}</dd>
                          </div>
                        </dl>

                        <div className="order-card-foot">
                          <span className="order-card-time">
                            <Icon name="clock" size={16} />
                            {order.timeLabel}
                          </span>
                          {order.demo ? (
                            <span className="order-card-demo">Contoh</span>
                          ) : (
                            <span className="order-card-demo is-new">Baru</span>
                          )}
                        </div>

                        {next ? (
                          <button
                            type="button"
                            className="flow-btn flow-btn--soft is-small order-card-action"
                            onClick={() => advance(order)}
                          >
                            <Icon
                              name={next === "selesai" ? "check" : "arrow-right"}
                              size={16}
                            />
                            {next === "disiapkan"
                              ? "Mulai siapkan"
                              : "Tandai selesai"}
                          </button>
                        ) : (
                          <span className="order-card-done">
                            <Icon name="check" size={16} />
                            Sudah selesai
                          </span>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="flow-empty order-empty">
            <span className="flow-empty-icon">
              <Icon name="search" size={20} />
            </span>
            <strong>Tidak ada order yang cocok.</strong>
            <p>
              Coba hapus kata pencarian atau pilih saringan “Semua” untuk melihat
              seluruh order.
            </p>
          </div>
        ) : null}
      </section>

      <p className="flow-note">
        Order di halaman ini belum mengurangi stok atau masuk ke laporan.
        Penyimpanan bersama menunggu koneksi data PAS.
      </p>
    </section>
  );
}
