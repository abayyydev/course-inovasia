# 55. Integrasi Filter Kategori Kelas (Learning Path) pada Beranda

**Tanggal:** 27 November 2026  
**File Terdampak:**  
- `app/(dashboard)/home/page.tsx`  
- `types/index.ts`  
- `docs/integration_api/2026-11-27_Course_Category_Learning_Path_Docs.md`  
- `docs/BASE_URL_GUIDE.md`  

---

## 1. Latar Belakang & Tujuan
Menambahkan komponen penyaring kategori kursus (*learning path categories*) pada halaman Beranda/Katalog Eksplorasi Kelas (`app/(dashboard)/home/page.tsx`) agar serupa dengan antarmuka yang terdapat pada `https://academy.inovasia.co.id/learning-path`. Fitur ini memungkinkan siswa dan pengunjung untuk memfilter katalog kelas dengan cepat melalui horizontal scrollable pills ("Semua Kelas" + daftar kategori).

---

## 2. Alur Integrasi Teknis

### A. Endpoint Master Kategori
- **Path:** `GET /table/course_category/:ownerId/:page`
- **Headers:** `Authorization: Bearer <token>`, `x-service-token: <token>`
- **Optimasi Fetching:** Fetching halaman pertama secara paralel diikuti pemuatan halaman 2 s/d `totalPages` menggunakan `Promise.all` guna meminimalkan latency.

### B. Smart Sorting & Badge Hitungan
- Menghitung jumlah kursus per kategori secara instan menggunakan `React.useMemo`.
- Mengurutkan kategori secara cerdas (`sortedCategories`) sehingga kategori yang memiliki kursus aktif tampil di urutan terdepan, disusul kategori lainnya secara alfabetis.
- Menampilkan micro-badge jumlah kursus pada pill kategori yang memiliki kursus.

### C. Resilient Filtering & Fallback
- Filter didukung oleh pencocokan ID numerik (`course.category_id === categoryFilter`) dan fallback pencocokan nama kategori (`course.category_name === category.category_name`).
- Mengirimkan query parameter `category_id` ke endpoint `table/all_course/:ownerId/:page` untuk kesiapan server-side filtering di masa mendatang.

### D. UI/UX & Standar SOT
- Desain pill bundar (`rounded-full px-5 py-2.5`) dengan interaktivitas aktif/nonaktif berbasis tema brand `#00BCD4` (cyan) dan dark mode (`dark:bg-[#111111]`, `dark:border-slate-800`).
- Menyediakan **Skeleton Loading** (6 pill placeholder beranimasi `animate-pulse`) saat data kategori dimuat, mematuhi panduan SOT Section 4.5.
- Dilengkapi dengan Empty State informatif ketika filter yang dipilih tidak memiliki kursus, disertai tombol reset *"Tampilkan Semua Kelas"*.

---

## 3. Status Pengujian & Verifikasi
- Pengecekan tipe statis: `npx tsc --noEmit` sukses (Exit code 0).
- Verifikasi API Katib Cloud: Endpoint `/table/course_category/4409/1` mengembalikan 53 kategori dengan format data valid.
- Verifikasi UI & Interaksi: Filter berjalan instan, responsif pada perangkat mobile dan desktop.
