# Skrip Demo Lengkap PAS Web - Techcomfest 2027

Dokumen ini dipakai untuk demo langsung di depan juri maupun rekaman video. Isinya mencakup alur dari halaman utama sampai penutup, tombol yang diklik, narasi yang diucapkan, angka acuan, dan rencana cadangan kalau ada kendala.

Versi utama sekitar 14 sampai 15 menit. Ada juga versi cepat 7 menit dan naskah video 3 menit di bagian belakang.

> **Penting soal angka:** semua angka akun live di dokumen ini adalah snapshot **18 Desember 2026, 19.43 WIB**, akun **Warung Geprek, Mulyorejo, Surabaya**. Kalau demo dilakukan di tanggal atau jam lain, cuaca dan angkanya bisa berbeda. Selalu bacakan angka yang benar-benar tampil di layar.

---

## 0. Kartu Cepat Presenter

| Item | Isi |
|---|---|
| URL produksi | `https://pas-web-theta.vercel.app` |
| Mode demo tanpa login | `/demo` |
| Akun live contoh | Warung Geprek, Mulyorejo, Surabaya |
| Menu akun live | 1 menu aktif: Ayam Geprek |
| Data akun live | 7 catatan harian, 12 sampai 18 Desember 2026 |
| Data mode demo | Warung Bu Sari, 180 hari, 5 menu, 900 catatan, 38 kali habis |
| Kalimat pembuka | "PAS membantu pemilik usaha makanan menjawab satu pertanyaan: hari ini sebaiknya bikin berapa porsi?" |
| Kalimat penutup | "Satu angka, satu alasan, dan dampaknya bisa diukur. Itulah produksi yang pas." |

### Tiga pesan yang wajib diingat juri

1. **Keputusannya konkret:** PAS memberi angka porsi dan rentang aman, bukan sekadar grafik.
2. **Alasannya terbuka:** pola hari, sisa kemarin, stok, dan cuaca dijelaskan dengan bahasa sederhana.
3. **Dampaknya terukur:** catatan harian berubah menjadi laporan omzet, sisa, biaya terbuang, dan bahan belajar untuk saran berikutnya.

### Tiga hal yang jangan dilakukan saat demo

- Jangan menekan simpan, konfirmasi, atau hapus pada akun live Warung Geprek kalau tidak ingin angkanya berubah. Untuk mempraktikkan simpan, pakai akun uji terpisah.
- Jangan mengatakan pesanan, pre-order, atau nota sudah menjadi input prediksi ML. Saat ini input prediksi adalah catatan harian, stok, dan cuaca.
- Jangan menyebut angka contoh di landing page seperti "18% lebih sedikit sisa" atau "92% hari sesuai saran" sebagai hasil audit pelanggan. Itu contoh ilustrasi di halaman.

---

## 1. Peta Halaman dan Data Acuan

### Peta halaman

| Halaman | Isi utama |
|---|---|
| `/` | Landing page, headline, 3 langkah, simulasi cuaca ilustrasi |
| `/demo` | Mode demo tanpa login, data sintetis Warung Bu Sari |
| `/login`, `/register` | Masuk atau daftar dengan OTP email 8 angka |
| `/onboarding` | Isi profil usaha 4 langkah untuk akun baru |
| `/beranda` | Ringkasan harian, saran produksi, rencana dan stok, tugas, aksi cepat |
| `/prediksi` | Prediksi dan simulasi cuaca, sumber saran, faktor penjelas |
| `/catat` | Catat penjualan dua tahap: sebelum buka dan setelah tutup |
| `/stok` | Stok harian dan riwayat stok |
| `/order` | Daftar pesanan dan pre-order |
| `/nota` | Catat nota masuk |
| `/hasil` | Pemanfaatan sisa, perbandingan periode, grafik, streak |
| `/laporan` | Laporan omzet, total dibuat, sisa, biaya terbuang, menu terlaris |
| `/usaha` | Profil usaha, lokasi cuaca, biaya per menu, akun aktif |
| `/usaha/menu` | Tambah, ubah, aktifkan, nonaktifkan, atau hapus menu |
| `/pengaturan` | Dialihkan otomatis ke `/usaha` |

### Data live Warung Geprek (snapshot 18 Desember 2026, 19.43 WIB)

Profil usaha:

- Nama usaha: Warung Geprek
- Wilayah: Mulyorejo, Surabaya
- Menu aktif: Ayam Geprek
- Harga jual: Rp15.000 per porsi
- Estimasi modal atau HPP: Rp8.000 per porsi
- Batch minimum: 20 porsi
- Kapasitas produksi maksimum: 200 porsi
- Stok lama layak jual: 0 porsi

Catatan 7 hari:

| Tanggal | Dibuat | Terjual | Sisa | Catatan |
|---|---:|---:|---:|---|
| 12 Des 2026 | 60 | 56 | 4 | Sisa |
| 13 Des 2026 | 60 | 58 | 2 | Sisa |
| 14 Des 2026 | 40 | 36 | 4 | Sisa |
| 15 Des 2026 | 40 | 40 | 0 | Habis, ada stockout |
| 16 Des 2026 | 40 | 35 | 5 | Sisa |
| 17 Des 2026 | 40 | 39 | 1 | Sisa |
| 18 Des 2026 | 60 | 54 | 6 | Sisa |
| **Total** | **340** | **318** | **22** | 7 hari tercatat |

Angka turunan yang tampil di laporan:

| Metrik | Nilai | Cara hitung |
|---|---:|---|
| Estimasi omzet | Rp4.770.000 | 318 porsi x Rp15.000 |
| Estimasi biaya sisa | Rp176.000 | 22 porsi x Rp8.000 |
| Rasio sisa | 6,5% | 22 dibagi 340 |
| Streak | 7 hari | 7 hari berturut-turut tercatat |
| Banner "PAS masih belajar pola usahamu" | Tidak muncul | Catatan sudah 7 hari |

Saran live saat snapshot 18 Desember 2026 dengan kondisi hujan deras:

- Perkiraan terjual: 35 porsi
- Saran produksi tambahan: 40 porsi
- Skenario cerah: 60 porsi
- Skenario hujan ringan: 40 porsi
- Skenario hujan deras: 40 porsi
- Alasan 40, bukan 35: batch minimum menu ini 20 porsi, jadi saran dibulatkan ke kelipatan batch yang aman.

> Catatan jam: tanggal dagang mengikuti tanggal kalender WIB (Asia/Jakarta) usaha. Untuk Warung Geprek yang buka 08.00 dan tutup 20.00, tanggal dagang tidak berganti pukul 20.00. Tanggal baru berganti saat tanggal kalender WIB berganti, yaitu pukul 00.00 WIB. Aturan "masih tanggal kemarin sebelum jam tutup" hanya berlaku untuk usaha yang melewati tengah malam (jam tutup lebih kecil dari jam buka). Ringkasan 7 hari dan prediksi mengikuti tanggal dagang tersebut, jadi cek ulang angka sebelum demo, terutama setelah pukul 00.00 WIB.

### Data mode demo `/demo` (tanggal tetap 10 Desember 2026)

- Usaha: Warung Bu Sari, Jakarta Selatan
- Dataset: 100% sintetis, 180 hari, 5 menu, 900 baris catatan
- Total dibuat: 49.940 porsi
- Total terjual: 46.809 porsi
- Total sisa: 3.131 porsi
- Total terbuang: 1.877 porsi
- Kejadian habis: 38 kali
- Estimasi biaya terbuang: Rp11.744.000, tampil sebagai "Rp 11,7 jt"
- Tanggal di layar: "Mode Demo - 2026-12-10", bukan tanggal hari demo
- Data tidak disimpan ke database produksi dan tidak menyentuh akun asli

Total saran per skenario cuaca:

