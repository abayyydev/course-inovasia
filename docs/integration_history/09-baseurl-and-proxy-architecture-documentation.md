# Riwayat Integrasi #09: Dokumentasi & Standarisasi Penggunaan Base URL

## Informasi Dokumen
- **Modul:** Arsitektur Base URL & Resolusi Environment Seluruh Modul
- **Tanggal:** 2026-10-22
- **File Terdampak / Terintegrasi:**
  - `docs/BASE_URL_GUIDE.md`
  - `docs/integration_api/2026-10-22_Base_URL_Module_Reference.md`
  - `lib/api.ts` & `lib/config.ts`
  - `app/api/*` (BFF Proxy Routes)
  - `docs/API-SPEC.md`
  - `docs/integration_api/README.md`

---

## 1. Latar Belakang & Aturan Standar

Telah ditetapkan standar arsitektur baku terkait pengalamatan domain backend Katib Cloud:
1. **LOCAL & VERCEL PREVIEW:** Seluruh environment local (`localhost`, `127.0.0.1`) maupun staging preview (`*.vercel.app`) diarahkan ke `https://dev.katib.cloud`.
2. **PRODUCTION:** Environment production diarahkan ke `https://prod.katib.cloud`.
3. **PEMBACAAN VIA ENV:** Seluruh pembacaan URL upstream wajib bersumber dari environment variable (`process.env.NEXT_PUBLIC_API_BASE_URL`).

---

## 2. Alur Integrasi Teknis

### 2.1 Penyelarasan Helper `lib/api.ts` dan `lib/config.ts`
- [`lib/api.ts`](file:///C:/laragon/www/ngodingai-lms/lib/api.ts) dan [`lib/config.ts`](file:///C:/laragon/www/ngodingai-lms/lib/config.ts) diperbarui agar mendahulukan pembacaan `process.env.NEXT_PUBLIC_API_BASE_URL`.
- Fallback cerdas disiapkan: jika dieksekusi di browser atau server tanpa ENV eksplisit, sistem mendeteksi domain:
  - Localhost / Vercel -> `https://dev.katib.cloud`
  - Domain lain / Production -> `https://prod.katib.cloud`

### 2.2 Arsitektur Dual-Tier BFF
- Komponen klien memanggil relative path internal `/api/*`.
- Lapisan server Next.js meneruskan ke upstream target Katib Cloud yang dibaca dari ENV tanpa mengekspos token service ke publik.

---

## 3. Status Pengujian & Verifikasi

- Audit seluruh codebase: Seluruh endpoint terverifikasi menggunakan `https://dev.katib.cloud` atau `https://prod.katib.cloud` via ENV.
- Konfigurasi `.env` dan `.env.example` terverifikasi menggunakan `NEXT_PUBLIC_API_BASE_URL=https://dev.katib.cloud`.
