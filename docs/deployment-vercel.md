# Panduan Deploy Vercel & Rollback (LOM-27)

Dokumen ini menjadi panduan konfigurasi **Vercel** (Preview per Pull Request + Produksi dari `main`), pengaturan **Supabase Auth Redirect URLs**, **smoke test pascadeploy**, dan **rencana rollback** untuk **PAS Web** (`linnoking/pas-web`).

## 1. Hubungkan Repo ke Vercel

Karena repository `linnoking/pas-web` dimiliki oleh akun GitHub `linnoking` (Yahya), impor project dilakukan dari dashboard Vercel oleh pemilik repo (atau tim Vercel yang diberi akses repo):

1. Buka [vercel.com/new](https://vercel.com/new) dan pilih **Import Git Repository** -> `linnoking/pas-web`.
2. Pastikan konfigurasi build:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `./`
   - **Node.js Version:** `24.x` (selaras dengan CI `.github/workflows/ci.yml`)
   - **Install Command:** `npm ci` (atau default Vercel)
   - **Build Command:** `npm run build`
3. Di **Project Settings -> Functions**, pilih Function Region **Singapore (`sin1`)** agar satu region dengan database Supabase `PAS-HoloDev` (`ap-southeast-1`).
4. Pastikan **Git Integration** aktif:
   - **Production Branch:** `main` (setiap squash merge ke `main` otomatis deploy ke produksi).
   - **Preview Deployments:** aktif untuk setiap Pull Request (otomatis menerbitkan URL preview unik per PR).

## 2. Environment Variables (Preview vs Produksi)

Atur di **Project Settings -> Environment Variables** dan **pisahkan scope** antara **Preview** dan **Production**.

| Variabel | Scope Preview | Scope Production | Catatan Keamanan |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xzskrvpmkbrjeslgpqnt.supabase.co` (atau project staging jika dibuat terpisah) | `https://xzskrvpmkbrjeslgpqnt.supabase.co` | Aman untuk klien (origin publik Supabase) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_...`) | Publishable key (`sb_publishable_...`) | Wajib publishable/anon key; dilindungi RLS |
| `ML_API_BASE_URL` | `https://pas-ml-api.onrender.com` | `https://pas-ml-api.onrender.com` | **Server-only**, JANGAN pakai prefix `NEXT_PUBLIC_` |

Aturan ketat secret:
- **DILARANG** memasukkan `SUPABASE_SERVICE_ROLE_KEY` atau `SUPABASE_SECRET_KEY` ke variabel `NEXT_PUBLIC_*` atau ke repository.
- Variabel `NEXT_PUBLIC_SUPABASE_ANON_KEY` tidak perlu diisi jika `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` sudah diset (hanya fallback untuk CI build dummy).
- Nilai aktual publishable key diambil dari Supabase Dashboard (`PAS-HoloDev` -> **Project Settings -> API Keys**), bukan disalin dari log publik.

## 3. Domain & Redirect URL Supabase Auth

1. Jika memakai custom domain/subdomain, tambahkan di **Vercel -> Project Settings -> Domains** dan arahkan record DNS (`CNAME` / `A`) sesuai instruksi Vercel.
2. Buka **Supabase Dashboard** (`PAS-HoloDev` / `xzskrvpmkbrjeslgpqnt`) -> **Authentication -> URL Configuration**:
   - **Site URL:** isi dengan domain produksi (contoh: `https://pas-web.vercel.app` atau domain kustom).
   - **Redirect URLs:** tambahkan daftar berikut:
     - `http://localhost:3000/**`
     - `https://<production-domain>/**`
     - `https://*-<vercel-team-or-user>.vercel.app/**` (wildcard untuk seluruh preview deploy PR)
3. Simpan perubahan. Tanpa daftar ini, callback sesi dan verifikasi auth di domain preview/produksi akan ditolak oleh Supabase Auth.

## 4. Warm-Up ML & Smoke Test Pascadeploy

### A. Warm-Up ML API (Wajib Sebelum Demo / Uji Juri)

Instance Render free tier (`https://pas-ml-api.onrender.com`) mengalami cold start sekitar 40-50 detik setelah idle. Jalankan skrip warm-up (`LOM-16`) minimal 2 menit sebelum demo atau smoke test:

```bash
node scripts/warmup-ml.mjs
```

### B. Smoke Test Otomatis (Header, Route Publik, dan Guard API)

Setelah deploy Preview atau Produksi berstatus **Ready** (dan PR #10-#16 sudah di-merge ke `main`), jalankan:

```bash
node scripts/smoke-check-deploy.mjs https://<domain-vercel-anda>
```

Skrip memverifikasi:
1. `GET /` mengembalikan HTTP `200` dan memuat seluruh header keamanan (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
2. `GET /login` dan `GET /demo` mengembalikan HTTP `200`.
3. `GET /api/demo` mengembalikan HTTP `200` dengan 5 menu Warung Bu Sari tanpa perlu login.
4. `POST /api/forecast/recommend` tanpa cookie sesi mengembalikan HTTP `401` (proteksi auth aktif).

### C. Smoke Test Manual End-to-End (Wajib Dicentang di LOM-27)

1. **Login OTP (`/login`):** masukkan email nyata, terima kode OTP 8 digit di inbox, ketik di kotak 4-4, dan pastikan berhasil masuk ke `/beranda`.
2. **Beranda (`/beranda`):** pastikan profil usaha, menu aktif, dan chip cuaca tampil normal tanpa error di Console browser.
3. **Rekomendasi (`POST /api/forecast/recommend`):** buka tab atau tombol rekomendasi, pastikan saran porsi tampil dengan indikator sumber (`model` / `prior` / `fallback`) dan tanpa request langsung dari browser ke `onrender.com` di tab Network.
4. **Catat harian:** simpan 1 catatan produksi/sisa pada akun uji, refresh halaman, pastikan data tersimpan di Supabase dan tetap terisolasi hanya pada akun tersebut.
5. **Mode Demo (`/demo`):** buka di jendela Incognito tanpa login, pastikan data 180 hari Warung Bu Sari tampil penuh.

## 5. Rencana Rollback

Jika deploy produksi baru menimbulkan error (500, gagal login, atau bug tampilan kritis):

### Jalur Cepat (< 1 menit, Vercel Instant Rollback)
1. Buka **Vercel Dashboard -> Project `pas-web` -> Deployments**.
2. Cari deployment produksi terakhir yang stabil (berstatus **Ready** sebelum rilis bermasalah).
3. Klik menu tiga titik (`...`) -> **Instant Rollback** (atau **Promote to Production**).
4. Verifikasi kembali dengan `node scripts/smoke-check-deploy.mjs https://<production-domain>`.

### Jalur Permanen di Git (Sinkronkan `main`)
1. Jangan gunakan `git push --force` ke `main` (melanggar aturan linear history di `LOM-6`).
2. Buat PR revert dari commit bermasalah:
   ```bash
   git checkout main
   git pull origin main
   git checkout -b revert/rollback-produksi
   git revert <commit-sha-bermasalah>
   git push -u origin revert/rollback-produksi
   ```
3. Buka PR ke `main`, pastikan CI `checks` hijau, lalu lakukan **Squash and merge**.

### Catatan Database Saat Rollback
- **JANGAN** me-reset atau menghapus tabel di Supabase `PAS-HoloDev` saat rollback web. Database ini dipakai bersama oleh aplikasi mobile PAS.
- Perubahan kode PAS Web tidak mengubah skema tabel `PAS-HoloDev`, sehingga rollback cukup dilakukan di sisi aplikasi Vercel/Git.