| Menu | Cerah (+5%) | Hujan ringan (-8%) | Hujan deras (-20%) |
|---|---:|---:|---:|
| Ayam Geprek | 100 | 90 | 70 |
| Nasi Goreng | 50 | 45 | 40 |
| Es Teh | 70 | 60 | 50 |
| Mie Goreng | 40 | 35 | 30 |
| Sayur | 25 | 25 | 20 |
| **Total saran** | **285** | **255** | **210** |

Kalau tombol **Netral (0%)** diklik, totalnya 260 porsi.

### Kenapa 7 hari dan 28 hari penting

- Di bawah 7 hari catatan, Beranda menampilkan banner "PAS masih belajar pola usahamu". Akun live sudah punya 7 catatan, jadi banner ini tidak muncul.
- Mulai 7 hari, saran sudah punya cukup histori untuk dipakai sebagai rencana harian.
- Menurut catatan mesin ML PAS, adaptasi pengaruh cuaca per menu baru aktif setelah 28 hari observasi. Dengan 7 hari, sistem masih memakai pengali cuaca awal dan campuran histori dengan estimasi awal pemilik. Jangan mengklaim akun 7 hari sudah "belajar cuaca penuh".

---

## 2. Checklist Persiapan Demo

### H-1, sebelum hari demo

- [ ] Buka URL produksi dan pastikan aplikasi tampil normal.
- [ ] Login ke akun live Warung Geprek. Pastikan pil identitas menampilkan Warung Geprek dan wilayah Mulyorejo, Surabaya.
- [ ] Cek Beranda: banner "PAS masih belajar pola usahamu" tidak muncul.
- [ ] Cek Laporan 7 hari: 340 dibuat, 318 terjual, 22 sisa, Rp4.770.000 omzet, Rp176.000 biaya terbuang. Kalau tanggal WIB sudah berganti (setelah pukul 00.00 WIB), siapkan data pengganti atau gunakan `/demo` sebagai sumber angka tetap.
- [ ] Siapkan dua alamat email: satu untuk akun live contoh, satu email khusus demo onboarding. Jangan tampilkan inbox pribadi di layar.
- [ ] Rekam klip cadangan 20 sampai 30 detik untuk login OTP dan onboarding. Ini penyelamat kalau email OTP lambat masuk.
- [ ] Siapkan screenshot atau rekaman layar cadangan untuk Beranda, Hasil, dan Laporan.
- [ ] Siapkan hotspot seluler dan charger.

### 30 menit sebelum demo

- [ ] Jalankan pemanasan ML 2 sampai 5 menit sebelum demo:

```bash
cd "C:\Kuliah\Techcomfest 2027\pas-web"
node scripts/warmup-ml.mjs
```

- [ ] Pastikan keluaran berakhir dengan `[PASS]`. Kalau layanan sempat tidur, pemanasan bisa makan waktu puluhan detik.
- [ ] Kalau demo berlangsung lebih dari 10 menit tanpa memanggil prediksi, jalankan `node scripts/warmup-ml.mjs` sekali lagi.
- [ ] Buka `/demo`, klik **Cerah**, **Hujan ringan**, **Hujan deras**. Pastikan totalnya 285, 255, 210.
- [ ] Buka Beranda akun live, lalu buka `/prediksi`, klik **Hitung ulang**, pastikan saran muncul dan sumbernya terbaca.
- [ ] Matikan notifikasi desktop dan ponsel. Atur zoom browser 100 persen. Tutup tab yang tidak perlu.

### 5 menit sebelum demo

- [ ] Siapkan urutan tab: Landing, Demo, Beranda, Prediksi, Catat, Stok, Pesanan, Nota, Hasil, Laporan, Usaha, Menu.
- [ ] Pastikan akun live sudah dalam keadaan login. Jangan login ulang akun live di atas panggung kalau tidak perlu.
- [ ] Letakkan kode cadangan dan email demo di catatan terpisah, bukan di slide yang dibagikan.
- [ ] Tarik napas. Mulai dari halaman utama.

---

## 3. Alur Besar Demo 15 Menit

| Waktu | Segmen | Halaman | Aksi utama | Pesan yang ditinggalkan | Prioritas |
|---|---|---|---|---|---|
| 0:00 - 1:00 | Landing | `/` | Headline, 3 langkah, simulasi cuaca ilustrasi | Masalah nyata dan janji yang jelas | Wajib |
| 1:00 - 3:15 | Mode demo | `/demo` | 285 menjadi 210, alasan, riwayat 14 hari | Bisa dicoba langsung, transparan, tanpa risiko data | Wajib |
| 3:15 - 4:45 | Login dan onboarding | `/login`, `/register`, `/onboarding` | OTP 8 angka, 4 langkah profil | Tanpa password, cepat, lokasi siap untuk cuaca | Penting |
| 4:45 - 7:00 | Beranda | `/beranda` | Saran utama, alasan, KPI, rencana stok, panduan | Satu layar untuk keputusan pagi | Wajib |
| 7:00 - 8:30 | Prediksi dan cuaca | `/prediksi` | Skenario cerah, ringan, deras, hitung ulang | Saran bisa diuji sebelum masak | Wajib |
| 8:30 - 9:50 | Catat dan stok | `/catat`, `/stok` | Dua tahap pencatatan, stok, riwayat | Modal data untuk saran berikutnya | Wajib |
| 9:50 - 10:40 | Pesanan dan nota | `/order`, `/nota` | Papan pre-order, nota masuk | Operasional lebih rapi | Opsional |
| 10:40 - 11:40 | Hasil | `/hasil` | Pemanfaatan sisa, grafik, streak | Dampak bisa dievaluasi | Penting |
| 11:40 - 12:25 | Laporan omzet | `/laporan` | Omzet, total dibuat, sisa, biaya | Keputusan produksi terhubung ke rupiah | Wajib |
| 12:25 - 13:25 | Usaha dan menu | `/usaha`, `/usaha/menu` | Profil, lokasi cuaca, biaya, menu | Data usaha menentukan ketepatan saran | Penting |
| 13:25 - 14:30 | Penutup | Semua | Ringkas 3 pilar, ajakan coba | PAS menutup lingkaran harian | Wajib |

Kalau waktu mepet, potong bagian opsional lebih dulu: Pesanan dan Nota, lalu detail Kelola Menu, lalu onboarding live (ganti dengan klip cadangan).

---

## 4. Naskah Langkah demi Langkah

### Segmen 1 (0:00 - 1:00) Landing page: masalah dan janji

**Tujuan:** Juri langsung paham masalah yang dipecahkan PAS.

**Aksi:**

1. Buka `https://pas-web-theta.vercel.app`.
2. Diam 2 sampai 3 detik, biarkan toples 3D berputar. Tunjuk headline "Masak secukupnya. Jual lebih banyak."
3. Tunjuk tiga langkah di bawahnya: "Catat hasil harian", "Dapat saran produksi", "Bikin yang pas".
4. Scroll ke bagian "Satu angka. Satu alasan. Paham dalam 10 detik." Tunjuk contoh "86 porsi menu andalanmu".
5. Scroll ke bagian "Hujan besok? Lihat dulu dampaknya." Klik **Cerah**, **Hujan ringan**, **Hujan deras**. Angka ilustrasi berubah 91, 82, 73 porsi.
6. Scroll ke penutup "Makin pas tiap hari." Jangan lama-lama di bagian ini.

**Narasi:**

> "Ini PAS, Produksi yang Pas. Masalah pemilik warung makanan itu sederhana: kalau masak kebanyakan, sisa jadi biaya. Kalau masak kurang, pembeli kecewa dan kehilangan omzet. PAS membantu menjawab satu pertanyaan: hari ini sebaiknya bikin berapa porsi? Caranya tiga langkah: catat hasil harian, dapat saran produksi, lalu bikin yang pas. Di halaman ini ada simulasi cuaca ilustrasi. Tapi biar tidak cuma lihat tampilan, kita langsung coba data interaktifnya."

**Catatan angka:**

- Pemilih skenario di landing menampilkan 91, 82, dan 73 porsi. Ini ilustrasi di landing.
- Total 5 menu di halaman `/demo` adalah 285, 255, dan 210 porsi. Jangan campur keduanya.
- Angka "18% lebih sedikit sisa", "Rp142K", dan "92% hari sesuai saran" adalah contoh di halaman, bukan hasil audit.

