# Riwayat Integrasi: 63 - Stabilisasi SSR Detail Kelas (`/course/[id]`) dengan React Cache & AbortSignal Timeout

**Tanggal:** 27 November 2026  
**Penulis:** AI Assistant & Frontend Engineering Team  
**Branch:** `master` / `main`  
**File Terdampak:**
- `app/course/[id]/page.tsx`
- `docs/integration_history/63-course-detail-ssr-cache-and-timeout-resilience.md`
- `docs/maintenance_history/66-course-detail-ssr-cache-and-timeout-resilience.md`

---

## 1. Latar Belakang & Masalah
Halaman detail kelas (`/course/[id]`) kadang menampilkan layar **"Kelas Tidak Ditemukan"** meskipun siswa terdaftar resmi pada kelas tersebut.

### Root Cause
1. `generateMetadata` dan `DynamicCourseDetailPage` masing-masing memanggil `fetchCourseDetail` secara terpisah tanpa deduplikasi (`React.cache()`), sehingga memicu 2 request HTTP ke backend Katib pada setiap render.
2. `getCandidateBaseUrls()` memasukkan `http://localhost:3000` di urutan awal pada lingkungan remote/Vercel, menambah latensi sebelum mencapai `prod.katib.cloud`.
3. `fetch` tidak memiliki batas waktu (`AbortSignal.timeout`), sehingga saat server Katib lambat (>10 detik), request menggantung atau gagal sebelum failover berjalan.

---

## 2. Alur Perbaikan Teknis
1. **Deduplikasi Per-Request (`React.cache`)**:
   - Membungkus `fetchCourseDetail(id, apiTokenCookie)` dengan `cache(...)` dari `react` sehingga `generateMetadata` dan halaman utama berbagi 1 promise/hasil fetch yang sama.
2. **Prioritas Host Cloud & Eliminasi `localhost` di Remote**:
   - Mengutamakan `https://prod.katib.cloud` dan `https://dev.katib.cloud` terlebih dahulu; `localhost` hanya disertakan pada development lokal non-Vercel.
3. **Timeout & Failover Cepat (`AbortSignal.timeout(4500)`)**:
   - Setiap percobaan `fetch` diberi batas waktu 4,5 detik agar failover ke host cadangan berjalan cepat sebelum batas timeout serverless tercapai.
   - Jika host mengembalikan `404` eksplisit, loop token di host tersebut langsung dihentikan (`break`).

---

## 3. Status Verifikasi
- TypeScript Type Check: `npx tsc --noEmit` lolos 0 error.
- Next.js Production Build: `npm run build` lolos sukses.
