# AGENTS.md — Pedoman dan Aturan Otomasi Pengembangan (NgodingAI LMS)

Dokumen ini memuat aturan baku bagi AI Agent, developer, dan kontributor saat melakukan modifikasi, integrasi fitur, maupun maintenance pada codebase **NgodingAI LMS**.

---

## 📌 ATURAN WAJIB SETIAP PERUBAHAN & INTEGRASI API

Setiap kali terjadi **penambahan, perubahan endpoint, sinkronisasi API, maupun refactoring/maintenance sistem**, seluruh agen dan pengembang **WAJIB** secara otomatis memperbarui dan mendokumentasikan perubahan pada 3 (tiga) lokasi berikut:

### 1. Dokumentasi Integrasi API (`docs/integration_api/`)
- Perbarui file spesifikasi integrasi aktif terkait (misal: `docs/integration_api/2026-09-10_Quiz_Notification_Ecert_Docs.md` atau buat file bertanggal baru jika modul baru).
- Cantumkan secara lengkap:
  - **Method** (`GET`, `POST`, `PUT`, `DELETE`).
  - **Endpoint path** (contoh: `/list/course_certificate/:customer_id`).
  - **Request Headers / Authorization** (Bearer token / Session).
  - **Request Body / Query Params** (jika ada).
  - **Sample Response JSON** (struktur data aktual yang dikembalikan backend Katib/LMS).
  - **Keterangan status & field** (penjelasan enum atau status code).

### 2. Riwayat Integrasi (`docs/integration_history/`)
- Buat file riwayat baru dengan format penomoran berurutan 2 digit:  
  `docs/integration_history/{NN}-{deskripsi-singkat-fitur}.md`  
  *(Contoh: `06-certificate-issuance-and-signature.md`, `07-course-certificate-list-and-detail-endpoint.md`).*
- Format isi dokumen harus mencakup:
  - Judul modul dan file-file yang terdampak / terintegrasi.
  - Latar belakang & tujuan integrasi.
  - Alur integrasi teknis (endpoint, payload, data mapping, proxy/auth).
  - Status pengujian & verifikasi.

### 3. Riwayat Maintenance (`docs/maintenance_history/`)
- Buat file riwayat maintenance baru dengan format penomoran berurutan 2 digit:  
  `docs/maintenance_history/{NN}-{deskripsi-perbaikan-atau-refactor}.md`  
  *(Contoh: `05-mobile-ux-and-sticky-action-refactoring.md`, `06-course-certificate-api-sync-and-refactor.md`).*
- Format isi dokumen harus mencakup:
  - Kategori (User Experience, API Hardening, State Management, dll).
  - Tanggal pembaruan dan daftar file terdampak.
  - Deskripsi masalah awal / Root cause.
  - Tindakan perbaikan (Maintenance Actions & implementasi kode).
  - Hasil verifikasi / pengujian.

---

## 🏗️ Standar Arsitektur & Integrasi

1. **Autentikasi & Token**:
   - Selalu periksa ketersediaan session dari `localStorage.getItem('user_profile')` atau cookies `api_token`.
   - Gunakan fallback token dari `process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN` bila diperlukan integrasi data customer.
2. **Kesesuaian Tipe Data (TypeScript)**:
   - Tambahkan interface baru di `types/index.ts` untuk setiap response atau payload API baru.
   - Hindari penggunaan tipe `any` tanpa pemetaan field yang jelas.
3. **Penyelarasan Komponen & Hooks**:
   - Pisahkan logika fetch data dan business logic ke dalam custom hooks (di folder `hooks/`).
   - Komponen UI (di folder `components/`) fokus pada rendering presentasional, state antarmuka, dan responsivitas.
4. **Resiliensi & Error Handling**:
   - Selalu sediakan handling error, loading state, dan empty state ramah pengguna.
   - Sediakan fallback data (misal: placeholder tanda tangan, nama default) agar UI tidak crash jika data backend parsial.
5. **Standar Skeleton Loading Global**:
   - Seluruh state pemuatan data/konten (tabel `<table>`, halaman, tab, grid kartu, dan modal) **WAJIB** menggunakan **Skeleton Loading** (`animate-pulse`) yang mencerminkan struktur layout aktual sesuai SOT di `docs/UI-GUIDELINE.md` (Section 4.5), bukan spinner terpusat. Micro-spinner hanya diperbolehkan untuk indikator aksi di dalam tombol, ikon *refresh*, atau *Toast*.
6. **Kebijakan Inspect Lock & Console Log Antar-Environment**:
   - **Branch `master`, Local (`localhost`, 127.0.0.1, LAN IP), & Dev (`https://course-inovasia.vercel.app/` / `*.vercel.app`)**:
     - **DILARANG** mengunci antarmuka (NO inspect lock).
     - Tombol DevTools (F12, Ctrl+Shift+I), klik kanan (context menu), dan seleksi teks **WAJIB diizinkan**.
     - `console.log`, `console.warn`, dan `console.error` **WAJIB ditampilkan** untuk memudahkan proses testing & debugging.
     - Anti-debugger loops (`debugger`) **DILARANG aktif** di environment ini.
   - **Branch `main` / Production (`https://course.inovasia.co.id`)**:
     - **WAJIB di-lock ketat** (Inspect Element, shortcut DevTools, context menu, dan text drag/selection diblokir sepenuhnya).
     - Script anti-inspect pre-hydration, runtime guard, anti-debugger loops, dan deteksi resize DevTools **wajib aktif penuh**.
     - Seluruh statement `console.*` dibungkam saat runtime dan di-strip pada compiler build production (`removeConsole: true`).

---
*Aturan ini mengikat untuk seluruh sesi pengerjaan AI Agent pada repository NgodingAI LMS.*