**Transisi:** Klik **Coba demo**.

---

### Segmen 2 (1:00 - 3:15) Mode Demo `/demo`: coba tanpa login

**Tujuan:** Juri melihat produk bekerja, bukan cuma dijelaskan.

**Aksi:**

1. Klik **Coba demo** dari landing atau buka `/demo`.
2. Tunjuk pil "Warung Bu Sari - Demo" dan tanggal "Mode Demo - 2026-12-10".
3. Tunjuk tiga kartu ringkasan:
   - Total saran: 285 porsi, cuaca Cerah Berawan
   - Data contoh: 180 hari, 5 menu
   - Biaya terbuang: Rp 11,7 jt, 38x habis
4. Klik **Hujan ringan (-8%)**. Total saran berubah menjadi 255 porsi.
5. Klik **Hujan deras (-20%)**. Total saran berubah menjadi 210 porsi.
6. Klik baris menu **Ayam Geprek** di panel "5 Menu". Panel kanan menampilkan saran 70 porsi. Tunjuk kotak perbandingan: Cerah 100, Hujan ringan 90, Hujan deras 70.
7. Klik **Kenapa angka ini?** Tunjuk penjelasan dan tiga faktor utama:
   - Pola hari Kamis: -8%
   - Hujan Deras: -20%
   - Catatan sisa kemarin: 5 sisa
8. Klik **Lihat 14 hari lengkap**. Tunjuk tabel tanggal, cuaca, dibuat, terjual, sisa, dan status. Sebut satu contoh status "Habis" dan "Dibuang". Klik lagi **Ringkas riwayat (5 hari)** untuk menutup.
9. Kalau masih ada waktu, klik **Nasi Goreng** untuk menunjukkan menu lain juga berubah. Cukup 5 detik.
10. Scroll ke bawah, tunjuk ajakan "Pakai data usahamu sendiri?" dan tombol **Daftar gratis dengan email OTP**.

**Narasi:**

> "Ini mode demo. Datanya sintetis, 180 hari, 5 menu, dan tidak perlu login. Jadi juri bisa mencoba tanpa takut merusak data asli. Awalnya cerah, total saran 285 porsi. Saya ubah ke hujan ringan, turun jadi 255. Hujan deras, turun jadi 210. Kenapa berubah? Kita klik Ayam Geprek. Sarannya 70 porsi. Di bawahnya langsung terlihat perbandingan cuaca dan faktor penentunya: pola hari Kamis, penyesuaian hujan deras, dan sisa kemarin. Tidak ada kotak hitam. Kalau ingin bukti histori, buka 14 hari lengkap. Ini yang membuat pemilik berani mengambil keputusan."

**Angka acuan:**

| Aksi | Hasil |
|---|---:|
| Awal, Cerah | 285 porsi |
| Hujan ringan | 255 porsi |
| Hujan deras | 210 porsi |
| Netral, opsional | 260 porsi |
| Ayam Geprek saat hujan deras | 70 porsi |
| Perkiraan terjual Ayam Geprek saat hujan deras | 74 porsi |
| Rentang aman Ayam Geprek saat hujan deras | 70 sampai 80 porsi |
| Nasi Goreng saat hujan deras | 40 porsi |

**Kalau ditanya kenapa 70, bukan 74:** saran produksi mempertimbangkan risiko sisa dan pembulatan batch, bukan sekadar menyalin angka perkiraan penjualan.

**Kalau ditanya kenapa tanggalnya 10 Desember 2026:** itu tanggal tetap dataset demo supaya hasilnya selalu sama dan bisa diulang. Ini data sintetis, bukan data hari ini.

**Rencana cadangan:** kalau halaman tampil dengan pilihan cuaca lain, klik **Cerah** dulu. Kalau animasi terasa lambat, tunggu sebentar atau klik ulang. Mode demo berjalan lokal, jadi tetap jalan meski layanan ML sedang dingin atau offline.

**Jangan:** mengklaim tanggal demo adalah tanggal hari ini, atau mengklaim data Warung Bu Sari adalah data pelanggan nyata.

**Transisi:** "Sekarang kita lihat bagaimana pemilik memakai data usahanya sendiri."

---

### Segmen 3 (3:15 - 4:45) Login OTP dan onboarding

**Tujuan:** Menunjukkan akses yang mudah dan aman, serta profil usaha yang siap dipakai untuk cuaca.

**Pilih salah satu cara:**

- **Cara live penuh:** daftar dengan email khusus demo, tunjukkan OTP dan onboarding, lalu keluar dan masuk ke akun live Warung Geprek. Butuh dua kali OTP dan sekitar 1,5 sampai 2 menit.
- **Cara hemat waktu, disarankan untuk demo 7 menit:** pakai akun live yang sudah login. Putar klip cadangan 20 sampai 30 detik untuk OTP dan onboarding, atau tunjukkan halaman `/register` sebelum mulai. Setelah itu langsung masuk ke Beranda Warung Geprek.

**Aksi untuk akun baru:**

1. Klik **Masuk** atau **Mulai usaha saya**.
2. Di halaman daftar, tunjuk judul "Mulai usaha bersama PAS" dan keterangan "kode OTP email 8 angka tanpa kata sandi".
3. Isi **Alamat email** dengan email khusus demo, lalu klik **Kirim kode daftar**.
4. Buka inbox email demo. Tunjuk email OTP. Masukkan kode 8 angka di layar **Periksa emailmu**, lalu klik **Verifikasi & mulai**.
5. Halaman **Kenalan dulu, yuk.** muncul. Tunjukkan empat langkah:
   - **Nama usaha:** isi contoh, misalnya "Warung Geprek".
   - **Kategori:** bisa pilih lebih dari satu.
   - **Lokasi:** cari kecamatan atau kota se-Indonesia, contoh "Mulyorejo" atau "Surabaya". Pilih hasil yang sesuai. Tunjukkan koordinat dan keterangan "Prakiraan cuaca Open-Meteo".
   - **Jam buka:** misalnya buka 10.00 dan tutup 20.00.
6. Klik **Lanjut** di tiap langkah, lalu **Simpan profil** di langkah terakhir.
7. Tunjuk layar "Profil usaha siap." lalu klik **Buka Beranda & panduan**. Panduan interaktif akan terbuka otomatis untuk akun baru.
8. Kalau tadi memakai akun baru, buka menu avatar di kanan atas, klik **Keluar dari akun**, lalu masuk dengan email akun live Warung Geprek. Untuk demo hemat waktu, langkah ini diganti dengan langsung membuka tab Beranda akun live yang sudah login.

**Aksi untuk akun lama (Warung Geprek):**

1. Kalau sesi masih login, langsung buka Beranda. Kalau perlu ganti akun, buka menu avatar di kanan atas, klik **Keluar dari akun**.
2. Di `/login`, isi email akun live, klik **Kirim kode email**, lalu masukkan kode 8 angka dan klik **Verifikasi & masuk**.
3. Akun yang sudah punya usaha langsung masuk ke `/beranda`.

**Narasi:**

> "Untuk memakai data sendiri, pendaftarannya cukup dengan email. Tidak ada kata sandi yang perlu diingat. PAS mengirim kode 8 angka ke email, lalu kode itu diverifikasi. Akun baru langsung diajak mengisi empat hal: nama usaha, kategori, lokasi, dan jam buka. Lokasinya dicari sampai kecamatan supaya prakiraan cuaca dari Open-Meteo sesuai dengan titik usaha. Setelah selesai, PAS langsung membuka Beranda dan panduan penggunaan. Akun yang sudah punya usaha tinggal masuk dan langsung bekerja."

**Rencana cadangan OTP:**

