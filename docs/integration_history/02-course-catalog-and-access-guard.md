# DOKUMENTASI INTEGRASI: KATALOG KURSUS & ACCESS GUARD
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Modul:** Katalog Beranda, Kelas Saya, & Proteksi Akses  
**File Terkait:**
- `app/(dashboard)/home/page.tsx`
- `app/(dashboard)/my-class/page.tsx`
- `app/course/[id]/page.tsx`
- `components/course/CourseAccessGuard.tsx`
- `app/api/proxy-image/route.ts`

---

## 1. Latar Belakang & Tujuan Integrasi
Menyediakan katalog kursus yang responsif dengan filter tingkat keahlian dinamis, serta mengunci ruang kelas (`CourseAccessGuard`) dari akses tidak sah. Jika siswa belum mendaftar di kelas tertentu, sistem mengubah penolakan akses menjadi peluang konversi (Upselling UI) ke Landing Page resmi.

---

## 2. Alur Integrasi Teknis

### 2.1 Pengambilan Level Kursus Dinamis
- **Endpoint:** `GET ${BASE_URL}/table/course_level/${ownerId}/1`
- **Tujuan:** Menampilkan pilihan filter "Semua", "Pemula", "Menengah", "Mahir" langsung dari database tanpa hardcode.

### 2.2 Penanganan Thumbnail via Image Proxy
Mencegah masalah Broken Image akibat kebijakan Cross-Origin Resource Sharing (CORS) atau hotlinking protection pada server penyimpanan Katib:
- URL gambar dikonversi menjadi: `/api/proxy-image?url=${encodeURIComponent(rawUrl)}`.
- Proxy internal mengalirkan biner gambar dan menambahkan header `Cache-Control: public, max-age=86400`.

### 2.3 Evaluasi Hak Akses (`CourseAccessGuard`)
1. Komponen membaca ID kelas dari URL dinamis: `const targetId = Number(requestedCourseId)`.
2. Mengecek apakah `targetId` terdapat di dalam `localStorage.getItem('allowed_courses')`.
3. **Jika Ada:** Komponen merender `CoursePlayerDynamic`.
4. **Jika Tidak Ada:**
   - Muncul Toast: *"Mungkin Anda belum mendaftar di kelas ini."*
   - Menampilkan UI Akses Kelas Terkunci dengan tombol "Daftar Kelas Ini" (`https://academy-inovasia.vercel.app/`).
   - Menyediakan tombol sekunder "Kembali ke Kelas Saya" (`/my-class`).

### 2.4 Penanganan 404 pada Server-Side Rendering (SSR)
Pada `app/course/[id]/page.tsx`, jika request detail kelas mengembalikan status HTTP 404 dari Katib:
- Log merah dinonaktifkan dan diganti dengan pesan peringatan keamanan hening (*silent warning*).
- Halaman merender fallback ramah pengguna: *"Kelas Tidak Ditemukan"*.

---

## 3. Status Pengujian & Verifikasi
- [x] Siswa yang memiliki ID kursus dapat langsung membuka materi tanpa halangan.
- [x] Siswa yang belum membeli kursus diarahkan ke Upselling Screen dengan tombol pembelian aktif.
- [x] Pengujian ID fiktif (misal `/course/9999999`) tidak memicu 500 error, melainkan 404 graceful UI.
- [x] Thumbnail katalog ter-load sempurna tanpa error CORS.
