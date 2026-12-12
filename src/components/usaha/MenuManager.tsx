"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import {
  DEMO_MENUS,
  EMPTY_MENU_FORM,
  formatRupiah,
  menuToForm,
  validateMenu,
  type Menu,
  type MenuErrors,
  type MenuField,
  type MenuFormValues,
} from "@/lib/menu";
import { cn } from "@/lib/cn";
import "./menu.css";

type FormMode = { type: "add" } | { type: "edit"; id: string };

function fieldId(base: string, field: MenuField) {
  return `${base}-${field}`;
}

function MenuForm({
  mode,
  menus,
  onCancel,
  onSave,
}: {
  mode: FormMode;
  menus: Menu[];
  onCancel: () => void;
  onSave: (value: Omit<Menu, "id">, id?: string) => Promise<void>;
}) {
  const baseId = useId();
  const editing = mode.type === "edit" ? menus.find((m) => m.id === mode.id) : null;
  const [values, setValues] = useState<MenuFormValues>(
    editing ? menuToForm(editing) : EMPTY_MENU_FORM,
  );
  const [errors, setErrors] = useState<MenuErrors>({});
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const setField = <K extends MenuField>(field: K, value: MenuFormValues[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const result = validateMenu(values, {
      menus,
      editingId: editing?.id,
    });
    if (!result.ok) {
      setErrors(result.errors);
      const first = Object.keys(result.errors)[0] as MenuField | undefined;
      if (first) {
        document.getElementById(fieldId(baseId, first))?.focus();
      }
      return;
    }
    setSaving(true);
    await onSave(result.value, editing?.id);
    setSaving(false);
  };

  return (
    <form className="menu-form" onSubmit={submit} noValidate aria-busy={saving}>
      <div className="menu-form-head">
        <div>
          <p className="menu-eyebrow">{editing ? "Ubah menu" : "Menu baru"}</p>
          <h2>{editing ? editing.name : "Tambah menu"}</h2>
        </div>
        <button
          type="button"
          className="menu-icon-btn"
          onClick={onCancel}
          aria-label="Tutup formulir menu"
        >
          <Icon name="close" size={20} />
        </button>
      </div>

      <p className="menu-helper">
        Data ini membantu PAS membuat saran yang lebih pas.
      </p>

      <div className="menu-fields">
        <div className="menu-field is-wide">
          <label htmlFor={fieldId(baseId, "name")}>Nama menu</label>
          <input
            ref={nameRef}
            id={fieldId(baseId, "name")}
            type="text"
            value={values.name}
            onChange={(event) => setField("name", event.target.value)}
            placeholder="Contoh: Ayam Geprek"
            autoComplete="off"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${baseId}-name-error` : undefined}
          />
          {errors.name ? (
            <p className="menu-error" id={`${baseId}-name-error`} role="alert">
              {errors.name}
            </p>
          ) : null}
        </div>

        <div className="menu-field">
          <label htmlFor={fieldId(baseId, "price")}>Harga jual</label>
          <div className="menu-input-prefix">
            <span aria-hidden="true">Rp</span>
            <input
              id={fieldId(baseId, "price")}
              type="text"
              inputMode="numeric"
              value={values.price}
              onChange={(event) => setField("price", event.target.value)}
              placeholder="15000"
              aria-invalid={Boolean(errors.price)}
            />
          </div>
          {errors.price ? (
            <p className="menu-error" role="alert">
              {errors.price}
            </p>
          ) : null}
        </div>

        <div className="menu-field">
          <label htmlFor={fieldId(baseId, "cost")}>Estimasi modal / HPP</label>
          <div className="menu-input-prefix">
            <span aria-hidden="true">Rp</span>
            <input
              id={fieldId(baseId, "cost")}
              type="text"
              inputMode="numeric"
              value={values.cost}
              onChange={(event) => setField("cost", event.target.value)}
              placeholder="8000"
              aria-invalid={Boolean(errors.cost)}
            />
          </div>
          {errors.cost ? (
            <p className="menu-error" role="alert">
              {errors.cost}
            </p>
          ) : null}
        </div>

        <div className="menu-field">
          <label htmlFor={fieldId(baseId, "shelfLifeDays")}>Masa jual</label>
          <div className="menu-input-suffix">
            <input
              id={fieldId(baseId, "shelfLifeDays")}
              type="text"
              inputMode="numeric"
              value={values.shelfLifeDays}
              onChange={(event) => setField("shelfLifeDays", event.target.value)}
              aria-invalid={Boolean(errors.shelfLifeDays)}
            />
            <span aria-hidden="true">hari</span>
          </div>
          {errors.shelfLifeDays ? (
            <p className="menu-error" role="alert">
              {errors.shelfLifeDays}
            </p>
          ) : (
            <p className="menu-help">1 sampai 7 hari, termasuk hari produksi.</p>
          )}
        </div>

        <div className="menu-field">
          <label htmlFor={fieldId(baseId, "capacity")}>
            Kapasitas produksi
          </label>
          <div className="menu-input-suffix">
            <input
              id={fieldId(baseId, "capacity")}
              type="text"
              inputMode="numeric"
              value={values.capacity}
              onChange={(event) => setField("capacity", event.target.value)}
              placeholder="120"
              aria-invalid={Boolean(errors.capacity)}
            />
            <span aria-hidden="true">porsi</span>
          </div>
          {errors.capacity ? (
            <p className="menu-error" role="alert">
              {errors.capacity}
            </p>
          ) : null}
        </div>

        <div className="menu-field">
          <label htmlFor={fieldId(baseId, "minBatch")}>Batch minimum</label>
          <div className="menu-input-suffix">
            <input
              id={fieldId(baseId, "minBatch")}
              type="text"
              inputMode="numeric"
              value={values.minBatch}
              onChange={(event) => setField("minBatch", event.target.value)}
              placeholder="10"
              aria-invalid={Boolean(errors.minBatch)}
            />
            <span aria-hidden="true">porsi</span>
          </div>
          {errors.minBatch ? (
            <p className="menu-error" role="alert">
              {errors.minBatch}
            </p>
          ) : null}
        </div>
      </div>

      <div className="menu-form-foot">
        <button
          type="button"
          role="switch"
          aria-checked={values.active}
          className={cn("menu-switch", values.active && "is-on")}
          onClick={() => setField("active", !values.active)}
        >
          <span className="menu-switch-track" aria-hidden="true">
            <span className="menu-switch-thumb" />
          </span>
          <span>
            <strong>{values.active ? "Menu aktif" : "Menu nonaktif"}</strong>
            <span>
              {values.active
                ? "Ikut dihitung dalam saran produksi."
                : "Disimpan, tapi tidak disarankan untuk produksi."}
            </span>
          </span>
        </button>

        <div className="menu-form-actions">
          <button
            type="button"
            className="menu-btn menu-btn--ghost"
            onClick={onCancel}
            disabled={saving}
          >
            Batal
          </button>
          <button
            type="submit"
            className="menu-btn menu-btn--primary"
            disabled={saving}
          >
            {saving ? "Menyimpan…" : editing ? "Simpan perubahan" : "Simpan menu"}
            <Icon
              name={saving ? "refresh" : "check"}
              size={16}
              className={saving ? "menu-spin" : undefined}
            />
          </button>
        </div>
      </div>
    </form>
  );
}

export default function MenuManager() {
  const [menus, setMenus] = useState<Menu[]>(DEMO_MENUS);
  const [mode, setMode] = useState<FormMode | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const save = async (value: Omit<Menu, "id">, id?: string) => {
    await new Promise((resolve) => window.setTimeout(resolve, 420));
    if (id) {
      setMenus((prev) =>
        prev.map((menu) => (menu.id === id ? { ...menu, ...value } : menu)),
      );
      setToast(`${value.name} berhasil diubah.`);
    } else {
      const newMenu: Menu = {
        ...value,
        id: `menu-${Date.now().toString(36)}`,
      };
      setMenus((prev) => [...prev, newMenu]);
      setToast(`${value.name} ditambahkan ke daftar menu.`);
    }
    setMode(null);
  };

  const toggleActive = (id: string) => {
    setMenus((prev) =>
      prev.map((menu) =>
        menu.id === id ? { ...menu, active: !menu.active } : menu,
      ),
    );
  };

  const remove = (id: string) => {
    const target = menus.find((menu) => menu.id === id);
    setMenus((prev) => prev.filter((menu) => menu.id !== id));
    setConfirmId(null);
    if (target) setToast(`${target.name} dihapus dari daftar.`);
  };

  const activeCount = menus.filter((menu) => menu.active).length;

  return (
    <section className="menu-manager">
      <header className="menu-head">
        <div>
          <p className="menu-eyebrow">Usaha · Menu</p>
          <h1>Menu dan parameter bisnis</h1>
          <p className="menu-lede">
            Atur harga, modal, masa jual, dan kapasitas tiap menu. Data ini
            membantu PAS membuat saran yang lebih pas.
          </p>
        </div>
        <div className="menu-head-actions">
          <span className="menu-count">
            <strong>{activeCount}</strong> menu aktif
          </span>
          <button
            type="button"
            className="menu-btn menu-btn--primary"
            onClick={() => setMode({ type: "add" })}
          >
            <Icon name="plus" size={16} />
            Tambah menu
          </button>
        </div>
      </header>

      <p className="menu-demo-note" role="note">
        Mode demo: perubahan menu hanya tersimpan selama halaman ini terbuka,
        belum dikirim ke server.
      </p>

      {toast ? (
        <p className="menu-toast" role="status" aria-live="polite">
          <Icon name="check" size={16} />
          {toast}
        </p>
      ) : null}

      {mode ? (
        <MenuForm
          key={mode.type === "edit" ? mode.id : "add"}
          mode={mode}
          menus={menus}
          onCancel={() => setMode(null)}
          onSave={save}
        />
      ) : null}

      <div className="menu-list-head">
        <h2>Daftar menu</h2>
        <p>
          {menus.length === 0
            ? "Belum ada menu"
            : `${menus.length} menu · ${activeCount} aktif`}
        </p>
      </div>

      {menus.length === 0 ? (
        <div className="menu-empty">
          <span className="menu-empty-icon">
            <Icon name="menu" size={32} />
          </span>
          <h3>Belum ada menu.</h3>
          <p>
            Tambahkan menu pertamamu supaya PAS bisa menghitung saran produksi
            dan sisa yang wajar.
          </p>
          <button
            type="button"
            className="menu-btn menu-btn--primary"
            onClick={() => setMode({ type: "add" })}
          >
            <Icon name="plus" size={16} />
            Tambah menu pertama
          </button>
        </div>
      ) : (
        <ul className="menu-cards">
          {menus.map((menu) => {
            const margin = menu.price - menu.cost;
            const confirming = confirmId === menu.id;
            return (
              <li
                key={menu.id}
                className={cn("menu-card", !menu.active && "is-inactive")}
              >
                <div className="menu-card-main">
                  <div className="menu-card-title">
                    <h3>{menu.name}</h3>
                    <span
                      className={cn(
                        "menu-badge",
                        menu.active ? "is-active" : "is-inactive",
                      )}
                    >
                      {menu.active ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  <p className="menu-card-price">
                    {formatRupiah(menu.price)}
                    <span>· modal {formatRupiah(menu.cost)}</span>
                    <span className={cn("menu-margin", margin <= 0 && "is-low")}>
                      margin {formatRupiah(margin)}
                    </span>
                  </p>
                  <dl className="menu-meta">
                    <div>
                      <dt>Masa jual</dt>
                      <dd>{menu.shelfLifeDays} hari</dd>
                    </div>
                    <div>
                      <dt>Kapasitas</dt>
                      <dd>{menu.capacity} porsi</dd>
                    </div>
                    <div>
                      <dt>Batch minimum</dt>
                      <dd>{menu.minBatch} porsi</dd>
                    </div>
                  </dl>
                </div>

                <div className="menu-card-actions">
                  <button
                    type="button"
                    className="menu-btn menu-btn--ghost is-small"
                    onClick={() => setMode({ type: "edit", id: menu.id })}
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    className="menu-btn menu-btn--ghost is-small"
                    onClick={() => toggleActive(menu.id)}
                  >
                    {menu.active ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                  <button
                    type="button"
                    className="menu-btn menu-btn--danger is-small"
                    onClick={() => setConfirmId(menu.id)}
                  >
                    <Icon name="close" size={16} />
                    Hapus
                  </button>
                </div>

                {confirming ? (
                  <div className="menu-confirm" role="alert">
                    <p>
                      Hapus <strong>{menu.name}</strong> dari daftar menu?
                    </p>
                    <div>
                      <button
                        type="button"
                        className="menu-btn menu-btn--danger is-small"
                        onClick={() => remove(menu.id)}
                      >
                        Ya, hapus
                      </button>
                      <button
                        type="button"
                        className="menu-btn menu-btn--ghost is-small"
                        onClick={() => setConfirmId(null)}
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <p className="menu-footnote">
        Stok lama tidak ikut berubah saat masa jual menu diedit. Sisa hari ini
        juga bukan otomatis stok besok.
      </p>
    </section>
  );
}