- Email belum masuk: cek folder spam atau promosi. Tunggu beberapa detik. Tombol kirim ulang punya jeda 60 detik.
- Masih belum masuk dalam 20 detik: jangan debug di panggung. Pindah ke klip cadangan atau langsung ke akun live yang sudah login.
- Jangan menampilkan inbox pribadi yang berisi email lain. Gunakan email khusus demo.

**Jangan:** mengetik email pribadi atau kata sandi di layar yang direkam.

**Transisi:** "Sekarang kita masuk ke akun contoh yang sudah punya 7 hari catatan."

---

### Segmen 4 (4:45 - 7:00) Beranda: keputusan pagi dalam satu layar

**Tujuan:** Menunjukkan nilai utama PAS dalam 10 detik pertama: angka saran, alasan, dan tindakan.

**Aksi:**

1. Pastikan berada di `/beranda` akun Warung Geprek. Tunjuk pil identitas usaha di kiri atas dan chip "7 hari konsisten" di kanan atas.
2. Tunjuk kartu utama dengan label **"Hari ini sebaiknya bikin"** atau **"Saran produksi hari ini"**. Pada snapshot 18 Desember 2026 dengan hujan deras, angkanya 40 porsi Ayam Geprek. Baca juga kalimat konteks di bawahnya.
3. Tunjuk tombol **Lihat alasan** dan **Catat hari ini**. Jangan klik simpan apa pun.
4. Tunjuk tiga kartu metrik: **Rencana hari ini**, **Sisa 7 hari**, **Stok perlu diperiksa**. Jelaskan bahwa total sisa 7 hari adalah 22 porsi dan tidak ada peringatan stok karena tidak ada stok lama.
5. Scroll ke **Rencana & Stok**. Tunjuk tab status dan menu di dalam tabel. Buka menu tiga titik di satu baris untuk menunjukkan pilihan **Konfirmasi jumlah**, **Ubah rencana**, dan **Catat penggunaan**, lalu tutup kembali tanpa memilih.
6. Scroll ke **Tugas hari ini** dan **Aksi cepat**. Sebut tombol **Catat penjualan**, **Catat nota**, **Pesanan & PO**, **Laporan omzet**.
7. Buka tombol info `i` di kanan atas berlabel **Panduan penggunaan PAS**. Tunjukkan langkah panduan pertama, klik lanjut satu kali, lalu tutup. Kalau panduan terbuka otomatis karena akun baru, jelaskan bahwa itu tur interaktif untuk pengguna baru.
8. Kalau akun punya lebih dari satu menu, tunjuk **Checklist produksi hari ini** dengan tombol **Mulai masak** yang berubah menjadi **Sedang dimasak**. Di akun contoh dengan satu menu, bagian ini tidak wajib ditunjukkan.

**Narasi:**

> "Ini Beranda. Dalam sekali lihat, pemilik langsung tahu saran hari ini. Di akun contoh, dengan 7 hari catatan dan kondisi hujan deras, sarannya 40 porsi Ayam Geprek. Di bawahnya ada ringkasan rencana, sisa 7 hari, dan stok yang perlu diperiksa. Kalau ingin tahu alasannya, klik Lihat alasan. Kalau sudah siap mencatat, klik Catat hari ini. Semua tugas harian dan akses cepat ke catatan, nota, pesanan, dan laporan ada di satu halaman. Untuk pengguna baru, panduan interaktif ini muncul otomatis dan bisa dibuka lagi kapan saja lewat tombol info."

**Catatan akurasi:** teks **Lihat cara PAS menghitung saran** di Beranda sudah dirapikan dan tidak lagi menyebut pre-order. Prediksi memakai catatan penjualan harian, stok, dan cuaca. Jelaskan tiga bahan itu saat demo.

**Kalau muncul banner "PAS masih belajar pola usahamu":** berarti total hari yang punya catatan dalam 30 hari terakhir kurang dari 7, biasanya karena data belum terisi. Jangan berpura-pura. Katakan: "Banner ini muncul karena catatan akun contoh belum mencapai 7 hari, jadi PAS masih memakai estimasi awal." Lalu pindah ke `/demo` untuk angka tetap.

**Kalau muncul label "Estimasi lokal sementara":** jelaskan itu fallback yang memang disengaja saat layanan ML tidak merespons, lalu lanjutkan demo. Jangan sebut itu sebagai hasil model live.

**Transisi:** Klik **Lihat alasan** untuk masuk ke halaman Prediksi.

---

### Segmen 5 (7:00 - 8:30) Prediksi dan simulasi cuaca `/prediksi`

**Tujuan:** Menunjukkan bahwa saran bisa diuji terhadap skenario cuaca, sumbernya jelas, dan batas kemampuannya jujur.

**Aksi:**

1. Dari tombol **Lihat alasan**, atau lewat tab **Hasil** lalu sub-tab **Prediksi & Cuaca**, buka `/prediksi`.
2. Tunjuk judul **Prediksi & simulasi cuaca**, badge total saran, dan kartu **Simulasi skenario cuaca (tanggal)**.
3. Tunjuk baris **Sumber: Mesin ML PAS (live)** atau **Sumber: Estimasi lokal sementara**. Bacakan apa adanya sesuai yang tampil.
4. Tunjuk tiga pilihan: **Cerah +5%**, **Hujan ringan -8%**, **Hujan deras -20%**. Klik masing-masing dan tunjuk badge total serta angka porsi tambahan di kartu Ayam Geprek.
5. Pada snapshot akun contoh, kartu Ayam Geprek menampilkan perkiraan terjual 35, saran 40 porsi tambahan, dan skenario cerah 60, hujan ringan 40, hujan deras 40.
6. Tunjuk teks alasan di bawah judul menu dan kartu faktor penjelas.
7. Klik **Hitung ulang** satu kali. Tunggu sampai selesai. Kalau warm, biasanya beberapa detik. Kalau jatuh ke fallback, bacakan label sumber yang muncul.
8. Tunjuk catatan di bawah pilihan cuaca: pengali +5%, -8%, -20% adalah estimasi awal; setelah 28 hari, mesin ML menyesuaikan pengaruh cuaca Open-Meteo per menu.

**Narasi:**

> "Halaman ini menjawab pertanyaan: kalau besok hujan, apa yang berubah? Saran produksi dihitung dari riwayat penjualan, stok layak jual, dan cuaca. Kita bisa coba skenario cerah, hujan ringan, atau hujan deras, dan angkanya langsung berubah. Di akun contoh, dengan 7 hari catatan, prediksinya 35 porsi dan sarannya 40 karena batch minimum 20. Kenapa 40? Supaya masih aman terhadap ketidakpastian dan tetap bisa dibuat dalam kelipatan batch. Sumber saran juga ditulis terang-terangan. Kalau layanan ML sedang dingin atau gangguan, PAS memakai estimasi lokal sementara dan memberi label, bukan diam-diam menampilkan angka seolah-olah dari ML live. Setelah 28 hari catatan, model menyesuaikan pengaruh cuaca per menu."

**Angka acuan snapshot:**

| Item | Nilai |
|---|---:|
| Perkiraan terjual | 35 porsi |
| Saran produksi tambahan | 40 porsi |
| Skenario cerah | 60 porsi |
| Skenario hujan ringan | 40 porsi |
| Skenario hujan deras | 40 porsi |

**Kalau sumber tertulis "Estimasi lokal sementara":**

> "Ini fallback lokal sementara. Fungsinya menjaga aplikasi tetap memberi saran saat layanan ML belum merespons. Setelah layanan siap, tombol Hitung ulang akan mengambil saran dari mesin ML."

**Kalau muncul "Belum ada menu untuk diprediksi":** akun belum punya menu aktif. Buka `/usaha/menu` atau gunakan akun yang sudah berisi menu.

**Jangan:** menjanjikan cuaca pasti, atau mengatakan pengali cuaca sudah terbukti sebab-akibat. Faktor cuaca awal adalah heuristik dan dijelaskan begitu di aplikasi.

**Transisi:** "Setelah tahu targetnya, bagaimana mencatat kenyataannya?"

---

### Segmen 6 (8:30 - 9:50) Catat dan Stok: data harian yang mudah diisi

