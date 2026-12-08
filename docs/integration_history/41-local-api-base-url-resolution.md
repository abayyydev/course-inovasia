# 41 — Penyesuaian Resolusi Base URL API Lokal ke `http://localhost:3000`

## 📋 File yang Terdampak / Terintegrasi
- [`.env`](file:///C:/laragon/www/ngodingai-lms/.env)
- [`lib/config.ts`](file:///C:/laragon/www/ngodingai-lms/lib/config.ts)
- [`lib/api.ts`](file:///C:/laragon/www/ngodingai-lms/lib/api.ts)
- [`docs/integration_api/2026-11-18_Local_Api_Base_Url_Resolution.md`](file:///C:/laragon/www/ngodingai-lms/docs/integration_api/2026-11-18_Local_Api_Base_Url_Resolution.md)

---

## 🎯 Latar Belakang & Tujuan
Untuk memfasilitasi pengujian dan pengembangan pada lingkungan local development di mana backend/mock API berjalan secara lokal, konfigurasi Base URL API lokal diarahkan langsung ke `http://localhost:3000`.

---

## 🛠️ Alur Integrasi Teknis

1. **Konfigurasi Environment Variable (`.env`)**:
   - `NEXT_PUBLIC_API_BASE_URL` diset ke `http://localhost:3000`.
2. **Logika Fallback Domain di `lib/config.ts`**:
   - Deteksi `isLocal` mencakup `localhost`, `127.0.0.1`, domain `.local`, `.test`, dan `process.env.NODE_ENV === 'development'`.
   - Mengembalikan `http://localhost:3000` pada lingkungan lokal.
   - Tetap mempertahankan fallback `https://dev.katib.cloud` untuk deployment Vercel (`*.vercel.app`) dan `https://prod.katib.cloud` untuk production.
3. **Logika Fallback di `lib/api.ts`**:
   - `getFallbackBaseUrl()` diperbarui untuk mengembalikan `http://localhost:3000` saat browser dijalankan di localhost.

---

## 🧪 Verifikasi & Pengujian
- Menjalankan `npm run build` untuk memvalidasi kompilasi Next.js 16 dan TypeScript: Berhasil 100% tanpa error (exit code 0).
