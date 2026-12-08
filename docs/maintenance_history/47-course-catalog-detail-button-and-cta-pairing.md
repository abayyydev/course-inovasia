# Riwayat Maintenance: 47 - Course Catalog Detail Button and CTA Pairing

## 1. Kategori
- **User Experience (UX)**
- **Card Hierarchy & Layout Optimization**
- **Mobile Touch Ergonomics**

## 2. Tanggal & Daftar File Terdampak
- **Tanggal**: 23 November 2026
- **Daftar File Terdampak**:
  - `app/(dashboard)/home/page.tsx`
  - `docs/integration_api/2026-11-23_Course_Catalog_Detail_Button_Docs.md`
  - `docs/integration_history/47-course-catalog-detail-button-and-cta-pairing.md`
  - `docs/maintenance_history/47-course-catalog-detail-button-and-cta-pairing.md`

## 3. Deskripsi Masalah Awal (Root Cause)
1. Siswa yang sedang menjelajahi katalog kelas tidak memiliki tombol langsung untuk membaca silabus, kurikulum, dan profil kelas sebelum mendaftar.
2. Interaksi klik pada thumbnail gambar dan judul kelas sebelumnya memicu langsung pendaftaran berbayar atau tidak merespons (pada kelas gratis), alih-alih membuka halaman detail overview.
3. Tombol aksi tunggal lebar penuh (*full-width single CTA*) membatasi keleluasaan eksplorasi kursus bagi calon siswa.

## 4. Tindakan Perbaikan (Maintenance Actions)
1. **Refactoring Thumbnail & Heading**:
   - Mengubah elemen thumbnail dan judul kelas menjadi `<Link href={"/course/" + course.course_id}>` yang konsisten untuk semua status kursus.
2. **Penyusunan Ulang Footer Kartu Kelas**:
   - Mengganti tombol tunggal dengan kontainer `flex items-center gap-2`.
   - Menambahkan tombol sekunder `Detail` dengan ikon `visibility` dan kontras warna yang jelas di light maupun dark mode.
   - Mempertahankan tombol utama CTA sebagai tombol dengan lebar fleksibel (`flex-1`) dan penekanan warna kuat (emerald untuk gratis, toska/cyan untuk belajar, dark/white untuk beli).
3. **Verifikasi Responsivitas**:
   - Memastikan teks tidak terpotong secara canggung pada resolusi layar ponsel (360px - 412px) dengan memanfaatkan `shrink-0` pada tombol Detail dan `truncate` pada CTA.

## 5. Hasil Verifikasi
- Halaman katalog `/home` terkompilasi bersih dengan turbopack.
- Tampilan antarmuka rapi, proporsional, dan intuitif.
