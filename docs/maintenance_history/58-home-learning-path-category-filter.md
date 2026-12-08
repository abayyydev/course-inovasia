# 58. Implementasi Filter Kategori Kelas (Learning Path) pada Halaman Home

**Kategori:** User Interface & Feature Enhancement  
**Tanggal:** 27 November 2026  
**File Terdampak:**  
- `app/(dashboard)/home/page.tsx`  
- `types/index.ts`  
- `docs/BASE_URL_GUIDE.md`  

---

## 1. Deskripsi Masalah / Latar Belakang
Pada halaman Beranda (`app/(dashboard)/home/page.tsx`), peserta sebelumnya hanya disajikan daftar seluruh katalog kelas tanpa adanya filter kategori. Untuk menyelaraskan pengalaman pengguna dengan platform utama Inovasia (`https://academy.inovasia.co.id/learning-path`), diperlukan barisan kategori (*learning path categories*) yang dapat digeser secara horizontal (scrollable pills) untuk menyaring kursus berdasarkan topik keahlian.

---

## 2. Tindakan Maintenance & Implementasi Kode
1. **Definisi Interface & Tipe:**
   - Menambahkan interface `CourseCategory` dan `CourseCategoryTableResponse` pada `types/index.ts`.
   - Memperbarui interface `Course` pada `app/(dashboard)/home/page.tsx` untuk menyertakan `category_id?: number | string;`.
2. **Pengambilan Data Paralel & Efisien:**
   - Menambahkan hook pengambilan master kategori dari endpoint `${getBaseUrl()}/table/course_category/${ownerId}/1`.
   - Mengoptimalkan pembacaan seluruh halaman (pages 2 s/d totalPages) menggunakan `Promise.all` agar tidak memblokir render utama.
3. **Skeleton Loading Global (SOT Compliant):**
   - Menerapkan 6 skeleton pill (`animate-pulse`) saat kategori sedang dalam status loading (`loadingCategories`).
4. **Smart Sorting & Micro-Badges:**
   - Menghitung frekuensi kemunculan kursus per kategori (`courseCounts`).
   - Menyusun kategori agar yang memiliki kursus aktif tampil paling depan (`sortedCategories`).
   - Menampilkan badge angka jumlah kursus pada masing-masing pill.
5. **Horizontal Scrollable Pills:**
   - Menyediakan wadah scroll horizontal dengan kontrol sentuh/geser (`overflow-x-auto pb-2 scrollbar-thin select-none`).
   - Pill aktif menggunakan warna cyan brand `#00BCD4` dengan shadow lembut.
   - Pill inaktif mendukung mode terang dan gelap (`dark:bg-[#111111]`, `dark:border-slate-800`).
6. **State & Filter Resiliensi:**
   - `categoryFilter`: Menyimpan `category_id` terpilih atau `null` untuk "Semua Kelas".
   - Menggunakan `React.useMemo` untuk memfilter kursus secara real-time (`filteredCourses`) dengan fallback pencocokan ID numerik maupun string nama kategori.
   - Menyediakan empty state khusus dengan tombol *"Tampilkan Semua Kelas"* jika hasil filter bernilai kosong.

---

## 3. Hasil Verifikasi & Pengujian
- Kompilasi TypeScript: `npx tsc --noEmit` sukses tanpa kesalahan (Exit code 0).
- Navigasi & Interaksi: Klik tombol kategori secara langsung mengubah daftar kelas yang ditampilkan tanpa lag.
- Sinkronisasi Refresh: Tombol *"Segarkan Katalog"* memperhitungkan filter kategori yang sedang aktif.