**Tujuan:** Menunjukkan bahwa pencatatan cepat dan hasilnya langsung terhubung ke stok serta laporan.

**Aksi di `/catat`:**

1. Dari Beranda klik **Catat hari ini**, atau buka sub-tab **Penjualan**. Halaman berjudul **Catat hari ini**.
2. Tunjuk dua tahap:
   - **Sebelum buka:** isi **Cek stok awal** dan **Dibuat hari ini**, lalu klik **Simpan catatan pagi & lanjut**.
   - **Setelah tutup:** isi **Dibuat**, **Terjual**, dan **Sisa hari ini**. Tentukan berapa yang **Simpan ke stok besok** dan berapa yang **Sisa tidak disimpan**. Kalau tidak disimpan, pilih alasannya, misalnya dibuang atau dibagikan/dipakai sendiri. Centang pernyataan "Saya sudah memeriksa kondisi sisa dan memastikan yang disimpan masih layak jual." lalu klik **Simpan catatan akhir hari**.
3. Di akun contoh, catatan 18 Desember 2026 sudah tersimpan dengan angka 60 dibuat, 54 terjual, sisa 6. Tampilkan ringkasan tersimpan atau mode ubahnya, tapi **jangan menekan simpan**. Gunakan angka ini untuk menjelaskan alur.
4. Jika memakai akun uji terpisah, silakan isi dan simpan satu catatan sebagai praktik. Jangan lakukan di akun live contoh.

**Aksi di `/stok`:**

1. Klik sub-tab **Stok**. Halaman berjudul **Stok harian**.
2. Tunjuk kartu ringkasan **Stok awal**, **Dibuat hari ini**, **Sisa fisik**, **Terbuang**.
3. Tunjuk kartu menu dengan field **Stok awal**, **Dibuat hari ini**, **Sisa fisik**, **Terbuang**, lalu hasil hitung **Perkiraan terjual** dan **Sisa layak jual**.
4. Tunjuk tombol **Simpan stok hari ini** dan bagian **Riwayat stok tersimpan**. Jangan menekan simpan di akun live contoh.

**Narasi:**

> "Pencatatan di PAS dibuat dua tahap supaya tidak memberatkan. Pagi, pemilik cukup isi stok awal dan berapa porsi yang dibuat. Malam, isi terjual dan sisa. PAS otomatis menghitung sisa, memisahkan yang masih layak jual untuk besok, dan mencatat yang tidak disimpan beserta alasannya. Kalau sisa dibuang, itu masuk evaluasi biaya terbuang. Kalau dibagikan atau dipakai sendiri, tidak dihitung sebagai sampah. Halaman Stok membantu memeriksa kondisi fisik dan masa jual. Data inilah yang membuat saran berikutnya makin dekat dengan kenyataan usaha."

**Bedakan dengan jelas:**

- **Catat** adalah catatan penjualan harian dan perlakuan sisa.
- **Stok** adalah pemeriksaan stok fisik, stok lama layak jual, dan barang terbuang.
- **Pesanan dan Nota** adalah papan operasional tambahan, bukan input prediksi saat ini.

**Kalau halaman menampilkan ringkasan tersimpan:** jangan bingung. Itu bukti catatan sudah masuk. Bacakan angkanya, lalu lanjut ke Stok tanpa mengubah apa pun.

**Kalau catatan hari ini kosong karena tanggal WIB sudah berganti (setelah pukul 00.00 WIB):** jelaskan bahwa tanggal dagang sudah pindah ke tanggal baru, lalu jangan isi data palsu di akun live. Gunakan akun uji atau lanjut ke halaman lain.

**Transisi:** "Selain penjualan harian, ada juga pesanan dan nota masuk."

---

### Segmen 7 (9:50 - 10:40) Pesanan & PO `/order` dan Nota `/nota`

**Tujuan:** Menunjukkan kelengkapan operasional tanpa mengklaim berlebihan.

**Aksi di `/order`:**

1. Klik sub-tab **Pesanan & PO**.
2. Tunjuk judul **Daftar pesanan & pre-order** dan form **Tambah pesanan baru**.
3. Sebut field **Nama pemesan**, **Jenis pesanan** (Dine-in, Takeaway, Pre-order), daftar item, dan **Catatan**. Contoh placeholder: "Ibu Rina / Kantor Kecamatan" dan "Diambil besok jam 11.00, sambal pisah".
4. Tunjuk tombol **Simpan pesanan**, filter **Semua**, **Sedang jalan**, **Pre-order**, **Selesai**, serta kolom status **Baru**, **Disiapkan**, **Selesai**.
5. Jangan menyimpan pesanan palsu di akun live contoh.

**Aksi di `/nota`:**

1. Klik sub-tab **Nota**.
2. Tunjuk judul **Catat nota masuk** dan form **Input nota baru** dengan field nama atau keterangan nota, saluran, item, catatan tambahan, lalu tombol **Simpan nota**.
3. Tunjuk penanda **Sudah dicatat** dan **Perlu dicek**. Jelaskan nota dari WhatsApp, Instagram, atau kertas bisa dimasukkan lalu diperiksa.

**Narasi:**

> "Selain penjualan harian, pemilik sering menerima pesanan dan nota dari WhatsApp, Instagram, atau catatan kertas. Di sini ada papan pesanan dan pre-order dengan status Baru, Disiapkan, dan Selesai, serta halaman nota masuk yang bisa ditandai sudah dicatat atau masih perlu dicek. Ini membuat operasional lebih rapi. Perlu jujur, pesanan dan nota saat ini adalah modul operasional. Prediksi PAS memakai catatan penjualan harian, stok, dan cuaca. Jadi jangan menganggap pesanan otomatis mengubah saran."

**Kalau waktu mepet:** lewati segmen ini, cukup sebut keberadaannya dalam satu kalimat saat menutup.

**Transisi:** "Sekarang kita lihat dampaknya dalam angka."

---

### Segmen 8 (10:40 - 11:40) Hasil: dampak yang bisa dievaluasi

**Tujuan:** Menunjukkan bahwa PAS bukan cuma pemberi saran, tetapi juga alat evaluasi.

**Aksi:**

1. Buka tab **Hasil**, lalu sub-tab **Ringkasan**. Judul halaman **Pemanfaatan sisa & hasil usaha**.
2. Tunjuk pilihan periode **7 hari** dan **14 hari**. Di akun contoh, pilih 7 hari.
3. Tunjuk bagian **Pemanfaatan sisa tercatat**: **Dibagikan**, **Dipakai sendiri**, **Disimpan layak jual**. Di data contoh, seluruh 22 porsi sisa tercatat dibuang, jadi angka dibagikan, dipakai sendiri, dan disimpan layak jual bernilai 0.
4. Tunjuk **Yang masih bisa dikurangi**. Sorot kolom **Biaya/satuan (Rp)**. Jelaskan bahwa dengan 22 porsi sisa dan biaya Rp8.000 per porsi, estimasi biaya terbuang Rp176.000. Jangan ubah angkanya di akun live contoh.
5. Tunjuk **Penjualan harian & kelengkapan catatan**. Di akun contoh, 7 hari tercatat, total terjual 318 porsi, rata-rata sekitar 45 porsi per hari.
6. Tunjuk **Streak & pencapaian**: 7 hari konsisten.
7. Tunjuk **Alat analisis lainnya**: **Laporan omzet & menu terlaris**, **Simulasi prediksi & cuaca**, **Daftar pre-order & pesanan**.
8. Sebut bagian **Perbandingan dua periode** akan terisi saat histori sudah mencakup periode sebelumnya. Dengan akun 7 hari, jangan paksa menunjukkan perbandingan yang belum ada.

**Narasi:**

