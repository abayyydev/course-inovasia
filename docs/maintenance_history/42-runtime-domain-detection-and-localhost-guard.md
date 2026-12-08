# 42 — Pemulihan dan Penguatan Base URL API Lokal via Runtime Detection

## 📌 Informasi Maintenance
- **Kategori**: Architecture & Local Environment Hardening
- **Tanggal Pembaruan**: 2026-11-18
- **File Terdampak**:
  - [`lib/config.ts`](file:///C:/laragon/www/ngodingai-lms/lib/config.ts)
  - [`lib/api.ts`](file:///C:/laragon/www/ngodingai-lms/lib/api.ts)
  - [`app/(dashboard)/home/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/home/page.tsx)
  - [`app/(dashboard)/my-class/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/my-class/page.tsx)
  - [`components/course/tabs/DynamicOverviewTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/DynamicOverviewTab.tsx)
  - [`components/course/tabs/DynamicMaterialsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/DynamicMaterialsTab.tsx)
  - [`components/course/CourseAccessGuard.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/CourseAccessGuard.tsx)
  - [`components/profile/CertificatesTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/profile/CertificatesTab.tsx)
  - [`hooks/useAuthLogic.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useAuthLogic.ts)
  - [`hooks/useProfileLogic.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useProfileLogic.ts)
  - [`hooks/useStudentQuiz.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useStudentQuiz.ts)
  - [`hooks/useCertificatesTab.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useCertificatesTab.ts)
  - [`app/api/profile/get-detail/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/profile/get-detail/route.ts)
  - [`app/api/profile/upload-photo/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/profile/upload-photo/route.ts)
  - [`app/api/profile/update/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/profile/update/route.ts)
  - [`app/api/notifications/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/notifications/route.ts)
  - [`app/api/course-quiz/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/course-quiz/route.ts)
  - [`app/api/certificate/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/certificate/route.ts)
  - [`app/api/course-video/list/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/course-video/list/route.ts)
  - [`app/api/region/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/region/route.ts)
  - [`app/api/assignments/crud/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/assignments/crud/route.ts)
  - [`app/api/assignments/get-table/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/assignments/get-table/route.ts)

---

## 🔍 Root Cause / Masalah Awal
Meskipun `.env` telah diubah ke `NEXT_PUBLIC_API_BASE_URL=http://localhost:3000`, saat user mengakses `http://localhost:3001/home`, request tetap mengarah ke `https://dev.katib.cloud`. Hal ini disebabkan:
1. `Next.js` meng-inline nilai `NEXT_PUBLIC_*` pada saat proses kompilasi/bundle awal di memori dev server. Jika dev server belum di-restart, nilai lama tetap dipertahankan.
2. Banyak file komponen dan halaman membaca `process.env.NEXT_PUBLIC_API_BASE_URL` secara langsung tanpa memeriksa apakah saat ini browser sedang berjalan di domain `localhost`.

---

## 🔧 Tindakan Maintenance (Actions & Implementasi)
1. **Penerapan Dynamic Getter Berbasis Runtime**:
   - `getApiBaseUrl()` kini selalu mengecek `window.location.hostname` secara aktif di browser.
   - Bila hostname adalah `localhost` atau `127.0.0.1`, request dipaksa menggunakan `http://localhost:3000`.
2. **Pembersihan Fallback Statis**:
   - Menghapus fallback statis `https://dev.katib.cloud` di level komponen dan menggantinya dengan pemanggilan `getApiBaseUrl()`.
3. **Penyelarasan Server Route Handlers**:
   - Seluruh route handler pada `app/api/` kini menggunakan `API_BASE_URL` dari konfigurasi terpusat.

---

## 📊 Hasil Pengujian & Verifikasi
- Pengujian kompilasi Next.js 16 (`npm run build`) berhasil 100% tanpa error TypeScript (exit code 0).
- Panggilan API dari browser di `http://localhost:3001/home` terjamin mengalir ke `http://localhost:3000`.
