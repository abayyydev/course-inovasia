# 59. Implementasi Fitur Search dan Tombol Filter pada Halaman Beranda

**Kategori:** User Interface & State Management  
**Tanggal:** 27 November 2026  
**File Terdampak:**  
- `app/(dashboard)/home/page.tsx`  

---

## 1. Deskripsi Masalah / Latar Belakang
Pengguna membutuhkan sarana pencarian (*search bar*) dan tombol filter (*filter button*) di samping category pills untuk mempersempit pencarian katalog kelas secara komprehensif, mencakup kata kunci teks bebas (judul, deskripsi materi, nama instruktur), level kesulitan, dan tipe akses (gratis vs berbayar vs sudah diambil).

---

## 2. Tindakan Maintenance & Implementasi Kode
1. **Penyusunan State Pencarian & Filter:**
   - Menambahkan state `searchQuery`, `accessTypeFilter`, dan `isFilterModalOpen`.
   - Mengintegrasikan penghitungan `activeFilterCount` dan fungsi `resetAllFilters`.
2. **Implementasi Toolbar Pencarian & Tombol Filter:**
   - Menyusun kontainer flex yang memuat search input field (`placeholder="Cari kelas impianmu..."`) dan tombol aksi Filter dengan micro-badge aktif.
3. **Penyajian Active Filter Chips:**
   - Menyediakan barisan badge filter aktif di bawah bilah pencarian jika ada filter/kata kunci aktif dengan tombol silang (X) untuk pembatalan cepat.
4. **Modal Dialog Filter Lanjutan:**
   - Menyediakan pop-up modal modern (`rounded-3xl`, dark mode support) yang memuat opsi Level, Tipe Akses, dan Kategori Kelas.
   - Mengatur event listener tombol ESC dan body overflow lock ketika modal terbuka.
5. **Pembaruan Resilient Filter Logic (`filteredCourses`):**
   - Menggabungkan penyaringan `searchQuery`, `categoryFilter`, `levelFilter`, dan `accessTypeFilter` dalam satu `React.useMemo` yang performan.
6. **Peningkatan Empty State:**
   - Menampilkan ikon `search_off` ketika hasil pencarian kosong dan menyediakan tombol reset komprehensif.

---

## 3. Hasil Verifikasi & Pengujian
- Kompilasi TypeScript: `npx tsc --noEmit` sukses (Exit code 0).
- Navigasi & Interaksi: Pencarian instan dan filter multi-dimensi berfungsi mulus tanpa kendala performa.
