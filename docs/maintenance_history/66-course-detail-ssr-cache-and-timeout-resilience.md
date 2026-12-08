# Riwayat Maintenance: 66 - Stabilisasi Halaman `/course/[id]` dari Error Intermiten "Kelas Tidak Ditemukan"

**Kategori:** SSR Reliability & API Resilience  
**Tanggal:** 27 November 2026  
**File Terdampak:**
- `app/course/[id]/page.tsx`

---

## 1. Deskripsi Masalah & Root Cause
- **Gejala:** Saat siswa membuka `/course/1` (yang sudah terdaftar), halaman kadang tampil normal dan kadang muncul *"Kelas Tidak Ditemukan"*.
- **Root Cause:**
  - `fetchCourseDetail` dipanggil dua kali per request (`generateMetadata` dan komponen halaman) tanpa `React.cache()`.
  - `getCandidateBaseUrls()` mencoba `http://localhost:3000` terlebih dahulu.
  - Tidak ada `AbortSignal.timeout`, sehingga lonjakan latensi pada `prod.katib.cloud` menyebabkan request gagal atau timeout sebelum mencoba host fallback.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. Membungkus `fetchCourseDetail` menggunakan `React.cache()` dengan argumen primitif `(id, apiTokenCookie)`.
2. Mengubah urutan kandidat URL agar `https://prod.katib.cloud` dan `https://dev.katib.cloud` diprioritaskan di atas `localhost`.
3. Menambahkan `signal: AbortSignal.timeout(4500)` dan early `break` pada status `404` agar failover lebih cepat dan deterministik.

---

## 3. Hasil Verifikasi
- `npx tsc --noEmit`: Lolos tanpa error.
- `npm run build`: Lolos sukses.
