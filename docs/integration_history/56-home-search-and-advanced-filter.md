# 56. Integrasi Search Bar & Filter Modal pada Halaman Beranda

**Tanggal:** 27 November 2026  
**File Terdampak:**  
- `app/(dashboard)/home/page.tsx`  
- `docs/integration_api/2026-11-27_Course_Catalog_Search_and_Filter_Docs.md`  

---

## 1. Latar Belakang & Tujuan
Menambahkan bilah pencarian (*search bar*) dan tombol filter lanjutan (*filter button & modal dialog*) pada katalog beranda (`app/(dashboard)/home/page.tsx`) serupa dengan antarmuka pada `https://academy.inovasia.co.id/learning-path`. Fitur ini melengkapi horizontal category pills yang telah ada, memberikan fleksibilitas penuh kepada siswa untuk mencari kelas berdasarkan teks bebas (judul, materi, instruktur), tingkat kesulitan (level), serta tipe akses (gratis, berbayar, atau sudah diambil).

---

## 2. Alur Integrasi Teknis

### A. Search Input Toolbar
- Input pencarian responsif (`w-full pl-11 pr-10 py-3.5`) dengan ikon kaca pembesar dan tombol reset cepat (X).
- Pencarian instan reaktif tanpa memicu reload halaman atau lag antarmuka.

### B. Tombol & Dialog Modal Filter Lanjutan
- Tombol **Filter** dilengkapi indikator badge angka (`activeFilterCount`) jika ada filter aktif.
- Modal dialog interaktif dengan opsi:
  - **Tingkat Kesulitan:** Beginner, Intermediate, Advanced.
  - **Tipe Akses:** Semua, Gratis, Berbayar, Diambil (Enrolled).
  - **Kategori Kursus:** Daftar kategori lengkap dengan indikator kursus aktif.
- Mendukung penutupan via tombol ESC dan klik backdrop luar dengan penguncian scroll layar (`body overflow: hidden`).

### C. Active Filter Chips & Clear Action
- Menampilkan chip badge aktif di bawah toolbar saat ada pencarian atau filter yang aktif.
- Memungkinkan pembatalan filter per kriteria secara mandiri atau sekaligus lewat tautan *"Hapus Semua"*.

---

## 3. Status Pengujian & Verifikasi
- TypeScript Check: `npx tsc --noEmit` lolos 100% tanpa komplain tipe data.
- UI & Responsivitas: Tampilan rapi pada mode terang (light) dan gelap (dark), tata letak tombol dan input proporsional pada mobile & desktop.
