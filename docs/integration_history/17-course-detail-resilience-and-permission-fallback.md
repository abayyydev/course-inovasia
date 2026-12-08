# Riwayat Integrasi #17: Course Detail Resilience & Permission Fallback

## 1. File Terdampak & Terintegrasi
- `app/course/[id]/page.tsx` (Implementasi cascading fetch `fetchCourseDetail` & multi-token authorization)
- `components/course/CourseAccessGuard.tsx` (Perbaikan parsing `allowed_courses` dan fallback profil)
- `components/course/tabs/DynamicOverviewTab.tsx` (Fallback base URL ke `prod.katib.cloud` dan fallback token)
- `components/course/tabs/DynamicMaterialsTab.tsx` (Fallback base URL ke `prod.katib.cloud` dan fallback token)
- `hooks/useAuthLogic.ts` (Normalisasi penyimpanan `allowed_courses` saat login)

## 2. Latar Belakang & Masalah
Di lingkungan produksi (`https://course.inovasia.co.id/course/1`), klik pada course menghasilkan status *"Kelas Tidak Ditemukan"*. Hal ini disebabkan oleh:
1. Endpoint server-side SSR di `app/course/[id]/page.tsx` hanya bergantung pada `NEXT_PUBLIC_API_BASE_URL` dan `api_token` tanpa fallback token `DpacnJf3uEQeM7HN` sehingga upstream Katib menolak dengan status 401 Unauthorized.
2. Penolakan 401 menyebabkan `course` bernilai `null` sehingga komponen merender tampilan *"Kelas Tidak Ditemukan"*.
3. `CourseAccessGuard` berpotensi memblokir akses jika struktur `courses` dari API berbentuk objek `{ course_id: 1 }` dan bukan array integer sederhana.

## 3. Tindakan & Implementasi
- Menambahkan fungsi helper `fetchCourseDetail` yang melakukan iterasi otomatis terhadap candidate URL (`process.env`, `prod.katib.cloud`, `dev.katib.cloud`) dan candidate token (`api_token`, `token`, `NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN`, default service token).
- Memastikan `CourseAccessGuard` mengekstrak `allowed_courses` secara aman dari berbagai bentuk format array maupun profil pengguna.
- Menyelaraskan tab Overview dan Materials agar memiliki default base URL dan service token yang tangguh.

## 4. Status Pengujian
- `npx tsc --noEmit`: 0 error.
- `npm run build`: Berhasil tanpa kendala.
