# Riwayat Maintenance: 69 - Pengetatan `CourseAccessGuard` & Pengalihan CTA ke Katalog `/home`

**Kategori:** Security Hardening & User Experience  
**Tanggal:** 28 November 2026  
**File Terdampak:**
- `components/course/CourseAccessGuard.tsx`

---

## 1. Deskripsi Masalah & Root Cause
1. **Bypass Guard saat `allowedCourses` Kosong:** Pada `CourseAccessGuard.tsx`, kondisi `if (allowedCourses.length === 0 || allowedCourses.includes(targetId))` menyebabkan pengguna yang belum memiliki kelas sama sekali (`[]`) langsung lolos validasi akses ke `/course/[id]` tanpa sinkronisasi backend.
2. **Tombol CTA Eksternal Lama:** Tombol `"Daftar Kelas Ini"` pada layar *"Akses Kelas Terkunci"* masih mengarah ke URL eksternal `https://academy-inovasia.vercel.app/`, padahal katalog `/home` sudah terintegrasi penuh dengan pendaftaran kelas gratis, kelas berbayar (`/add/sales_ads`), dan In-House Training (`/add/sales_ads_wa`).

---

## 2. Tindakan Perbaikan
1. Menghapus kondisi `allowedCourses.length === 0` sehingga setiap akses ke `/course/[id]` yang belum ada di `allowed_courses` wajib memverifikasi ke `GET /list/course_customer/${customerId}` terlebih dahulu sebelum mengizinkan akses.
2. Mengubah tombol `"Daftar Kelas Ini"` menjadi `<Link href="/home">` agar siswa tetap berada di dalam portal LMS saat mendaftar kelas baru.

---

## 3. Hasil Verifikasi
- `npx tsc --noEmit`: Lolos tanpa error.
- `npm run build`: Lolos sukses.
