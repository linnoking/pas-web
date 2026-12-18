"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Icon } from "@/components/icons";
import PageHead, { FlowToast } from "@/components/pages/PageHead";
import ItemsEditor, {
  type EditorMenuOption,
} from "@/components/pages/ItemsEditor";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/menu";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  ORDER_TYPES,
  ORDER_TYPE_LABELS,
  nextOrderStatus,
  parseQuantity,
  type DraftItem,
  type OrderStatus,
  type OrderType,
} from "@/lib/order";
import "./order.css";

type StoredOrderItem = {
  menuId: string;
  name: string;
  qty: number;
  price: number;
};

type StoredOrder = {
  id: string;
  code: string;
  customer: string;
  order_type: OrderType;
  status: OrderStatus;
  note: string;
  items: StoredOrderItem[];
  created_at: string;
};

type BoardFilter = "semua" | "aktif" | "preorder" | "selesai";

const FILTERS: Array<{ id: BoardFilter; label: string }> = [
  { id: "semua", label: "Semua" },
  { id: "aktif", label: "Sedang jalan" },
  { id: "preorder", label: "Pre-order" },
  { id: "selesai", label: "Selesai" },
];

const TYPE_TONE: Record<OrderType, string> = {
  "dine-in": "is-info",
  takeaway: "is-neutral",
  preorder: "is-warn",
};

function matchesFilter(order: StoredOrder, filter: BoardFilter) {
  if (filter === "aktif") {
    return order.status !== "selesai" && order.order_type !== "preorder";
  }
  if (filter === "preorder") return order.order_type === "preorder";
  if (filter === "selesai") return order.status === "selesai";
  return true;
}

