# PAS Web - Produksi yang Pas

**PAS (Produksi yang Pas)** adalah aplikasi web untuk membantu pemilik UMKM makanan menentukan jumlah porsi produksi harian yang tepat guna mengurangi sisa terbuang dan menghindari kehabisan stok.

- **Live Production URL:** https://pas-web-theta.vercel.app
- **Kompetisi:** Techcomfest 2027 - Web Application (*Economy & Digital Empowerment / UMKM*)

---

## Panduan Uji Coba untuk Juri & Reviewer

Terdapat **2 cara** untuk mencoba aplikasi tanpa hambatan:

### 1. Mode Demo Langsung (Tanpa Login)
Buka **[https://pas-web-theta.vercel.app/demo](https://pas-web-theta.vercel.app/demo)** (atau klik tombol **Demo** di halaman utama `/`).
- Menggunakan dataset sintetis **Warung Bu Sari (180 hari, 5 menu)**.
- Anda dapat langsung mengganti skenario cuaca (**Cerah**, **Hujan ringan**, **Hujan deras**, **Netral**) dan mengklik tiap menu untuk melihat perubahan saran porsi, faktor penentu (`Kenapa angka ini?`), serta riwayat 14 hari terakhir.

### 2. Masuk dengan Akun Sendiri (Passwordless Email OTP 8 Digit)
1. Buka **[https://pas-web-theta.vercel.app/register](https://pas-web-theta.vercel.app/register)** atau **`/login`**.
2. Masukkan alamat email aktif Anda, lalu klik **Kirim kode masuk**.
3. Masukkan **kode OTP 8 digit** yang dikirim ke kotak masuk email Anda.
4. Akun baru otomatis diarahkan ke **`/onboarding`** untuk mengisi profil usaha, lalu masuk ke ruang kerja utama:
   - **`/beranda`**: Ringkasan rencana produksi hari ini, grafik dibuat vs terjual, dan tugas harian.
   - **`/catat`**: Pencatatan harian (dibuat, terjual, sisa fisik, dan status sisa).
   - **`/hasil`**: Evaluasi pemanfaatan sisa, estimasi biaya terbuang, penjualan, dan streak.
   - **`/usaha`**: Pengaturan profil usaha, lokasi cuaca, dan daftar menu.

---

## Stack Teknologi

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript 5
- **Database & Auth:** Supabase SSR + PostgreSQL RLS + Custom SMTP OTP 8-digit
- **ML & Cuaca:** FastAPI ML Service (`ExtraTreesRegressor`) + Open-Meteo API
- **3D & Animasi:** Three.js (`pas-jar.glb`), GSAP, Motion, Lenis

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

### Verifikasi & Build

```bash
npm run test
npm run typecheck
npm run lint
npm run build
```