> "Setelah mencatat, pemilik tidak berhenti di saran. Halaman Hasil menunjukkan apa yang terjadi. Berapa sisa yang dibagikan, dipakai sendiri, atau masih layak jual. Berapa biaya yang masih bisa ditekan. Bagaimana tren penjualan harian dan konsistensi mencatat. Di akun contoh, 7 hari catatan menghasilkan 318 porsi terjual, 22 porsi sisa, dan estimasi biaya terbuang Rp176.000. Angka ini bukan janji penghematan. Ini cermin dari catatan pemilik, supaya ia tahu di mana uangnya bocor dan apa yang bisa diperbaiki."

**Kalau halaman kosong:** pesan "Belum ada catatan harian untuk dibandingkan" muncul kalau data belum cukup. Arahkan ke akun contoh atau mode demo. Jangan isi data palsu.

**Transisi:** "Kalau tadi kita lihat sisa dan dampak, sekarang kita lihat omzet dan menu terlaris."

---

### Segmen 9 (11:40 - 12:25) Laporan Omzet `/laporan`

**Tujuan:** Menghubungkan keputusan produksi dengan omzet dan biaya dalam rupiah.

**Aksi:**

1. Klik sub-tab **Laporan Omzet** di bawah tab **Hasil**.
2. Tunjuk judul **Laporan omzet & sisa**, pilihan periode **7 hari**, **14 hari**, **30 hari**, dan filter **Semua menu**.
3. Tunjuk empat kartu utama:
   - **Estimasi omzet:** Rp4.770.000
   - **Total dibuat:** 340 porsi
   - **Total sisa:** 22 porsi
   - **Biaya terbuang:** Rp176.000
4. Tunjuk grafik **Porsi terjual per hari** dan bagian **Menu terlaris**. Di akun contoh, Ayam Geprek adalah satu-satunya menu dan otomatis menjadi terlaris.
5. Opsional: klik periode **14 hari** untuk menunjukkan totalnya tetap sama karena data baru mencakup 7 hari. Kembalikan ke **7 hari**.

**Narasi:**

> "Halaman ini untuk pemilik yang ingin melihat uangnya. Omzet dihitung dari porsi terjual dikali harga jual. Biaya terbuang dihitung dari sisa yang dibuang dikali estimasi modal per porsi. Di akun contoh, 7 hari catatan berisi 340 porsi dibuat, 318 porsi terjual, dan 22 porsi sisa. Estimasi omzetnya Rp4.770.000 dan estimasi biaya terbuang Rp176.000. Kalau harga jual atau modal di menu belum benar, angka ini ikut menyesuaikan. Jadi pemilik bisa menjawab pertanyaan sederhana: produksi hari ini untung, atau sisa makanan yang menelan biaya?"

**Kalau angka berbeda dari snapshot:** cek tanggal, periode, dan filter menu. Bacakan yang tampil. Jangan memaksa angka snapshot kalau tanggal sudah berganti.

**Transisi:** "Terakhir, kita lihat tempat mengatur usaha dan menu."

---

### Segmen 10 (12:25 - 13:25) Usaha dan Kelola Menu

**Tujuan:** Menunjukkan bahwa saran PAS bisa disesuaikan dengan profil, lokasi, harga, dan aturan produksi tiap usaha.

**Aksi di `/usaha`:**

1. Klik pil identitas usaha di kiri atas, atau buka menu avatar lalu **Profil usaha & lokasi**.
2. Tunjuk bagian **Profil usaha & jam operasional**: nama panggilan atau pemilik, nama usaha, kategori yang bisa dipilih lebih dari satu, jam buka, jam tutup.
3. Tunjuk **Lokasi untuk cuaca**. Tunjukkan pencarian wilayah Indonesia dan contoh koordinat. Jangan mengganti lokasi akun live contoh.
4. Tunjuk **Biaya per satuan menu**, **Akun aktif** (nama pemilik, email, usaha aktif, wilayah cuaca), dan tombol **Keluar**.
5. Jangan menekan simpan atau hapus di akun live contoh.

**Aksi di `/usaha/menu`:**

1. Buka sub-tab **Kelola Menu**.
2. Tunjuk menu **Ayam Geprek** dengan harga jual Rp15.000 dan estimasi modal Rp8.000.
3. Klik **Tambah menu** untuk membuka form, lalu tunjuk field **Nama menu**, **Harga jual**, **Estimasi modal / HPP**, **Masa jual**, **Kapasitas produksi**, **Batch minimum**, dan status aktif. Tutup form tanpa menyimpan.
4. Tutup juga dengan menyebut aksi **Ubah**, **Nonaktifkan / Aktifkan**, dan **Hapus**. Jangan klik **Hapus**.

**Narasi:**

> "Data usaha menentukan ketepatan saran. Di sini pemilik mengatur nama, kategori, jam buka, dan lokasi sampai kecamatan. Koordinat lokasi dipakai untuk mengambil prakiraan cuaca Open-Meteo. Di Kelola Menu, setiap menu punya harga jual, estimasi modal, masa jual, kapasitas, dan batch minimum. Batch minimum ini penting. Kalau prediksi 35 porsi tetapi batch minimum 20, PAS membulatkan saran ke 40 supaya keputusan bisa langsung dipakai di dapur. Menu juga bisa diubah, dinonaktifkan sementara, atau dihapus."

**Kalau pencarian lokasi kosong:** ketik nama kecamatan atau kota lain, misalnya "Surabaya" atau "Mulyorejo". Kalau tetap gagal, jangan ubah lokasi saat demo.

**Jangan:** menekan **Hapus**, **Nonaktifkan**, atau **Simpan profil & lokasi** di akun live contoh.

**Transisi:** kembali ke Beranda atau tetap di halaman ini untuk penutup.

---

### Segmen 11 (13:25 - 14:30) Penutup dan ajakan mencoba

**Tujuan:** Menutup dengan tiga pilar nilai dan langkah berikutnya untuk juri.

**Aksi:**

1. Buka kembali Beranda atau tampilkan halaman utama di tab lain.
2. Tunjuk pil usaha dan saran utama.
3. Akhiri dengan senyum, lalu buka sesi tanya jawab.

**Narasi penutup:**

> "Jadi PAS bukan sekadar kalkulator. PAS menutup lingkaran harian pemilik usaha makanan. Pagi, pemilik tahu target produksi dan alasannya. Siang, ia bisa memasak sesuai rencana atau menyesuaikan cuaca. Malam, ia mencatat kenyataan. Besoknya, saran dan laporan makin dekat dengan usaha nyatanya. Ada tiga hal yang kami ingin juri ingat. Pertama, angkanya konkret. Kedua, alasannya terbuka. Ketiga, dampaknya bisa diukur. Juri bisa langsung mencoba mode demo tanpa login di halaman Demo, atau mulai usaha sendiri dengan email di halaman Masuk. Terima kasih."

**Kalimat ajakan:**

> "Silakan buka `pas-web-theta.vercel.app/demo` kalau ingin mencoba sendiri. Tidak perlu login, dan tidak ada data asli yang tersentuh."

---

## 5. Versi Cepat 7 Menit untuk Meja Juri

Kalau juri hanya memberi 7 menit, pakai urutan ini. Mulai dari akun live yang sudah login dan tab demo yang sudah siap.

| Waktu | Aksi | Narasi inti |
|---|---|---|
| 0:00 - 0:40 | Tab Landing: headline, 3 langkah, langsung klik **Coba demo** | "PAS menjawab satu pertanyaan: hari ini sebaiknya bikin berapa porsi?" |
| 0:40 - 2:20 | Di `/demo`: klik **Hujan deras** (285 menjadi 210), klik **Ayam Geprek**, buka **Kenapa angka ini?**, buka **Lihat 14 hari lengkap** | "Data sintetis 180 hari, tanpa login, dan alasannya terbuka." |
| 2:20 - 4:00 | Tab Beranda akun live: pil usaha, kartu saran 40 porsi, **Lihat alasan**, tiga KPI, **Rencana & Stok**, tombol info `i` sebentar | "Dengan 7 hari catatan, saran langsung bisa dipakai dan dipantau." |
| 4:00 - 5:10 | `/prediksi`: klik tiga skenario, tunjuk sumber, klik **Hitung ulang**, tunjuk catatan 28 hari | "Skenario cuaca bisa diuji; sumber dan batas kemampuan dijelaskan." |
| 5:10 - 5:40 | `/catat`: tunjuk dua tahap dan ringkasan tersimpan 60/54/6. Jangan simpan. | "Cukup pagi dan malam; sisanya dihitung otomatis." |
| 5:40 - 6:20 | `/hasil` lalu `/laporan`: tunjuk Rp176.000 dan Rp4.770.000 | "Dampaknya terukur dalam rupiah, bukan cuma grafik." |
| 6:20 - 7:00 | `/usaha/menu` sebentar, lalu penutup | "Profil, lokasi, harga, dan batch bisa disesuaikan. Coba di `/demo`." |

