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
  type DailyMenu,
  type EntryErrors,
  type EntryForm,
  type EntryValue,
  type SavedRecord,
  type Usage,
} from "@/lib/daily-log";
import type { Tables } from "@/types/database";
import "./catat.css";

const numberFormat = new Intl.NumberFormat("id-ID");

function n(value: number) {
  return numberFormat.format(value);
}

const DRAFT_KEY = "pas:daily-log-draft";

type DailyLogsResponse = {
  businessId: string | null;
  tradingDate: string | null;
  menus: Tables<"menus">[];
  logs: Tables<"daily_logs">[];
  error?: string;
};

function initialForms(menus = DAILY_MENUS): Record<string, EntryForm> {
  return Object.fromEntries(
    menus.map((menu) => [menu.id, EMPTY_ENTRY(menu.id)]),
  );
}

function todayIsoDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function streakForDate(date: string, dates: string[]) {
  const recorded = new Set(dates);
  const cursor = new Date(`${date}T00:00:00.000Z`);
  let streak = 0;
  if (!recorded.has(date)) cursor.setUTCDate(cursor.getUTCDate() - 1);
  while (recorded.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return recorded.has(date) ? streak : streak + 1;
}

function restoreDraft(
  menus: DailyMenu[],
  logDate: string,
): Record<string, EntryForm> | null {
  const raw = window.localStorage.getItem(`${DRAFT_KEY}:${logDate}`);
  if (!raw) return null;
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Draf catatan di perangkat ini tidak valid.");
  }

  const forms = initialForms(menus);
  for (const menu of menus) {
    const value = (parsed as Record<string, unknown>)[menu.id];
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    const candidate = value as Partial<EntryForm>;
    if (
      typeof candidate.made === "string" &&
      typeof candidate.sold === "string" &&
      typeof candidate.keep === "string" &&
      typeof candidate.mixedDiscard === "string" &&
      typeof candidate.mixedOther === "string" &&
      ["dibuang", "dibagikan", "dipakai-sendiri", "campuran"].includes(
        candidate.usage ?? "",
      )
    ) {
      forms[menu.id] = {
        ...EMPTY_ENTRY(menu.id),
        ...candidate,
        menuId: menu.id,
      };
    }
  }
  return forms;
}

function recordFromLogs(
  logs: Tables<"daily_logs">[],
  menus: DailyMenu[],
  streak: number,
): SavedRecord {
  return {
    savedAt: Date.now(),
    streak,
    entries: logs.flatMap((log) => {
      const menu = menus.find((item) => item.id === log.menu_id);
      if (!menu) return [];
      const made = log.produced_qty ?? log.portion_made;
      const sold = log.sold_qty ?? log.portion_sold;
      const soldFromStock = Math.min(sold, log.opening_stock_qty);
      const soldFromMade = Math.max(0, sold - soldFromStock);
      const stockLeft = Math.max(0, log.opening_stock_qty - soldFromStock);
      const leftover = Math.max(0, made - soldFromMade);
      const keep = log.kept_qty ?? 0;
      const notStored = Math.max(0, leftover - keep);
      const usage: Usage =
        log.removal_reason === "personal"
          ? "dipakai-sendiri"
          : log.removal_reason === "donated"
            ? "dibagikan"
            : log.removal_reason === "other"
              ? "campuran"
              : "dibuang";

      return [
        {
          menuId: menu.id,
          made,
          sold,
          available: log.opening_stock_qty + made,
          soldFromStock,
          soldFromMade,
          stockLeft,
          leftover,
          keep,
          notStored,
          usage,
          mixedDiscard: 0,
          mixedOther: notStored,
        },
      ];
    }),
  };
}

