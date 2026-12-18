# Skrip Video Demo PAS Web (2-3 Menit) - Techcomfest 2027

**Catatan Panitia:** Tidak wajib menampilkan wajah; fokus pada alur lengkap & kemudahan juri memahami fitur.

---

## 0:00 - 0:25 | Masalah & Landing Page (`/`)
- **Tampilan:** Buka `https://pas-web-theta.vercel.app` (tunjukkan toples 3D PAS & hero *"Masak secukupnya. Jual lebih banyak."*).
- **Narasi:** *"Banyak UMKM makanan bingung menentukan berapa porsi yang harus dimasak setiap hari. Kebanyakan masak jadi sisa dan rugi bahan; terlalu sedikit malah kehilangan pembeli. PAS (Produksi yang Pas) membantu pemilik usaha menentukan porsi harian berdasarkan histori penjualan, sisa stok, dan cuaca."*

## 0:25 - 1:05 | Coba Langsung Tanpa Login (`/demo`)
- **Tampilan:** Klik tombol **Demo** -> masuk ke `/demo`.
- **Narasi:** *"Bagi juri atau pengguna yang ingin langsung mencoba tanpa login, tersedia Mode Demo dengan dataset 180 hari Warung Bu Sari."*
- **Aksi:**
  1. Klik skenario cuaca **Hujan deras (-20%)** -> tunjukkan angka saran total turun dari 285 ke 210 porsi.
  2. Klik menu **Nasi Goreng** -> buka **"Kenapa angka ini?"** dan **"Lihat 14 hari lengkap"**.

## 1:05 - 1:35 | Daftar / Masuk Passwordless OTP 8 Digit (`/login`)
- **Tampilan:** Klik **Masuk** -> masukkan email -> masukkan kode OTP 8 digit -> otomatis masuk ke `/onboarding` (akun baru) atau `/beranda` (akun lama).
- **Narasi:** *"Untuk memakai data usaha sendiri, pengguna cukup memasukkan email tanpa perlu mengingat password. Kode OTP 8 digit dikirim langsung ke email."*

## 1:35 - 2:20 | Workspace Pemilik Usaha (`/beranda`, `/catat`, `/hasil`, `/usaha`)
- **Tampilan & Aksi:**
  1. **`/beranda`**: Tunjukkan ringkasan rencana produksi hari ini, grafik dibuat vs terjual, dan tombol Panduan (`i`) di kanan atas.
  2. **`/catat`**: Tunjukkan cara mencatat porsi dibuat, terjual, dan sisa fisik dalam hitungan detik.
  3. **`/hasil`**: Tunjukkan evaluasi pemanfaatan sisa dan penghematan biaya terbuang.
  4. **`/usaha` & `/usaha/menu`**: Tunjukkan pengaturan profil usaha, pencarian lokasi cuaca se-Indonesia (Open-Meteo), dan kelola menu.

## 2:20 - 2:35 | Penutup
- **Narasi:** *"Dengan PAS, UMKM makanan dapat menekan sisa terbuang, menjaga ketersediaan menu, dan memaksimalkan profit harian. Terima kasih."*