**Kalau waktunya tinggal 5 menit:** lewati Beranda detail dan Usaha/Menu, langsung dari mode demo ke Beranda, Prediksi, Hasil, Laporan, penutup.

**Kalau waktunya tinggal 3 menit:** pakai naskah video di bagian berikut sebagai panduan bicara, dan tunjukkan `/demo`, Beranda, lalu Laporan.

---

## 6. Naskah Video Demo 3 Menit

Format untuk rekaman layar. Tidak wajib menampilkan wajah. Fokus pada alur dan angka yang terbaca.

| Waktu | Visual | Narasi |
|---|---|---|
| 0:00 - 0:25 | Landing page, toples 3D, headline, tiga langkah | "Pemilik warung makanan sering bingung: hari ini sebaiknya masak berapa porsi? Kebanyakan jadi sisa dan rugi. Kurang, pembeli kecewa. PAS membantu menjawabnya dengan tiga langkah: catat hasil harian, dapat saran produksi, lalu bikin yang pas." |
| 0:25 - 1:05 | `/demo`: total 285, klik **Hujan deras** menjadi 210, klik **Ayam Geprek**, buka **Kenapa angka ini?**, buka **Lihat 14 hari lengkap** | "Di mode demo, kita bisa langsung mencoba tanpa login dengan data sintetis 180 hari Warung Bu Sari. Awalnya total saran 285 porsi. Saat skenario diubah ke hujan deras, totalnya turun menjadi 210. Klik Ayam Geprek, muncul saran 70 porsi, perbandingan cuaca, dan alasan sederhana: pola hari, cuaca, dan sisa kemarin. Riwayat 14 hari juga bisa dibuka." |
| 1:05 - 1:30 | `/register` atau `/login`: isi email, layar OTP, onboarding 4 langkah, layar "Profil usaha siap." | "Untuk memakai data sendiri, daftar cukup dengan email. Tidak perlu kata sandi. Kode 8 angka dikirim ke email, lalu akun baru mengisi profil usaha: nama, kategori, lokasi, dan jam buka." |
| 1:30 - 2:15 | `/beranda`: saran 40 porsi, KPI, **Rencana & Stok**, tombol info. Lalu `/prediksi`: skenario, sumber, **Hitung ulang** | "Di Beranda, pemilik langsung melihat saran hari ini beserta ringkasan rencana, sisa, dan stok. Tombol Lihat alasan membawa ke halaman Prediksi. Di sini skenario cuaca bisa diuji, sumber saran ditampilkan terbuka, dan setelah 28 hari catatan, mesin ML menyesuaikan pengaruh cuaca per menu." |
| 2:15 - 2:40 | `/catat`: dua tahap, angka 60/54/6. `/stok` sebentar. `/hasil` dan `/laporan`: Rp176.000 dan Rp4.770.000 | "Pencatatan dilakukan dua tahap, pagi dan setelah tutup. Dari catatan itu, halaman Hasil dan Laporan menghitung pemanfaatan sisa, omzet, dan biaya terbuang. Di akun contoh: 340 porsi dibuat, 318 terjual, 22 sisa, estimasi omzet Rp4.770.000, dan biaya terbuang Rp176.000." |
| 2:40 - 3:00 | `/usaha/menu`: harga, modal, batch minimum. Kembali ke Beranda atau landing | "Harga, modal, masa jual, dan batch minimum setiap menu bisa diatur. Semua dirancang agar keputusan produksi lebih pas, alasannya jelas, dan dampaknya terukur. Coba sendiri di halaman Demo PAS." |

---

## 7. Bank Kalimat Penting

Gunakan kalimat ini saat perlu menjawab cepat atau mengisi transisi.

- **Pembuka:** "PAS membantu pemilik usaha makanan menentukan berapa porsi yang sebaiknya dibuat hari ini."
- **Inti nilai:** "Bukan cuma memberi angka, tetapi menunjukkan alasan dan dampaknya."
- **Saat cuaca berubah:** "Skenario cuaca mengubah saran, tanpa mengubah catatan usaha."
- **Saat menjelaskan alasan:** "Saran ini melihat pola hari, sisa kemarin, stok layak jual, dan cuaca."
- **Saat angka live berbeda dari skrip:** "Angka di layar dihitung untuk tanggal dan kondisi saat ini. Yang penting alurnya sama."
- **Saat fallback muncul:** "Ini estimasi lokal sementara. Aplikasi tetap memberi saran saat layanan ML belum merespons, dan labelnya jelas."
- **Saat data masih sedikit:** "Dengan 7 hari, saran sudah bisa dipakai. Adaptasi cuaca yang lebih personal aktif setelah 28 hari."
- **Saat bicara dampak:** "Sisa 22 porsi dengan modal Rp8.000 per porsi berarti estimasi biaya terbuang Rp176.000."
- **Penutup:** "Satu angka, satu alasan, dan dampak yang bisa diukur. Itulah Produksi yang Pas."

---

## 8. Tanya Jawab Juri

### 1. Apa bedanya PAS dengan kalkulator biasa?

Kalkulator hanya menghitung. PAS menutup alur harian: memberi saran, menjelaskan alasan, mencatat kenyataan, menghitung dampak, lalu memakai catatan itu untuk saran berikutnya. Ada juga pemeriksaan stok, skenario cuaca, laporan omzet, dan panduan penggunaan.

### 2. Dari mana angka saran berasal?

Dari riwayat penjualan harian, stok layak jual, profil menu, dan prakiraan cuaca Open-Meteo. Untuk akun yang catatannya masih sedikit, sistem memadukan histori dengan estimasi awal pemilik. Setelah 28 hari observasi, model ML menyesuaikan pengaruh cuaca per menu.

### 3. Apakah AI-nya benar-benar dipakai?

Ya. Layanan ML PAS berjalan di server terpisah dan dipanggil hanya dari server Next.js. Untuk data yang cukup, model memakai ExtraTreesRegressor. Untuk data sedikit, ada mode estimasi awal. Kalau layanan ML gagal atau dingin, web memakai estimasi lokal sementara dengan label jelas. Mode demo memakai data lokal deterministik agar selalu bisa didemokan.

### 4. Kenapa prediksi 35 porsi, tetapi saran 40 porsi?

Karena batch minimum menu Ayam Geprek 20 porsi. Saran produksi dibulatkan ke kelipatan batch yang cukup untuk menutup perkiraan permintaan dan risiko kekurangan.

### 5. Kenapa data demo bertanggal 10 Desember 2026?

Supaya hasilnya deterministik dan bisa diulang kapan saja. Tanggal itu tanggal tetap dataset sintetis, bukan tanggal hari demo.

### 6. Apakah data saya aman?

Login memakai OTP email 8 angka tanpa kata sandi. Database memakai Supabase Row Level Security, dan pengujian isolasi antar pemilik usaha sudah dilakukan. Panggilan ke layanan ML dan Open-Meteo dilakukan dari server, bukan dari browser. Mode demo memakai data sintetis dan tidak menulis ke database produksi.

### 7. Bagaimana kalau internet atau layanan ML sedang gangguan?

Mode demo tetap berjalan lokal. Untuk akun live, kalau layanan ML tidak merespons, web menampilkan estimasi lokal sementara dengan penanda. Kalau data cuaca gagal, statusnya ditulis "Cuaca belum diperhitungkan", bukan menampilkan cuaca palsu.

