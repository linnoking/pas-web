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
  ORDER_TYPES,
  ORDER_TYPE_LABELS,
  parseQuantity,
  type DraftItem,
  type OrderStatus,
  type OrderType,
} from "@/lib/order";
import "./nota.css";

type StoredNotaItem = {
  menuId: string;
  name: string;
  qty: number;
  price: number;
};

type StoredNota = {
  id: string;
  code: string;
  customer: string;
  order_type: OrderType;
  status: OrderStatus;
  note: string;
  items: StoredNotaItem[];
  created_at: string;
};

type NotaFilter = "semua" | "perlu" | "sudah";

const FILTERS: Array<{ id: NotaFilter; label: string }> = [
  { id: "semua", label: "Semua nota" },
  { id: "perlu", label: "Perlu dicek" },
  { id: "sudah", label: "Sudah dicatat" },
];

export default function NotaMasuk() {
  const nextDraft = useRef(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [menus, setMenus] = useState<EditorMenuOption[]>([]);
  const [notes, setNotes] = useState<StoredNota[]>([]);
  const [filter, setFilter] = useState<NotaFilter>("semua");
  const [customer, setCustomer] = useState("");
  const [orderType, setOrderType] = useState<OrderType>("dine-in");
  const [noteText, setNoteText] = useState("");
  const [items, setItems] = useState<DraftItem[]>([]);
  const [customerError, setCustomerError] = useState("");
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/orders?kind=nota", { cache: "no-store" });
        if (!active) return;
        if (res.status === 401) {
          setLoadError("Silakan masuk ke akun Anda untuk mencatat nota masuk.");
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
          orders?: StoredNota[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          throw new Error(body.error ?? "Gagal memuat data nota.");
        }
        const menuOpts: EditorMenuOption[] = (body.menus ?? []).map((m) => ({
          id: m.id,
          name: m.name,
          price: Number(m.selling_price ?? m.price ?? 0),
        }));
        setMenus(menuOpts);
        setNotes(body.orders ?? []);
        setItems((prev) =>
          prev.length > 0 || menuOpts.length === 0
            ? prev
            : [{ id: "nota-draft-0", menuId: menuOpts[0].id, qty: "1" }],
        );
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : "Gagal memuat nota.",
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
      semua: notes.length,
      perlu: notes.filter((n) => n.status !== "selesai").length,
      sudah: notes.filter((n) => n.status === "selesai").length,
    }),
    [notes],
  );

  const visibleNotes = useMemo(
    () =>
      notes.filter((n) => {
        if (filter === "perlu") return n.status !== "selesai";
        if (filter === "sudah") return n.status === "selesai";
        return true;
      }),
    [filter, notes],
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;

    const cleanCustomer = customer.trim() || "Pelanggan langsung";
    const nextItemErrs: Record<string, string> = {};
    const validItems: StoredNotaItem[] = [];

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

    if (Object.keys(nextItemErrs).length > 0 || validItems.length === 0) {
      setItemErrors(nextItemErrs);
      return;
    }
    setItemErrors({});
    setCustomerError("");

    setSaving(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "nota",
          customer: cleanCustomer,
          order_type: orderType,
          status: "baru",
          note: noteText.trim(),
          items: validItems,
        }),
      });
      const body = (await res.json()) as { order?: StoredNota; error?: string };
      if (!res.ok || !body.order) {
        throw new Error(body.error ?? "Gagal menyimpan nota.");
      }

      setNotes((prev) => [body.order!, ...prev]);
      setCustomer("");
      setNoteText("");
      if (menus.length > 0) {
        setItems([
          {
            id: `nota-draft-${nextDraft.current++}`,
            menuId: menus[0].id,
            qty: "1",
          },
        ]);
      }
      setToast(`Nota ${body.order.code} tersimpan ke database Supabase.`);
    } catch (err) {
      setCustomerError(
        err instanceof Error ? err.message : "Gagal menyimpan nota.",
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleDone = async (nota: StoredNota) => {
    const nextStatus: OrderStatus =
      nota.status === "selesai" ? "baru" : "selesai";
    const res = await fetch(`/api/orders/${nota.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const body = (await res.json()) as { order?: StoredNota };
      if (body.order) {
        setNotes((prev) =>
          prev.map((n) => (n.id === nota.id ? body.order! : n)),
        );
      }
    }
  };

  const deleteNota = async (nota: StoredNota) => {
    const res = await fetch(`/api/orders/${nota.id}`, { method: "DELETE" });
    if (res.ok) {
      setNotes((prev) => prev.filter((n) => n.id !== nota.id));
      setToast(`Nota ${nota.code} dihapus.`);
    }
  };

  return (
    <section className="flow flow--wide nota-page">
      <PageHead
        eyebrow="Catat · Nota masuk"
        title="Catat nota masuk"
        lede="Rekap nota penjualan harian untuk mempermudah pengecekan stok dan omzet."
        side={
          <span className="flow-badge">
            <Icon name="receipt" size={16} />
            <strong>{notes.length}</strong> nota tersimpan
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
                Tambahkan menu di Kelola Menu terlebih dahulu untuk mulai
                mencatat nota.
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
                <h2>Input nota baru</h2>
                <p>Pilih menu dan jumlah dari daftar menu usaha Anda.</p>
              </div>
            </div>

            <div className="flow-grid-2" style={{ marginBottom: 14 }}>
              <div className="flow-field">
                <label htmlFor="nota-customer">Nama / keterangan nota</label>
                <input
                  id="nota-customer"
                  type="text"
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                  placeholder="Contoh: Nota pagi #1 / Pelanggan langsung"
                />
                {customerError ? (
                  <p className="flow-error">{customerError}</p>
                ) : null}
              </div>

              <div className="flow-field">
                <label htmlFor="nota-type">Saluran</label>
                <select
                  id="nota-type"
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
              <label htmlFor="nota-note">Catatan tambahan (opsional)</label>
              <input
                id="nota-note"
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Contoh: Pembayaran QRIS"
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
                {saving ? "Menyimpan..." : "Simpan nota"}
              </button>
            </div>
          </form>

          <div
            className="flow-tabs"
            style={{ marginTop: 18, marginBottom: 14 }}
            aria-label="Filter nota"
          >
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

          {visibleNotes.length === 0 ? (
            <div className="flow-card">
              <p className="flow-help">Belum ada nota tersimpan.</p>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {visibleNotes.map((nota) => {
                const total = (nota.items ?? []).reduce(
                  (sum, it) => sum + it.qty * it.price,
                  0,
                );
                return (
                  <article key={nota.id} className="flow-card">
                    <div className="flow-card-head">
                      <div>
                        <h2>
                          {nota.code} · {nota.customer}
                        </h2>
                        <p>
                          {(nota.items ?? [])
                            .map((it) => `${it.qty}x ${it.name}`)
                            .join(", ")}
                        </p>
                      </div>
                      <strong
                        style={{
                          fontSize: 16,
                          color: "var(--primary-strong)",
                        }}
                      >
                        {formatRupiah(total)}
                      </strong>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <span
                        className={cn(
                          "flow-pill",
                          nota.status === "selesai" ? "is-ok" : "is-warn",
                        )}
                      >
                        {nota.status === "selesai"
                          ? "Sudah dicatat"
                          : "Perlu dicek"}
                      </span>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => void toggleDone(nota)}
                          className="flow-btn flow-btn--soft is-small"
                        >
                          {nota.status === "selesai"
                            ? "Tandai perlu dicek"
                            : "Tandai sudah dicatat"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteNota(nota)}
                          className="flow-btn flow-btn--danger is-small"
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
        </>
      )}
    </section>
  );
}
