"use client";

import { useId, useRef } from "react";
import { Icon } from "@/components/icons";
import { DEMO_MENUS, formatRupiah } from "@/lib/menu";
import {
  draftSubtotal,
  draftTotal,
  parseQuantity,
  type DraftItem,
} from "@/lib/order";

export default function ItemsEditor({
  items,
  errors,
  onChange,
}: {
  items: DraftItem[];
  errors: Record<string, string>;
  onChange: (items: DraftItem[]) => void;
}) {
  const baseId = useId();
  const nextId = useRef(items.length + 1);
  const total = draftTotal(items);
  const portions = items.reduce(
    (sum, item) => sum + (parseQuantity(item.qty) ?? 0),
    0,
  );

  const update = (id: string, patch: Partial<DraftItem>) => {
    onChange(
      items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const add = () => {
    const used = new Set(items.map((item) => item.menuId));
    const nextMenu =
      DEMO_MENUS.find((menu) => !used.has(menu.id)) ?? DEMO_MENUS[0];
    onChange([
      ...items,
      {
        id: `${baseId}-item-${nextId.current++}`,
        menuId: nextMenu.id,
        qty: "1",
      },
    ]);
  };

  const remove = (id: string) => {
    onChange(items.filter((item) => item.id !== id));
  };

  return (
    <div className="items-editor">
      <div className="items-editor-head">
        <span className="items-editor-title">Menu pesanan</span>
        <span className="items-editor-count">{portions} porsi</span>
      </div>

      {items.length === 0 ? (
        <p className="items-editor-empty">
          Belum ada menu. Tambahkan satu menu untuk mulai mencatat pesanan.
        </p>
      ) : null}

      <div className="items-rows">
        {items.map((item, index) => {
          const error = errors[item.id];
          const menuField = `${baseId}-menu-${item.id}`;
          const qtyField = `${baseId}-qty-${item.id}`;
          return (
            <div className="items-row" key={item.id}>
              <div className="items-row-main">
                <label htmlFor={menuField}>Menu {index + 1}</label>
                <select
                  id={menuField}
                  value={item.menuId}
                  onChange={(event) =>
                    update(item.id, { menuId: event.target.value })
                  }
                >
                  {DEMO_MENUS.map((menu) => (
                    <option key={menu.id} value={menu.id}>
                      {menu.name} · {formatRupiah(menu.price)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="items-row-qty">
                <label htmlFor={qtyField}>Jumlah</label>
                <div className="flow-input-suffix">
                  <input
                    id={qtyField}
                    type="text"
                    inputMode="numeric"
                    value={item.qty}
                    onChange={(event) =>
                      update(item.id, { qty: event.target.value })
                    }
                    placeholder="1"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${qtyField}-error` : undefined}
                  />
                  <span aria-hidden="true">porsi</span>
                </div>
              </div>

              <div className="items-row-price">
                <span>Subtotal</span>
                <strong>{formatRupiah(draftSubtotal(item))}</strong>
              </div>

              <button
                type="button"
                className="items-row-remove"
                onClick={() => remove(item.id)}
                aria-label={`Hapus menu ${index + 1}`}
                disabled={items.length <= 1}
              >
                <Icon name="close" size={16} />
              </button>

              {error ? (
                <p className="flow-error items-row-error" id={`${qtyField}-error`} role="alert">
                  {error}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="items-editor-foot">
        <button
          type="button"
          className="flow-btn flow-btn--ghost is-small"
          onClick={add}
          disabled={items.length >= DEMO_MENUS.length}
        >
          <Icon name="plus" size={16} />
          {items.length >= DEMO_MENUS.length
            ? "Semua menu sudah dipakai"
            : "Tambah menu"}
        </button>
        <p className="items-editor-total">
          <span>Total pesanan</span>
          <strong>{formatRupiah(total)}</strong>
        </p>
      </div>
    </div>
  );
}
