# Riwayat Maintenance: 70 - Penanganan Timeout `/list/course_video` (`504`) dengan Client Failover

**Kategori:** API Hardening & Timeout Resilience  
**Tanggal:** 28 November 2026  
**File Terdampak:**
- `app/api/course-video/list/route.ts`
- `hooks/useClassroomVideos.ts`

---

## 1. Deskripsi Masalah & Root Cause
- **Gejala:** Tab Live Session menampilkan *"Server Katib sedang tidak merespon (Timeout). Silakan muat ulang halaman."* (HTTP `504`).
- **Root Cause:**
  - Pengujian langsung menunjukkan endpoint `GET https://prod.katib.cloud/list/course_video/1/1` membutuhkan waktu hingga **~21.2 detik** untuk merespons.
  - Sementara itu, `app/api/course-video/list/route.ts` membatasi timeout per percobaan pada `8 detik` (dengan 3x retry = 24+ detik) dan terkena batas eksekusi serverless Vercel.

---

## 2. Tindakan Perbaikan
1. Mengubah `app/api/course-video/list/route.ts` menjadi *single-attempt* (`maxDuration = 30`, timeout `20s`) dengan resolusi host dinamis berbasis header `host`.
2. Menambahkan *direct client failover* di `hooks/useClassroomVideos.ts`: jika proxy `/api/course-video/list` mengembalikan `504`/`502` atau ter-abort, client langsung memanggil `${getApiBaseUrl()}/list/course_video/${courseId}/${customerId}` dengan timeout `30 detik` dari browser (tanpa batas timeout serverless Vercel).

---

## 3. Hasil Verifikasi
- `npx tsc --noEmit`: Lolos tanpa error.
- `npm run build`: Lolos sukses.
