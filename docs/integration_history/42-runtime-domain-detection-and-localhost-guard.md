# 42 — Standardisasi Runtime Domain Detection & Localhost Guard

## 📋 File yang Terdampak / Terintegrasi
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
- Seluruh endpoint API Route Proxy pada [`app/api/`](file:///C:/laragon/www/ngodingai-lms/app/api)

---

## 🎯 Latar Belakang & Tujuan
Saat LMS dijalankan secara lokal (misalnya pada port `http://localhost:3001`), pemanggilan API masih terlempar ke `https://dev.katib.cloud`. Hal ini terjadi karena variabel lingkungan `process.env.NEXT_PUBLIC_API_BASE_URL` telah di-inline pada memori proses Next.js dev server yang sudah berjalan sebelum `.env` diperbarui. Solusinya adalah menerapkan **Runtime Domain Detection** aktif di browser yang memprioritaskan hostname klien (`localhost` / `127.0.0.1`) agar deterministik menggunakan `http://localhost:3000`.

---

## 🛠️ Alur Integrasi Teknis
1. **Centralized Getter `getApiBaseUrl()`**:
   - Memeriksa `window.location.hostname`. Jika `localhost` atau `127.0.0.1`, langsung mengembalikan `http://localhost:3000`.
   - Menggantikan hardcode dan pembacaan statis `process.env.NEXT_PUBLIC_API_BASE_URL` yang rentan stale di sisi frontend.
2. **Refactoring Komponen & Hooks**:
   - Seluruh pemanggilan `fetch` untuk kursus, kurikulum, kuis, sertifikat, dan autentikasi kini menggunakan `getApiBaseUrl()`.
3. **Penyelarasan API Route Proxies**:
   - Proxy di folder `app/api/` disinkronkan untuk membaca `API_BASE_URL` dari `@/lib/config` dengan fallback lokal `http://localhost:3000` di mode dev.

---

## 🧪 Verifikasi & Pengujian
- Next.js build (`npm run build`) berhasil 100% tanpa error TypeScript (exit code 0).
- Komponen siap merespons secara dinamis baik di `localhost:3000`, `localhost:3001`, maupun lingkungan staging dan production.
