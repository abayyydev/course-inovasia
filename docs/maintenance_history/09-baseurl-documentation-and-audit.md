# Riwayat Maintenance #09: Audit dan Standarisasi Base URL

## Informasi Pemeliharaan
- **Kategori:** Arsitektur Konfigurasi & Standarisasi Domain Upstream
- **Tanggal:** 2026-10-22
- **File Terdampak:**
  - `lib/api.ts`
  - `lib/config.ts`
  - `docs/BASE_URL_GUIDE.md`
  - `docs/integration_api/2026-10-22_Base_URL_Module_Reference.md`
  - `docs/integration_api/README.md`
  - `docs/API-SPEC.md`
  - `docs/integration_history/09-baseurl-and-proxy-architecture-documentation.md`

---

## 1. Deskripsi Pemeliharaan
- Pemisahan domain target: Localhost dan domain Vercel diarahkan ke `dev.katib.cloud`, sedangkan Production diarahkan ke `prod.katib.cloud`.
- Memastikan bahwa seluruh pembacaan URL upstream selalu melalui environment variable (`process.env.NEXT_PUBLIC_API_BASE_URL`).
- Membersihkan dan menstandarisasi fungsi helper serta dokumentasi.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. **Refactor [`lib/config.ts`](file:///C:/laragon/www/ngodingai-lms/lib/config.ts) & [`lib/api.ts`](file:///C:/laragon/www/ngodingai-lms/lib/api.ts):**
   - Wajib membaca dari `process.env.NEXT_PUBLIC_API_BASE_URL`.
   - Mengarahkan domain `localhost` & `*.vercel.app` ke `https://dev.katib.cloud`.
   - Mengarahkan domain production ke `https://prod.katib.cloud`.
2. **Penyelarasan Dokumentasi Sistem:**
   - Memperbarui [BASE_URL_GUIDE.md](file:///C:/laragon/www/ngodingai-lms/docs/BASE_URL_GUIDE.md).
   - Memperbarui [2026-10-22_Base_URL_Module_Reference.md](file:///C:/laragon/www/ngodingai-lms/docs/integration_api/2026-10-22_Base_URL_Module_Reference.md).
   - Memperbarui [API-SPEC.md](file:///C:/laragon/www/ngodingai-lms/docs/API-SPEC.md).

---

## 3. Hasil Verifikasi
- Pembacaan Base URL konsisten diakses melalui `process.env.NEXT_PUBLIC_API_BASE_URL`.
- Seluruh dokumen dan kode telah bersih dan terstandarisasi.
