# ML & Weather Service untuk PAS Web (LOM-16)

Dokumen ini mencatat konfigurasi, kontrak endpoint, hasil uji live, strategi warm-up, versi model, dan rencana fallback untuk layanan FastAPI **PAS ML API** yang dipakai oleh **PAS Web**.

## 1. Status Layanan & Akses

- **Production URL:** `https://pas-ml-api.onrender.com`
- **Hosting:** Render Web Service (Python 3, Free tier, deploy dari `fahmimaulanairsyad/pas-app` branch `main` commit `6be02ee`, identik dengan kode final `services/ml-api`).
- **Versi API:** `0.2.0`
- **Versi Model:** `pas31-extra-trees-v1-pas36`
- **Konkurensi Inference:** dibatasi `asyncio.Semaphore(2)` per instance (`services/ml-api/app/routers/forecast_router.py`).

### Strategi Akses & CORS
- FastAPI mengaktifkan `CORSMiddleware` (preflight `OPTIONS /forecast/recommend` terverifikasi HTTP 200 dengan header `Access-Control-Allow-Origin`).
- Meski CORS aktif, **PAS Web wajib memanggil ML service hanya dari sisi server Next.js** (Route Handler atau Server Action pada `LOM-17` dan `LOM-18`), bukan langsung dari browser:
  - URL dan kredensial backend tetap berada di server (tidak masuk bundle klien).
  - Timeout, retry terbatas, deduplikasi request, dan fallback lokal terkendali di satu lapisan server.
  - Tidak bergantung pada konfigurasi CORS browser di domain preview/produksi Vercel.

## 2. Variabel Environment

Gunakan variabel **server-only** (dilarang memakai prefix `NEXT_PUBLIC_`):

```dotenv
# Server-only (jangan beri prefix NEXT_PUBLIC_)
ML_API_BASE_URL=https://pas-ml-api.onrender.com
```

Untuk pengembangan lokal bila menjalankan `services/ml-api` dari repo `pas-app`:

```bash
cd services/ml-api
uvicorn app.main:app --reload --port 8000
```

Lalu atur di `.env.local`:

```dotenv
ML_API_BASE_URL=http://127.0.0.1:8000
```

> Catatan: tidak ada secret ML yang boleh masuk ke variabel `NEXT_PUBLIC_*` atau komponen klien. Tambahkan `ML_API_BASE_URL` pada environment Preview dan Production di Vercel (`LOM-27`).

## 3. Kontrak Endpoint Aktif

Kontrak berikut dicocokkan langsung dengan `services/ml-api/app/schemas.py`, `forecast_router.py`, dan `weather_router.py` di repo `pas-app` serta diuji live pada 10 Desember 2026.

| Endpoint | Method | Status | Keterangan |
|---|---|---|---|
| `/health` | `GET` | Aktif | Status layanan dan versi (`{"status":"ok","version":"0.2.0"}`). Sukses di `/health` tidak membuktikan cuaca atau database sehat. |
| `/weather/today` | `GET` | Aktif | Prakiraan cuaca hari ini dari Open-Meteo (cache TTL 3 jam). Query: `latitude`, `longitude`, `business_id?`. |
| `/weather/forecast` | `GET` | Aktif | Prakiraan cuaca 1-14 hari (`WeatherForecastResponse`). Query: `latitude`, `longitude`, `days` (1-14, default 7), `business_id?`, `force_refresh` (bool). |
| `/forecast/recommend` | `POST` | Aktif | Rekomendasi produksi tambahan, perkiraan permintaan, faktor penjelas, dan skenario cuaca. **API stateless**: tidak membaca Supabase, payload dirakit oleh web. |
| `/recommendation` | `POST` | **Tidak ada (404)** | Kontrak lama PRD v0.2 (`business_id` + `target_date` saja). Jangan dipakai di web. |

### Ringkasan Payload `POST /forecast/recommend`