function formatTime(iso: string) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function OrderBoard() {
  const nextDraft = useRef(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [menus, setMenus] = useState<EditorMenuOption[]>([]);
  const [orders, setOrders] = useState<StoredOrder[]>([]);
  const [filter, setFilter] = useState<BoardFilter>("semua");
  const [search, setSearch] = useState("");
  const [customer, setCustomer] = useState("");
  const [orderType, setOrderType] = useState<OrderType>("preorder");
  const [note, setNote] = useState("");
  const [items, setItems] = useState<DraftItem[]>([]);
  const [customerError, setCustomerError] = useState("");
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/orders?kind=order", {
          cache: "no-store",
        });
        if (!active) return;
        if (res.status === 401) {
          setLoadError("Silakan masuk ke akun Anda untuk mengelola pesanan.");
          setLoading(false);
          return;
        }
        const body = (await res.json()) as {
          menus?: Array<{
            id: string;
            name: string;
            selling_price?: number | null;
            price?: number | null;
          }>;
          orders?: StoredOrder[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          throw new Error(body.error ?? "Gagal memuat data pesanan.");
        }

        const menuOpts: EditorMenuOption[] = (body.menus ?? []).map((m) => ({
          id: m.id,
          name: m.name,
          price: Number(m.selling_price ?? m.price ?? 0),
        }));
        setMenus(menuOpts);
        setOrders(body.orders ?? []);
        setItems((prev) =>
          prev.length > 0 || menuOpts.length === 0
            ? prev
            : [{ id: "order-draft-0", menuId: menuOpts[0].id, qty: "1" }],
        );
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : "Gagal memuat data pesanan.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(
    () => ({
      semua: orders.length,
      aktif: orders.filter((o) => matchesFilter(o, "aktif")).length,
      preorder: orders.filter((o) => matchesFilter(o, "preorder")).length,
      selesai: orders.filter((o) => matchesFilter(o, "selesai")).length,
    }),
    [orders],
  );

  const visible = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("id-ID");
    return orders.filter((o) => {
      if (!matchesFilter(o, filter)) return false;
      if (!q) return true;
      const itemsText = (o.items ?? []).map((i) => i.name).join(" ");
      return [o.customer, o.code, o.note, itemsText]
        .join(" ")
        .toLocaleLowerCase("id-ID")
        .includes(q);
    });
  }, [filter, orders, search]);

  const columns = useMemo(
    () =>
      ORDER_STATUSES.map((status) => ({
        status,
        list: visible.filter((o) => o.status === status),
      })),
    [visible],
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;

    const cleanCustomer = customer.trim();
    const nextItemErrs: Record<string, string> = {};
    const validItems: StoredOrderItem[] = [];

    for (const draft of items) {
      const qty = parseQuantity(draft.qty);
      const menu = menus.find((m) => m.id === draft.menuId);
      if (!qty || qty <= 0) {
        nextItemErrs[draft.id] = "Isi jumlah minimal 1.";
      } else if (menu) {
        validItems.push({
          menuId: menu.id,
          name: menu.name,
          qty,
          price: menu.price,
        });
      }
    }

    if (!cleanCustomer) {
      setCustomerError("Nama pemesan wajib diisi.");
      return;
    }
    setCustomerError("");

    if (Object.keys(nextItemErrs).length > 0 || validItems.length === 0) {
      setItemErrors(nextItemErrs);
      return;
    }
    setItemErrors({});

    setSaving(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "order",
          customer: cleanCustomer,
          order_type: orderType,
          status: "baru",
          note: note.trim(),
          items: validItems,
        }),
      });
      const body = (await res.json()) as {
        order?: StoredOrder;
        error?: string;
      };
      if (!res.ok || !body.order) {
        throw new Error(body.error ?? "Gagal menyimpan pesanan.");
      }

      setOrders((prev) => [body.order!, ...prev]);
      setCustomer("");
      setNote("");
      if (menus.length > 0) {
        setItems([
          {
            id: `order-draft-${nextDraft.current++}`,
            menuId: menus[0].id,
            qty: "1",
          },
        ]);
      }
      setToast(`Pesanan ${body.order.code} tersimpan ke database Supabase.`);
    } catch (err) {
      setCustomerError(
        err instanceof Error ? err.message : "Gagal menyimpan pesanan.",
      );
    } finally {
      setSaving(false);
    }
  };

  const advanceStatus = async (order: StoredOrder) => {
    const next = nextOrderStatus(order.status);
    if (!next) return;
    const res = await fetch(`/api/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      const body = (await res.json()) as { order?: StoredOrder };
      if (body.order) {
        setOrders((prev) =>
          prev.map((o) => (o.id === order.id ? body.order! : o)),
        );
        setToast(
          `${order.code} diubah ke status ${ORDER_STATUS_LABELS[next]}.`,
        );
      }
    }
  };

  const removeOrder = async (order: StoredOrder) => {
    const res = await fetch(`/api/orders/${order.id}`, { method: "DELETE" });
    if (res.ok) {
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      setToast(`${order.code} dihapus.`);
    }
  };

  return (
    <section className="flow flow--wide order-page">
      <PageHead
        eyebrow="Catat · Pesanan & PO"
        title="Daftar pesanan & pre-order"
        lede="Catat pesanan dan pre-order masuk untuk memantau pesanan. Data ini belum dipakai dalam saran produksi."
        side={
          <span className="flow-badge">
            <Icon name="bag" size={16} />
            <strong>{orders.length}</strong> pesanan tercatat
          </span>
        }
      />

      {toast ? <FlowToast>{toast}</FlowToast> : null}

      {loadError ? (
        <div className="flow-card">
          <p className="flow-error">{loadError}</p>
        </div>
      ) : loading ? (
        <div className="pas-skeleton-stack" aria-busy="true">
          <div className="pas-skeleton-block" style={{ height: 240 }} />
          <div className="pas-skeleton-block" style={{ height: 140 }} />
        </div>
      ) : menus.length === 0 ? (
        <div className="flow-card">
          <div className="flow-card-head">
            <div>
              <h2>Belum ada menu usaha</h2>
              <p>
                Tambahkan minimal satu menu di Kelola Menu agar Anda bisa
                mencatat pesanan dan pre-order.
              </p>
            </div>
            <Link href="/usaha/menu" className="flow-btn flow-btn--primary">
              Tambah menu
            </Link>
          </div>
        </div>
      ) : (
        <>
          <form className="flow-card" onSubmit={handleSubmit} noValidate>
            <div className="flow-card-head">
              <div>
                <h2>Tambah pesanan baru</h2>
                <p>Simpan pre-order atau pesanan aktif ke akun usaha Anda.</p>
              </div>
            </div>

            <div className="flow-grid-2" style={{ marginBottom: 14 }}>
              <div className="flow-field">
                <label htmlFor="order-customer">Nama pemesan</label>
                <input
                  id="order-customer"
                  type="text"
                  value={customer}
                  onChange={(e) => {
                    setCustomer(e.target.value);
                    setCustomerError("");
                  }}
                  placeholder="Contoh: Ibu Rina / Kantor Kecamatan"
                  aria-invalid={Boolean(customerError)}
                />
                {customerError ? (
                  <p className="flow-error">{customerError}</p>
                ) : null}
              </div>

              <div className="flow-field">
                <label htmlFor="order-type">Jenis pesanan</label>
                <select
                  id="order-type"
                  value={orderType}
                  onChange={(e) => setOrderType(e.target.value as OrderType)}
                >
                  {ORDER_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {ORDER_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <ItemsEditor
              items={items}
              errors={itemErrors}
              onChange={setItems}
              menus={menus}
            />

            <div className="flow-field" style={{ marginTop: 14 }}>
              <label htmlFor="order-note">Catatan (opsional)</label>
              <input
                id="order-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Diambil besok jam 11.00, sambal pisah"
              />
            </div>

            <div
              style={{
                marginTop: 16,
                display: "flex",
                justifyContent: "flex-end",
              }}
            >
              <button
                type="submit"
                disabled={saving}
                className="flow-btn flow-btn--primary"
              >
                {saving ? "Menyimpan..." : "Simpan pesanan"}
              </button>
            </div>
          </form>

          <div
            className="order-toolbar"
            style={{ marginTop: 18, marginBottom: 14 }}
          >
            <div className="flow-tabs" aria-label="Filter pesanan">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={cn("flow-tab", filter === f.id && "is-active")}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label} ({counts[f.id]})
                </button>
              ))}
            </div>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau menu..."
              className="order-search-input"
              style={{
                minHeight: 40,
                padding: "0 12px",
                borderRadius: 999,
                border: "1px solid var(--line)",
                background: "#fff",
                fontSize: 13,
              }}
            />
          </div>

          {visible.length === 0 ? (
            <div className="flow-card">
              <p className="flow-help">
                Belum ada pesanan tercatat untuk filter ini.
              </p>
            </div>
          ) : (
            <div className="flow-grid-3">
              {columns.map(({ status, list }) => (
                <div key={status} className="flow-card">
                  <div className="flow-card-head">
                    <h2>
                      {ORDER_STATUS_LABELS[status]} ({list.length})
                    </h2>
                  </div>
                  {list.length === 0 ? (
                    <p className="flow-help">Kosong</p>
                  ) : (
                    <div style={{ display: "grid", gap: 10 }}>
                      {list.map((order) => {
                        const orderTotalVal = (order.items ?? []).reduce(
                          (sum, it) => sum + it.qty * it.price,
                          0,
                        );
                        const next = nextOrderStatus(order.status);
                        return (
                          <article
                            key={order.id}
                            style={{
                              padding: 12,
                              borderRadius: 12,
                              border: "1px solid var(--line)",
                              background: "var(--paper)",
                              display: "grid",
                              gap: 6,
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 6,
                              }}
                            >
                              <strong style={{ fontSize: 13 }}>
                                {order.customer}
                              </strong>
                              <span
                                className={cn(
                                  "flow-pill",
                                  TYPE_TONE[order.order_type] ?? "is-neutral",
                                )}
                              >
                                {ORDER_TYPE_LABELS[order.order_type]}
                              </span>
                            </div>
                            <p style={{ fontSize: 11.5, color: "var(--mid)" }}>
                              {order.code} · {formatTime(order.created_at)}
                            </p>
                            <p style={{ fontSize: 12.5, color: "var(--ink)" }}>
                              {(order.items ?? [])
                                .map((it) => `${it.qty}x ${it.name}`)
                                .join(", ")}
                            </p>
                            {order.note ? (
                              <p
                                style={{
                                  fontSize: 11.5,
                                  color: "var(--muted)",
                                }}
                              >
                                Catatan: {order.note}
                              </p>
                            ) : null}
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginTop: 4,
                                gap: 6,
                              }}
                            >
                              <strong
                                style={{
                                  fontSize: 13,
                                  color: "var(--primary-strong)",
                                }}
                              >
                                {formatRupiah(orderTotalVal)}
                              </strong>
                              <div style={{ display: "flex", gap: 6 }}>
                                {next ? (
                                  <button
                                    type="button"
                                    onClick={() => void advanceStatus(order)}
                                    className="flow-btn flow-btn--soft is-small"
                                    style={{ minHeight: 32, padding: "0 10px" }}
                                  >
                                    {ORDER_STATUS_LABELS[next]}
                                  </button>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => void removeOrder(order)}
                                  className="flow-btn flow-btn--danger is-small"
                                  style={{ minHeight: 32, padding: "0 10px" }}
                                >
                                  Hapus
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
