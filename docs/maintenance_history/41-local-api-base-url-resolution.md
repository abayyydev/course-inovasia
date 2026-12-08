# 41 — Penyesuaian Base URL API Lokal Menjadi `http://localhost:3000`

## 📌 Informasi Maintenance
- **Kategori**: Configuration & Local Environment Hardening
- **Tanggal Pembaruan**: 2026-11-18
- **File Terdampak**:
  - [`.env`](file:///C:/laragon/www/ngodingai-lms/.env)
  - [`lib/config.ts`](file:///C:/laragon/www/ngodingai-lms/lib/config.ts)
  - [`lib/api.ts`](file:///C:/laragon/www/ngodingai-lms/lib/api.ts)
  - [`docs/integration_api/2026-11-18_Local_Api_Base_Url_Resolution.md`](file:///C:/laragon/www/ngodingai-lms/docs/integration_api/2026-11-18_Local_Api_Base_Url_Resolution.md)
  - [`docs/integration_history/41-local-api-base-url-resolution.md`](file:///C:/laragon/www/ngodingai-lms/docs/integration_history/41-local-api-base-url-resolution.md)

---

## 🔍 Root Cause / Kebutuhan
Sebelumnya konfigurasi lokal default pada LMS merujuk langsung ke remote dev backend (`https://dev.katib.cloud`). Ketika developer ingin menguji fitur terhadap server API lokal pada port `3000`, request tetap terlempar ke remote dev Katib.

---

## 🔧 Tindakan Maintenance (Actions & Implementasi)

1. **Pembaruan File `.env`**:
   - Nilai `NEXT_PUBLIC_API_BASE_URL` diubah menjadi `http://localhost:3000`.
2. **Pembaruan Logika Domain Guard di `lib/config.ts`**:
   - Memisahkan kondisi localhost dari vercel.
   - Host `localhost`, `127.0.0.1`, `local`, `test`, atau `development` secara otomatis mendapatkan `http://localhost:3000`.
   - Host yang memuat `vercel.app` tetap terhubung ke `https://dev.katib.cloud`.
3. **Pembaruan Runtime Fallback di `lib/api.ts`**:
   - `getFallbackBaseUrl()` disesuaikan agar lingkungan lokal mengarah ke `http://localhost:3000`.

---

## 📊 Hasil Pengujian & Verifikasi
- Next.js build (`npm run build`) sukses tanpa kendala.
- Runtime lokal siap berkomunikasi dengan service API di port 3000.