function lotsFromMenus(menus: Tables<"menus">[], logDate: string) {
  const dateValue = (date: string) =>
    Date.UTC(
      Number(date.slice(0, 4)),
      Number(date.slice(5, 7)) - 1,
      Number(date.slice(8, 10)),
    );

  return menus.flatMap((menu) => {
    const inventory = menu.inventory;
    if (!inventory || typeof inventory !== "object" || Array.isArray(inventory)) {
      return [];
    }
    const lots = (inventory as Record<string, unknown>).lots;
    if (!Array.isArray(lots)) return [];

    return lots.flatMap((value, index) => {
      if (!value || typeof value !== "object" || Array.isArray(value)) return [];
      const lot = value as Record<string, unknown>;
      if (
        typeof lot.qty !== "number" ||
        typeof lot.producedOn !== "string" ||
        typeof lot.sellThrough !== "string"
      ) {
        return [];
      }
      const sellInDays = Math.round(
        (dateValue(lot.sellThrough) - dateValue(logDate)) / 86_400_000,
      );
      return [
        {
          id:
            typeof lot.id === "string" ? lot.id : `${menu.id}-lot-${index}`,
          menuId: menu.id,
          madeLabel:
            lot.producedOn === logDate
              ? "hari ini"
              : lot.producedOn ===
                  new Date(dateValue(logDate) - 86_400_000)
                    .toISOString()
                    .slice(0, 10)
                ? "kemarin"
                : new Date(`${lot.producedOn}T00:00:00.000Z`).toLocaleDateString(
                    "id-ID",
                    { day: "numeric", month: "short" },
                  ),
          sellInDays,
          qty: Math.max(0, Math.trunc(lot.qty)),
        },
      ];
    });
  });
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
  const [dailyMenus, setDailyMenus] = useState(DAILY_MENUS);
  const [dataMode, setDataMode] = useState<"loading" | "demo" | "live" | "error">(
    "loading",
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [logDate, setLogDate] = useState<string | null>(null);
  const [loggedDays, setLoggedDays] = useState<string[]>([]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [savedLogRows, setSavedLogRows] = useState<Tables<"daily_logs">[]>([]);
  const [stockLots, setStockLots] = useState(DEMO_LOTS);
  const [forms, setForms] = useState<Record<string, EntryForm>>(initialForms);
  const [errors, setErrors] = useState<Record<string, EntryErrors>>({});
  const [confirmed, setConfirmed] = useState(false);
  const [confirmError, setConfirmError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<SavedRecord | null>(null);
  const [showCancel, setShowCancel] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setDataMode("loading");
      setLoadError(null);
      try {
        const response = await fetch("/api/daily-logs?days=180", {
          cache: "no-store",
        });
        if (response.status === 401) {
          if (!active) return;
          const date = todayIsoDate();
          setLogDate(date);
          setForms(restoreDraft(DAILY_MENUS, date) ?? initialForms());
          setDataMode("demo");
          return;
        }

        const body = (await response.json()) as DailyLogsResponse;
        if (!response.ok) {
          throw new Error(body.error ?? "Gagal memuat catatan harian.");
        }
        if (
          !Array.isArray(body.menus) ||
          !Array.isArray(body.logs) ||
          (body.businessId !== null && typeof body.tradingDate !== "string")
        ) {
          throw new Error("Respons catatan harian tidak valid.");
        }

        const mappedMenus: DailyMenu[] = body.menus.map((menu) => ({
          id: menu.id,
          name: menu.name,
          shelfLifeDays: menu.carry_days ?? 1,
          initialStock: menu.opening_stock ?? 0,
        }));
        const dateLogs = body.logs.filter(
          (log) => log.log_date === body.tradingDate,
        );
        const menus = mappedMenus.map((menu) => {
          const existingLog = dateLogs.find((log) => log.menu_id === menu.id);
          return existingLog
            ? { ...menu, initialStock: existingLog.opening_stock_qty }
            : menu;
        });
        const dates = [...new Set(body.logs.map((log) => log.log_date))].sort();
        const streak = body.tradingDate
          ? streakForDate(body.tradingDate, dates)
          : 0;

        if (!active) return;
        setBusinessId(body.businessId);
        setLogDate(body.tradingDate);
        setLoggedDays(dates);
        setCurrentStreak(streak);
        setDailyMenus(menus);
        setStockLots(
          body.tradingDate ? lotsFromMenus(body.menus, body.tradingDate) : [],
        );
        setSavedLogRows(dateLogs);
        setForms(
          dateLogs.length > 0 || !body.tradingDate
            ? initialForms(menus)
            : restoreDraft(menus, body.tradingDate) ?? initialForms(menus),
        );
        setSaved(
          dateLogs.length > 0 && body.tradingDate
            ? recordFromLogs(dateLogs, menus, streak)
            : null,
        );
        setDataMode("live");
      } catch (error) {
        if (!active) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Gagal memuat catatan harian. Coba lagi.",
        );
        setDataMode("error");
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, []);

  const persistDraft = (nextForms: Record<string, EntryForm>) => {
    if (!logDate) return;
    try {
      window.localStorage.setItem(
        `${DRAFT_KEY}:${logDate}`,
        JSON.stringify(nextForms),
      );
    } catch {
      setSaveError("Draf belum tersimpan di perangkat ini.");
    }
  };

  const stockByMenu = useMemo(
    () =>
      Object.fromEntries(
        dailyMenus.map((menu) => [menu.id, menu.initialStock]),
      ),
    [dailyMenus],
  );

  const live = useMemo(
    () =>
      dailyMenus.reduce(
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
    [dailyMenus, forms, stockByMenu],
  );
  const lotRows = sortLotsFefo(dataMode === "demo" ? DEMO_LOTS : stockLots);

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
    const nextForms = {
      ...forms,
      [menuId]: { ...forms[menuId], [field]: value },
    };
    setForms(nextForms);
    persistDraft(nextForms);
    setErrors((prev) => ({
      ...prev,
      [menuId]: { ...prev[menuId], [field]: undefined },
    }));
  };

  const save = async () => {
    if (saving) return;
    const values: EntryValue[] = [];
    const nextErrors: Record<string, EntryErrors> = {};

    for (const menu of dailyMenus) {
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
      const firstMenu = dailyMenus.find((menu) => nextErrors[menu.id]);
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
    setSaveError(null);
    setSaving(true);
    try {
      if (dataMode === "live") {
        if (!businessId || !logDate || dailyMenus.length === 0) {
          throw new Error("Profil usaha atau menu aktif belum tersedia.");
        }

        const rows = values.map((entry) => {
          const menu = dailyMenus.find((item) => item.id === entry.menuId);
          if (!menu) throw new Error("Menu catatan tidak ditemukan.");
          const leftover = menu.initialStock + entry.made - entry.sold;
          const removalReason =
            entry.usage === "dipakai-sendiri"
              ? "personal"
              : entry.usage === "dibagikan"
                ? "donated"
                : entry.usage === "campuran"
                  ? "other"
                  : "waste";
          return {
            menu_id: entry.menuId,
            opening_stock_qty: menu.initialStock,
            produced_qty: entry.made,
            sold_qty: entry.sold,
            leftover_qty: leftover,
            kept_qty: entry.keep,
            removal_reason: removalReason,
            stockout: entry.sold === menu.initialStock + entry.made,
          };
        });
        const response = await fetch("/api/daily-logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ businessId, logDate, rows }),
        });
        const result = (await response.json()) as { error?: string };
        if (!response.ok) {
          throw new Error(result.error ?? "Catatan gagal disimpan.");
        }

        const savedRecord: SavedRecord = {
          savedAt: Date.now(),
          entries: values,
          streak:
            currentStreak || streakForDate(logDate, loggedDays),
        };
        setSaved(savedRecord);
        try {
          window.localStorage.removeItem(`${DRAFT_KEY}:${logDate}`);
        } catch {
          setSaveError("Catatan tersimpan, tetapi draf lama belum dapat dihapus.");
        }
        setConfirmed(false);
        window.scrollTo({ top: 0, behavior: "smooth" });

        try {
          const refreshed = await fetch(
            `/api/daily-logs?date=${encodeURIComponent(logDate)}`,
            { cache: "no-store" },
          );
          const refreshedBody =
            (await refreshed.json()) as Partial<DailyLogsResponse>;
          if (!refreshed.ok || !Array.isArray(refreshedBody.logs)) {
            throw new Error("Detail catatan belum dapat dimuat ulang.");
          }
          setSavedLogRows(refreshedBody.logs);
        } catch {
          setSaveError(
            "Catatan tersimpan, tetapi detail pembatalan belum termuat. Muat ulang halaman untuk memperbarui.",
          );
        }
      } else {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, 520);
        });
        setSaved({ savedAt: Date.now(), entries: values, streak: 4 });
        try {
          if (logDate) {
            window.localStorage.removeItem(`${DRAFT_KEY}:${logDate}`);
          }
        } catch {
          setSaveError("Catatan demo selesai, tetapi draf lama belum terhapus.");
        }
        setConfirmed(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Catatan gagal disimpan.",
      );
    } finally {
      setSaving(false);
    }
  };

  const cancelSavedRecord = async () => {
    if (!saved || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      if (dataMode === "live") {
        if (!businessId || !logDate || savedLogRows.length === 0) {
          throw new Error(
            "Rincian catatan belum tersedia untuk dibatalkan. Muat ulang halaman lalu coba lagi.",
          );
        }
        const response = await fetch("/api/daily-logs", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            businessId,
            logDate,
            rows: savedLogRows.map((row) => ({
              menu_id: row.menu_id,
              updated_at: row.updated_at,
            })),
          }),
        });
        const result = (await response.json()) as { error?: string };
        if (!response.ok) {
          throw new Error(result.error ?? "Catatan gagal dibatalkan.");
        }
        window.location.reload();
        return;
      }
      setSaved(cancelRecord(saved, true));
      setSavedLogRows([]);
      const emptyForms = initialForms(dailyMenus);
      setForms(emptyForms);
      persistDraft(emptyForms);
      setConfirmed(false);
      setShowCancel(false);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Catatan gagal dibatalkan.",
      );
    } finally {
      setSaving(false);
    }
  };

  const editMenu = (menuId: string) => {
    if (!saved) return;
    const nextForms = { ...forms };
    for (const entry of saved.entries) {
      nextForms[entry.menuId] = toForm(entry);
    }
    setForms(nextForms);
    persistDraft(nextForms);
    setErrors({});
    setConfirmError("");
    setConfirmed(false);
    setSaved(null);
    setShowCancel(false);
    setHighlightId(menuId);
  };

  if (dataMode === "loading") {
    return (
      <section className="catat" aria-live="polite">
        <p className="catat-lede">Memuat menu dan catatan harian…</p>
      </section>
    );
  }

  if (dataMode === "error") {
    return (
      <section className="catat" aria-live="polite">
        <p className="catat-error" role="alert">
          {loadError ?? "Catatan harian gagal dimuat."}
        </p>
        <button
          type="button"
          className="catat-btn catat-btn--primary"
          onClick={() => window.location.reload()}
        >
          Coba lagi
        </button>
      </section>
    );
  }

  if (dataMode === "live" && (!businessId || dailyMenus.length === 0)) {
    return (
      <section className="catat">
        <p className="catat-eyebrow">Catat · Hari ini</p>
        <h1>Belum ada menu untuk dicatat.</h1>
        <p className="catat-lede">
          Tambahkan menu aktif di pengaturan usaha sebelum mencatat penjualan.
        </p>
      </section>
    );
  }

  if (saved) {
    const totals = summarizeRecord(saved.entries);
    return (
      <section className="catat-success">
        {saveError ? (
          <p className="catat-error" role="alert">
            {saveError}
          </p>
        ) : null}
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
            const menu = dailyMenus.find((item) => item.id === entry.menuId);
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
            disabled={saving}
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
                onClick={() => void cancelSavedRecord()}
                disabled={saving}
              >
                {saving ? "Membatalkan…" : "Ya, batalkan"}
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
        <span className="catat-date">
          {logDate
            ? new Date(`${logDate}T00:00:00`).toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })
            : "Hari ini"}
        </span>
      </header>

      {saveError ? (
        <p className="catat-error" role="alert">
          {saveError}
        </p>
      ) : null}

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
          {dailyMenus.map((menu) => {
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
              const menu = dailyMenus.find((item) => item.id === lot.menuId);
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
        {dailyMenus.map((menu) => {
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
            {dailyMenus.length} menu · sisa {n(live.leftover)} porsi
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
        {dataMode === "demo"
          ? "Mode demo aktif. Catatan contoh tidak dikirim ke server."
          : "Draf tersimpan di perangkat ini sampai catatan berhasil dikirim ke server."}
      </p>
    </section>
  );
}
