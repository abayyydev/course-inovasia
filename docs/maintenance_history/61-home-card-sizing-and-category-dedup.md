# 61. Perbaikan Duplikasi Kategori dan Standardisasi Ukuran Fiks Kartu Kelas

**Kategori:** Bugfix & User Interface Optimization  
**Tanggal:** 27 November 2026  
**File Terdampak:**  
- `app/(dashboard)/home/page.tsx`  

---

## 1. Deskripsi Masalah
1. **Kategori Ganda:** Daftar kategori menampilkan item yang sama berulang-ulang (seperti *E-Commerce Marketing*, *SEO*, *Meta Ads* muncul 2 kali) karena data pada tabel backend Katib Cloud memiliki redundansi entri kategori.
2. **Kerapian Kartu Kelas:** Judul kelas terpotong oleh `line-clamp-2` dan tinggi kartu di grid tidak konsisten jika judul memiliki panjang baris yang berbeda.

---

## 2. Tindakan Perbaikan
1. **Deduplikasi Kategori:**
   - Menyaring data `allCategories` menggunakan Set pencatat `category_name` lowercase pada `fetchCategories`.
   - Mengeliminasi 26 entri duplikat dan menyajikan 27 kategori unik bersih.
   - Menyelaraskan logika `courseCounts` dan `filteredCourses` agar dapat mendeteksi kelas berdasarkan kesamaan nama kategori normalisasi.
2. **Standardisasi Ukuran Kartu Fiks (`h-[520px]`):**
   - Mengatur tinggi kartu menjadi fiks `h-[520px]` di seluruh kartu dan skeleton loader.
   - Menghapus pembatasan `line-clamp-2` pada judul kelas (`<h3>`), memungkinkan nama kelas panjang terbaca lengkap.
   - Menambahkan `min-h-[4.25rem]` pada area judul agar kartu dengan judul pendek maupun panjang tetap memiliki ruang proporsional yang sama.
   - Mengunci area bawah (*instructor*, harga, tombol aksi bertumpuk) menggunakan `mt-auto` sehingga seluruh tombol aksi sejajar lurus secara horizontal.

---

## 3. Hasil Verifikasi
- TypeScript Type Checking: `npx tsc --noEmit` sukses (Exit code 0).
- Verifikasi Antarmuka: Seluruh kartu di baris katalog memiliki tinggi yang fiks seragam, nama kelas tampil tanpa elipsis, dan kategori bersih tanpa duplikasi.
