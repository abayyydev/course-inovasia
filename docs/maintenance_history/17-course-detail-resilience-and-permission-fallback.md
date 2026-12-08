# Riwayat Maintenance #17: Course Detail Resilience & Permission Fallback

## 1. Kategori
API Hardening, Upstream Fallback Resilience, Course Player SSR & Client Guard Synchronization.

## 2. Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal**: 2026-11-02
- **File Terdampak**:
  - `app/course/[id]/page.tsx`
  - `components/course/CourseAccessGuard.tsx`
  - `components/course/tabs/DynamicOverviewTab.tsx`
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `hooks/useAuthLogic.ts`

## 3. Deskripsi Masalah Awal & Root Cause
- **Masalah**: Pengguna mendapati *"Kelas Tidak Ditemukan"* saat membuka URL kelas seperti `https://course.inovasia.co.id/course/1`.
- **Root Cause**:
  1. Server SSR di `app/course/[id]/page.tsx` memanggil upstream Katib tanpa fallback service token, sehingga jika cookie `api_token` belum terbentuk, server backend Katib mengembalikan respon 401 Unauthorized.
  2. Status 401 diperlakukan sebagai kegagalan pengambilan data sehingga objek `course` menjadi `null`, memicu tampilan *"Kelas Tidak Ditemukan"*.

## 4. Tindakan Perbaikan
1. Membuat fungsi cascading fetch `fetchCourseDetail` di `app/course/[id]/page.tsx` yang mencoba Base URL dan Token alternatif secara cerdas.
2. Memperbaiki normalisasi `allowed_courses` di `CourseAccessGuard.tsx` dan `useAuthLogic.ts` untuk menangani format object `{ course_id: number }`.
3. Menyelaraskan tab `DynamicOverviewTab` dan `DynamicMaterialsTab` dengan fallback URL dan token default LMS.

## 5. Hasil Verifikasi
- Kompilasi TypeScript dan Build Next.js 16 berhasil dengan status 0 error.