### 8. Apakah pesanan dan nota memengaruhi prediksi?

Belum. Saat ini pesanan, pre-order, dan nota adalah modul operasional untuk merapikan pekerjaan harian. Prediksi memakai catatan penjualan harian, stok, dan cuaca. Kami memilih jujur soal batas ini daripada mengklaim fitur yang belum tersambung.

### 9. Apakah angka "18% lebih sedikit sisa" itu hasil nyata?

Itu contoh ilustrasi di landing page. Angka nyata ada di halaman Hasil dan Laporan masing-masing usaha, dihitung dari catatan yang tersimpan. Kami tidak mengklaim angka contoh sebagai hasil audit pelanggan.

### 10. Apakah cocok untuk usaha dengan lebih dari satu menu?

Cocok. Halaman demo memakai 5 menu, dan formulir onboarding serta pengaturan usaha mendukung banyak kategori. Setiap menu punya harga, modal, masa jual, kapasitas, dan batch minimum sendiri.

### 11. Bagaimana keunggulan dibanding mencatat di buku atau spreadsheet?

Buku dan spreadsheet tidak memberi saran otomatis, tidak menjelaskan faktor cuaca, dan tidak menghitung ulang dampak dengan cepat. PAS menyatukan pencatatan, saran, simulasi, dan laporan dalam satu alur yang bisa dibuka dari browser tanpa instalasi.

### 12. Berapa harga berlangganannya?

Saat ini fokus kami adalah validasi manfaat dan kesiapan produk untuk UMKM. Kami belum menetapkan harga final, jadi tidak akan mengarang angkanya.

---

## 9. Rencana Cadangan Saat Demo

| Kendala | Yang dilakukan | Kalimat penyelamat |
|---|---|---|
| Layanan ML dingin atau lambat | Tunggu sampai selesai. Kalau muncul **Estimasi lokal sementara**, lanjutkan demo dan tunjuk labelnya. Jangan diam menatap layar. | "Layanan ML sedang bangun. PAS otomatis memakai estimasi lokal sementara dan menandainya dengan jelas." |
| Sumber di Prediksi bukan ML live | Jangan mengaku ML live. Sebut apa adanya, lalu klik **Hitung ulang** kalau waktu cukup. | "Sumber yang tampil adalah estimasi lokal sementara. Setelah layanan siap, Hitung ulang akan mengambil hasil ML." |
| Cuaca gagal diambil | Lanjutkan dengan status yang tampil. Jangan mengarang kondisi hujan atau cerah. | "Cuaca belum diperhitungkan, jadi saran memakai histori tanpa penyesuaian cuaca." |
| OTP email lambat | Cek spam, tunggu maksimal 20 detik, lalu pindah ke klip cadangan atau akun live yang sudah login. | "Kode sedang dalam perjalanan. Untuk menjaga waktu, kita lanjut dengan akun contoh yang sudah siap." |
| Banner "PAS masih belajar" muncul di akun live | Jelaskan total hari yang tercatat dalam 30 hari terakhir belum mencapai 7. Pindah ke `/demo` untuk angka tetap. | "Untuk tanggal ini total catatannya belum 7 hari, jadi PAS jujur menandai bahwa saran masih tahap belajar." |
| Angka live berbeda dari skrip | Cek tanggal, cuaca, dan periode laporan. Bacakan angka aktual. | "Angka ini dihitung untuk kondisi hari ini. Alurnya tetap sama." |
| Halaman error atau blank | Refresh sekali. Kalau tetap gagal, pindah ke tab cadangan atau screenshot. | "Kita lanjut dengan tampilan cadangan supaya alur tetap terlihat." |
| Internet putus | Pakai hotspot. Kalau tetap mati, jalankan `/demo` dari tab yang sudah terbuka atau rekaman layar. | "Mode demo berjalan lokal, jadi kita tetap bisa melihat simulasi." |
| Salah klik simpan atau hapus | Jangan panik. Catat apa yang berubah. Kalau menghapus, jangan ulangi di akun yang sama. | "Perubahan tadi akan kembali tercermin di laporan. Untuk demo, kita kembali ke data acuan." |
| Waktu mepet | Potong Pesanan dan Nota, detail Kelola Menu, dan onboarding live. | "Kita percepat ke bagian dampak dan penutup." |
| Waktu masih longgar | Tunjukkan **Lihat 14 hari lengkap**, evolusi tabel 14 hari, panduan, atau sesi tanya jawab. | "Silakan tanya bagian mana yang ingin dilihat lebih dalam." |

---

## 10. Catatan Akurasi dan Batas Klaim

Bagian ini penting supaya demo tetap meyakinkan dan tidak melanggar kejujuran data.

1. **Snapshot angka live berlaku untuk tanggal dagang 18 Desember 2026 (diambil pukul 19.43 WIB).** Tanggal dagang Warung Geprek mengikuti kalender WIB dan baru berganti pukul 00.00 WIB, bukan pukul 20.00 saat tutup. Setelah pukul 00.00 WIB tanggal 19 Desember, ringkasan 7 hari dan prediksi bisa berubah. Untuk angka tetap, gunakan `/demo`.
2. **Data Warung Geprek adalah data latihan pra-demo.** Jangan menyebutnya sebagai data pelanggan nyata atau hasil survei.
3. **Mode demo memakai data sintetis dan tanggal tetap 10 Desember 2026.** Angka landing 91, 82, 73 porsi adalah ilustrasi terpisah dari total 285, 255, 210 porsi di `/demo`.
4. **Angka contoh di landing bukan hasil audit.** Jangan mengutip "18%", "92%", atau "Rp142K" sebagai bukti dampak pelanggan.
5. **Pesanan, pre-order, dan nota belum menjadi input prediksi.** Teks "Lihat cara PAS menghitung saran" di Beranda sudah diperbaiki dan tidak lagi menyebut pre-order. Prediksi memakai catatan penjualan harian, stok, dan cuaca.
6. **Pengali cuaca adalah heuristik awal, bukan klaim sebab-akibat.** Adaptasi cuaca per menu baru aktif setelah 28 hari observasi. Akun 7 hari belum mencapai tahap itu.
7. **"Saran produksi tambahan" bukan total produksi jika ada stok layak jual.** Kalau stok lama masih cukup, saran bisa 0 atau lebih kecil. Di akun contoh stok lama 0.
8. **Fallback adalah fitur, bukan kegagalan yang disembunyikan.** Kalau sumber saran adalah estimasi lokal sementara, katakan demikian.
9. **Jangan mengarang harga, jumlah pengguna, atau klaim dampak.** Kalau belum ada datanya, katakan belum final.
10. **Jangan menampilkan email pribadi, token, atau isi inbox lain di layar.**

---

## 11. Checklist Satu Halaman Sebelum Mulai

- [ ] Aplikasi produksi terbuka dan normal.
- [ ] `/demo` sudah diuji: Cerah 285, Hujan ringan 255, Hujan deras 210.
- [ ] Akun live Warung Geprek sudah login.
- [ ] Banner "PAS masih belajar pola usahamu" tidak muncul.
- [ ] Angka acuan sudah dicek: 340 dibuat, 318 terjual, 22 sisa, Rp4.770.000 omzet, Rp176.000 biaya terbuang, streak 7.
- [ ] `node scripts/warmup-ml.mjs` berakhir `[PASS]` jika memakai prediksi live.
- [ ] Email demo dan inbox sudah siap jika ingin menampilkan OTP.
- [ ] Klip cadangan OTP dan onboarding sudah siap.
- [ ] Tab cadangan dan screenshot sudah terbuka.
- [ ] Notifikasi mati, zoom 100 persen, charger terpasang.
- [ ] Ingat: jangan simpan, konfirmasi, atau hapus apa pun di akun live contoh.
- [ ] Ingat tiga pilar: angka konkret, alasan terbuka, dampak terukur.

Selamat demo.