**Request (`ForecastRequest`):**
- `business_id` (`uuid`, wajib)
- `target_date` (`YYYY-MM-DD`, wajib)
- `weather` (`WeatherRecord | null`, opsional; diisi saat recovery cuaca dari Open-Meteo atau skenario tertentu)
- `latitude` (`-90..90`) dan `longitude` (`-180..180`): harus diisi berpasangan bila `weather` tidak dikirim
- `menus` (`MenuForecastInput[]`, 1 sampai 50 menu unik):
  - `menu_id` (`uuid`), `name` (`string`), `category` (`string | null`)
  - `selling_price` (`>= 0`), `estimated_cost` (`>= 0`), `shelf_life` (`0.5..7.0`), `batch_min` (`>= 1`), `capacity_max` (`>= 1`)
  - `demand_prior` (`number | null`), `current_inventory_qty` (`int | null`, stok layak jual terkonfirmasi sebelum produksi)
  - `stockout_cost` (`>= 0`), `waste_cost_per_unit` (`number | null`)
  - `recent_history` (`HistoricalLogInput[]`, maks 730 entri, tanggal unik): `log_date`, `produced_qty`, `sold_qty`, `leftover_qty`, `stockout`, `opening_stock_qty` dengan aturan `sold_qty + leftover_qty <= opening_stock_qty + produced_qty`

**Response (`ForecastResponse`):**
- `business_id`, `target_date`, `generated_at`, `model_version` (`"pas31-extra-trees-v1-pas36"`)
- `weather` (`WeatherRecord`: `log_date`, `temperature`, `temperature_min`, `temperature_max`, `rainfall_mm`, `rain_likelihood`, `weather_condition`, `weather_category`: `cerah | berawan | ringan | sedang | deras`, `source`, `fetched_at`)
- `hero_menu_id` (`uuid | null`)
- `menu_recommendations` (`MenuForecastResult[]`):
  - `predicted_sales` (perkiraan terjual, bukan jumlah produksi), `demand_mean`
  - `recommended_production` (**produksi tambahan** setelah memperhitungkan stok layak jual), `order_up_to_qty`, `min_production`, `max_production`
  - `uncertainty_lower`, `uncertainty_upper`, `uncertainty_std`, `critical_ratio`
  - `waste_risk_percentage`, `stockout_risk_percentage`, `expected_leftover`, `estimated_waste_cost`, `estimated_money_saved`
  - `model_name`, `model_version`, `explanation_text`, `key_factors[]`, `scenarios` (`{ cerah, ringan, deras }`)
- `metadata` (`Record<string, unknown>`)

## 4. Hasil Uji Live & Latensi (10 Desember 2026)

Pengujian dilakukan terhadap `https://pas-ml-api.onrender.com` dengan koordinat Surabaya (`-7.2575, 112.7521`):

| Pengujian | Status HTTP | Latensi | Catatan |
|---|---:|---:|---|
| `GET /health` (cold start) | 200 | 43.877 ms | Render Free tier bangun dari kondisi tidur (~44 detik) |
| `GET /health` (warm) | 200 | 73-250 ms | Di bawah target 1 detik |
| `GET /weather/today` (first fetch) | 200 | 1.271 ms | `source: "open-meteo"` |
| `GET /weather/today` (cached) | 200 | 81 ms | Cache server TTL 3 jam, di bawah 1 detik |
| `GET /weather/forecast?days=3` | 200 | 912 ms | `source: "open-meteo"`, di bawah 1 detik |
| `OPTIONS /forecast/recommend` (CORS) | 200 | 71 ms | Header `Access-Control-Allow-Origin` aktif |
| `POST /forecast/recommend` (1 menu prior) | 200 | 98 ms | Di bawah 1 detik |
| `POST /forecast/recommend` (campuran 30 hari Extra Trees + prior) | 200 | 2.765-3.560 ms | Fit `ExtraTreesRegressor` 250 pohon + holdout kalibrasi per request di CPU Render Free tier |
| `POST /recommendation` (kontrak lama) | 404 | 95 ms | Konfirmasi endpoint lama tidak ada |

