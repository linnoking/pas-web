# Kontrak API Data & CRUD Supabase (PAS Web)

Dokumen ini menjelaskan seluruh endpoint internal Next.js Route Handler yang membaca dan menulis ke Supabase (`PAS-HoloDev`) memakai sesi SSR pengguna yang sedang login (`getClaims()` + RLS aktif).

Semua endpoint di bawah ini:
- Mengembalikan `401 Unauthorized` jika belum login.
- Mengirim header `Cache-Control: private, no-store`.
- Mengembalikan error konsisten `{ "error": "...", "fieldErrors"?: { ... } }`:
  - `400`: validasi payload gagal atau melanggar aturan domain.
  - `403`: akses ditolak RLS/owner check (`42501`).
  - `404`: usaha atau menu tidak ditemukan.
  - `409`: konflik versi / concurrency (`40001`, muat ulang sebelum menyimpan/menghapus).

## 1. Profil Usaha & Onboarding (`LOM-11`, `LOM-23`)

- **`GET /api/business`**
  - Mengembalikan `{ business, tradingDate, activeMenuCount }`.
  - Jika akun baru belum punya usaha, `business` bernilai `null`.
- **`POST /api/business`**
  - Membuat usaha baru (`owner_id` otomatis diambil dari sesi JWT, tidak menerima `owner_id` dari klien).
  - Body JSON: `{ name, category?, address?, latitude?, longitude?, open_time? (atau open), close_time? (atau close), timezone?, usage_purpose? }`.
  - Mengembalikan `201 Created` `{ business }`.
- **`PATCH /api/business`**
  - Memperbarui sebagian kolom profil usaha (nama, alamat, koordinat cuaca, jam buka/tutup).
  - Body JSON: salah satu atau lebih kolom profil usaha + opsional `id`.

## 2. Kelola Menu (`LOM-12`)

- **`GET /api/menus?includeInactive=true|false`**
  - Mengembalikan `{ businessId, menus }` milik usaha aktif.
- **`POST /api/menus`**
  - Menambah menu baru. Menerima nama kolom DB maupun alias frontend `LOM-12`:
    - `name` (wajib)
    - `selling_price` atau `price` (wajib, `>= 0`)
    - `estimated_cost` atau `cost` (opsional, `>= 0`)
    - `carry_days` atau `shelfLifeDays` (1-30 hari, default `1`; otomatis menyinkronkan `shelf_life = carry_days * 24`)
    - `capacity_max` atau `capacity` (1-99999, default `100`)
    - `batch_min` atau `minBatch` (1..`capacity_max`, default `5`)
    - `is_active` atau `active` (boolean, default `true`)
  - Otomatis menyinkronkan kolom legacy mobile (`price`, `capacity`).
- **`PATCH /api/menus/:id`**
  - Memperbarui parameter menu sekaligus memvalidasi `batch_min <= capacity_max`.
- **`DELETE /api/menus/:id`**
  - Default melakukan soft-archive (`is_active = false`) agar histori `daily_logs` aman.
  - Tambahkan `?hard=true` untuk hapus permanen jika menu belum punya log.

## 3. Pemeriksaan Stok Berumur & Catat Harian (`LOM-13`)

- **`POST /api/menus/:id/inventory-review`**
  - Memanggil RPC `review_menu_inventory` untuk memeriksa/menyesuaikan lot stok sebelum mencatat hari ini.
  - Body JSON: `{ date, expected, stockUpdatedAt, reason, lots: [{ id, qty, producedOn, sellThrough }] }`.
  - `reason` mendukung nilai DB (`waste`, `personal`, `donated`, `other`) maupun label UI Indonesia (`dibuang`, `dipakai-sendiri`, `dibagikan`, `campuran`).
- **`GET /api/daily-logs?date=YYYY-MM-DD` atau `?days=14`**
  - Mengembalikan `{ businessId, tradingDate, menus, logs }`.
- **`POST /api/daily-logs`**
  - Memanggil RPC atomik `save_daily_logs_inventory`.
  - Body JSON: `{ logDate, rows: [{ menu_id, opening_stock_qty, produced_qty, sold_qty, leftover_qty, kept_qty, removal_reason (atau usage), stockout, recommended_qty?, plan_snapshot?, expected_version?, expected_inventory?, expected_stock_version? }] }`.
  - Validasi ketat: `opening_stock_qty + produced_qty - sold_qty === leftover_qty` dan `0 <= kept_qty <= leftover_qty`.
- **`DELETE /api/daily-logs`**
  - Memanggil RPC atomik `delete_daily_logs_atomic` (mengembalikan stok awal & inventory secara aman).
  - Body JSON: `{ logDate, rows: [{ menu_id, updated_at }] }`.

## 4. Dashboard & Hasil (`LOM-19`, `LOM-22`)

- **`GET /api/dashboard?days=7`**
  - Memanggil paralel `get_dashboard_summary`, `get_today_plan`, dan `get_waste_fingerprint`, lalu mengembalikan `{ needsOnboarding, business, tradingDate, summary, todayPlan, wasteFingerprint, beranda }`.
- **`src/lib/dashboard.ts` (`loadDashboardData()`)**
  - Server Component `src/app/(app)/beranda/page.tsx` kini membaca data Supabase nyata lewat `loadDashboardData()` di dalam `<Suspense>` (kompatibel dengan Next.js 16 `cacheComponents: true`) dan otomatis fallback ke data Warung Bu Sari jika akun belum membuat profil usaha.
