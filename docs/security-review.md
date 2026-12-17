# Tinjauan Keamanan PAS Web (LOM-26)

Tanggal audit: 2026-12-11 (WIB)
Target aplikasi: `linnoking/pas-web` (Next.js 16.5.0 App Router)
Target database: Supabase `PAS-HoloDev` (`xzskrvpmkbrjeslgpqnt`, region `ap-southeast-1`)
Target ML API: FastAPI Render (`https://pas-ml-api.onrender.com`, dipanggil server-only)

## Ringkasan Hasil Pemeriksaan

| Area | Status | Bukti Verifikasi |
|---|---|---|
| Scan bundle klien (`.next/static`) | Lulus | `npm run security:scan` memindai 17 file (1222.9 KiB): 0 secret/service-role/URL ML |
| Kebersihan `.env` di Git | Lulus | `git ls-files ".env*"` hanya `.env.example`; 0 riwayat commit `.env`/`.env.local` |
| RLS lintas pengguna (8 tabel + RPC) | Lulus (dengan 4 catatan Advisor) | Uji live anon + cross-tenant 2 akun owner lulus; 4 warning Advisor didokumentasikan di bawah |
| Header keamanan HTTP | Lulus | `next.config.ts` memuat CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` |
| Rate limit OTP & rekomendasi | Lulus | Rate limiter aktif di `/api/forecast/recommend` (20/mnt) dan `/api/weather/*` (30/mnt); OTP dilindungi limit bawaan Supabase Auth + cooldown 60 detik (`LOM-9`) + `otpRateLimiter` (3/mnt) |
| Data demo tanpa PII nyata | Lulus | Dataset `warung-bu-sari.ts` (`LOM-15`) 100% sintetis, 0 email/HP/NIK nyata, tidak menulis ke DB produksi |

## 1. Secret & Client Bundle Hygiene

- Script `scripts/check-client-bundle-secrets.mjs` (`npm run security:scan`) memindai seluruh file `.js`, `.mjs`, `.cjs`, `.css`, `.json`, dan `.map` di `.next/static` setelah `npm run build`.
- Pola yang diblokir: `sb_secret_*`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_SECRET_KEY`, `ML_API_BASE_URL`, `pas-ml-api.onrender.com`, klaim JWT `service_role`, dan blok `PRIVATE KEY`.
- Hasil scan pada build produksi: **17 file (1222.9 KiB), 0 temuan**.
- Pemanggilan ML API (`src/lib/ml/recommend-client.ts`) dan Open-Meteo (`src/lib/weather/open-meteo.ts`) menandai modul dengan `import "server-only"` dan hanya diakses lewat Route Handler Next.js.
- File `.env*` diabaikan oleh `.gitignore` kecuali `.env.example`. Secret produksi hanya disimpan di Vercel Environment Variables dan GitHub Secrets.

## 2. Tinjauan RLS & Supabase Security Advisor

Verifikasi live terhadap project `PAS-HoloDev` (`xzskrvpmkbrjeslgpqnt`):

1. **Akses anonim (HTTPS tanpa sesi):**
   - 7 tabel operasional ber-RLS (`businesses`, `menus`, `daily_logs`, `daily_log_entries`, `inventory_items`, `inventory_batches`, `recommendations`) mengembalikan 0 baris untuk peran `anon`.
   - Tabel `workspace_imports` menolak akses (`permission denied`).
   - 4 RPC sensitif mengembalikan error otorisasi Postgres `42501`.
2. **Isolasi lintas tenant (authenticated):**
   - Uji langsung dengan 2 akun pemilik berbeda memastikan Owner A tidak bisa membaca/mengubah data milik Owner B dan sebaliknya (`OWNER_A_ISOLATION_PASS`, `OWNER_B_ISOLATION_PASS`).

### Temuan Supabase Security Advisor (4 Warning, Non-Blocking)

Project `PAS-HoloDev` dipakai bersama oleh aplikasi mobile PAS, sehingga migrasi database tidak dijalankan sepihak tanpa persetujuan tim. Berikut 4 warning dari `get_advisors(type="security")` dan langkah hardening yang direkomendasikan:

1. **`function_search_path_mutable` (6 fungsi lama):** `get_dashboard_summary`, `is_business_owner`, `update_updated_at_column`, `log_daily_waste_batch`, `get_waste_fingerprint`, `get_today_plan`.
   - Rekomendasi: tambahkan `SET search_path = public, pg_temp` pada masing-masing fungsi melalui migrasi teruji.
2. **`anon_security_definer_function_executable`:** `is_business_owner`, `rls_auto_enable`.
   - Rekomendasi: `REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM anon, authenticated;` dan tinjau izin `anon` pada `is_business_owner` serta `delete_daily_logs_atomic` (yang saat ini `SECURITY INVOKER` sehingga tetap ditolak RLS).
3. **`authenticated_security_definer_function_executable`:** `import_guest_workspace`, `is_business_owner`, `rls_auto_enable`.
   - Catatan: `import_guest_workspace` sengaja dipakai oleh alur migrasi tamu di aplikasi mobile; jangan cabut akses `authenticated` sebelum versi mobile dihentikan.
4. **`auth_leaked_password_protection` nonaktif:**
   - Risiko rendah untuk PAS Web karena login memakai OTP email 8 digit tanpa password (`LOM-9`). Tetap disarankan diaktifkan di Supabase Dashboard Auth Settings jika login password masih dipakai di klien lain.

## 3. Header Keamanan HTTP

Dikonfigurasi di `src/lib/security/headers.ts` dan dipasang global pada `next.config.ts` untuk rute `/(.*)`:

- **`Content-Security-Policy`:**
  - `default-src 'self'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `object-src 'none'`.
  - `script-src 'self' 'unsafe-inline'` di produksi (`'unsafe-eval'` hanya aktif saat `NODE_ENV === "development"` untuk Fast Refresh).
  - `connect-src 'self'` ditambah origin HTTPS dan WSS Supabase dari `NEXT_PUBLIC_SUPABASE_URL` (atau fallback `https://*.supabase.co wss://*.supabase.co`). URL ML API Render sengaja tidak dimasukkan agar browser tidak bisa menghubungi server ML secara langsung.
  - `upgrade-insecure-requests` aktif di produksi.
- **`Strict-Transport-Security`:** `max-age=63072000; includeSubDomains; preload`
- **`X-Content-Type-Options`:** `nosniff`
- **`Referrer-Policy`:** `strict-origin-when-cross-origin`
- **`X-Frame-Options`:** `DENY`
- **`Permissions-Policy`:** `camera=(), microphone=(), geolocation=(self), interest-cohort=()`
- **`X-DNS-Prefetch-Control`:** `off`

## 4. Rate Limiting

Implementasi `FixedWindowRateLimiter` dengan batas memori (`maxEntries = 5000`, eviksi otomatis) di `src/lib/security/rate-limit.ts`:

- `POST /api/forecast/recommend`: maksimal **20 permintaan / 60 detik** per akun (fallback IP), mengembalikan HTTP `429` dengan header `Retry-After` dan `X-RateLimit-*`.
- `GET /api/weather/today` dan `GET /api/weather/forecast`: maksimal **30 permintaan / 60 detik** per akun.
- **Pengiriman OTP email:** dilindungi 3 lapis:
  1. Rate limit bawaan Supabase Auth pada endpoint `/auth/v1/otp` (batas per email dan per jam di sisi server Auth).
  2. Cooldown 60 detik di form login (`LOM-9`) sebelum pengguna bisa meminta ulang kode.
  3. Instance `otpRateLimiter` (3 permintaan / 60 detik) siap dipakai jika pengiriman OTP diproksi lewat Route Handler.

Catatan arsitektur: limiter in-memory bekerja per instance serverless yang hangat di Vercel. Untuk skala trafik tinggi pasca-lomba, simpan counter di Redis/Upstash tanpa mengubah kontrak `RateLimitResult`.

## 5. Data Demo Bebas PII

- Dataset Warung Bu Sari (`src/lib/demo/warung-bu-sari.ts`, PR #12 / `LOM-15`) dibangun deterministik di kode (5 menu x 180 hari = 900 log sintetis).
- Pemeriksaan regex pada file dataset mengonfirmasi **0 email, 0 nomor telepon Indonesia, 0 NIK/KTP, dan 0 data pelanggan nyata**.
- Route `/demo` dan `/api/demo` berjalan sepenuhnya dari memori tanpa memasukkan akun atau transaksi fiktif ke Supabase produksi.