### Implikasi untuk `LOM-17` dan `LOM-18`
- Atur timeout panggilan server Next.js ke ML API minimal **12-15 detik** (khususnya saat memproses banyak menu dengan histori `>= 28` hari atau menjelang spin-down).
- Jangan kirim lebih dari 2 request paralel sekaligus ke `/forecast/recommend` agar tidak antre pada `Semaphore(2)`; kirim seluruh menu usaha dalam satu payload `ForecastRequest` (batas maksimal 50 menu per request).

## 5. Prosedur Health Check & Warm-Up Sebelum Demo

Render Free tier menidurkan instance setelah tidak ada trafik sekitar 15 menit (cold start dapat mencapai 40-50+ detik). Sebelum sesi demo, rekaman video, atau penjurian:

1. Jalankan skrip warm-up 2-5 menit sebelum demo:

   ```bash
   node scripts/warmup-ml.mjs
   ```

   Atau dengan URL kustom:

   ```bash
   ML_API_BASE_URL=https://pas-ml-api.onrender.com node scripts/warmup-ml.mjs
   ```

2. Pastikan seluruh langkah keluar dengan status `[PASS]`:
   - Wake + `/health` warm `< 1000 ms`
   - `/weather/today` merespons HTTP 200
   - `/forecast/recommend` (probe prior) merespons HTTP 200 `< 1000 ms` dengan `model_version` valid
3. Jika sesi demo berlangsung lebih dari 10 menit tanpa aktivitas ML, ulangi `node scripts/warmup-ml.mjs` agar instance tidak sempat spin-down.

## 6. Versi Model, Heuristik Cuaca, & Rencana Fallback

### Model & Regime Data
- **Model Champion:** `ExtraTreesRegressor` (`n_estimators=250`, `max_depth=10`, `min_samples_leaf=2`, `random_state=42`, `model_version: "pas31-extra-trees-v1-pas36"`), memakai 14 fitur kalender, lag, rerata bergulir, dan pola hari yang sama.
- **`>= 28` observasi valid sebelum `target_date`:** memakai champion `ExtraTreesRegressor` beserta kalibrasi residual holdout temporal untuk rentang ketidakpastian.
- **`1-27` observasi:** memadukan histori dengan `demand_prior` pemilik secara bertahap (`bobot histori = n / 28`) atau fallback historis.
- **`0` observasi:** memakai `demand_prior` pemilik usaha. Hari tanpa catatan tidak pernah dianggap penjualan nol.

### Heuristik Cuaca (Bukan Klaim Kausal)
- `cerah`: `1.05` (+5%)
- `ringan` / `sedang`: `0.92` (-8%)
- `deras`: `0.80` (-20%)
- `berawan` atau tidak tersedia (`fallback-offline-engine`, `unavailable`, `location-required`): `1.00` (tanpa penyesuaian cuaca)

### Rencana Fallback Web
1. **ML API timeout, error 5xx, atau respons rusak (`LOM-17`):**
   - Lakukan maksimal 1 kali retry untuk kegagalan jaringan/5xx sementara (tidak retry pada 4xx).
   - Jika tetap gagal, tampilkan **perkiraan lokal sementara** (baseline rata-rata histori / `demand_prior` dikurangi stok layak jual terkonfirmasi, disesuaikan `batch_min` dan `capacity_max`).
   - Wajib beri penanda eksplisit bahwa angka berasal dari perkiraan lokal sementara (bukan keberhasilan ML server) dan sediakan aksi **Coba lagi**.
   - Jangan menimpa snapshot rencana yang sudah tersimpan bersama catatan harian.
2. **Cuaca server gagal (`source = fallback-offline-engine`, `LOM-18`):**
   - Coba ambil cuaca langsung dari Open-Meteo lalu kirim kembali via field `weather` ke `POST /forecast/recommend` untuk hitung ulang.
   - Jika pemulihan tetap gagal, nyatakan secara eksplisit **"Cuaca belum diperhitungkan"** (jangan tampilkan cuaca palsu).
3. **Mode Demo `/demo` (`LOM-15`):**
   - Akun demo Warung Bu Sari berjalan deterministik dari dataset lokal sehingga tetap berfungsi penuh meski Render sedang cold start atau offline.
