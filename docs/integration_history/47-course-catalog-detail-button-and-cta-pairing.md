# Riwayat Integrasi: 47 - Course Catalog Detail Button and CTA Pairing

## 1. Judul Modul & File Terdampak
- **Modul**: Home Course Catalog & Action Button Pairing
- **File Terdampak**:
  - `app/(dashboard)/home/page.tsx`
  - `docs/integration_api/2026-11-23_Course_Catalog_Detail_Button_Docs.md`
  - `docs/integration_history/47-course-catalog-detail-button-and-cta-pairing.md`
  - `docs/maintenance_history/47-course-catalog-detail-button-and-cta-pairing.md`

## 2. Latar Belakang & Tujuan
Pada versi sebelumnya, kartu kelas di katalog Home hanya menampilkan satu tombol tunggal ("Daftar Kelas", "Ambil Kelas Gratis", atau "Mulai Belajar"). Jika siswa belum terdaftar, mereka belum memiliki cara cepat untuk melihat ikhtisar (*overview*), rincian silabus, instruktur, dan ulasan kelas terlebih dahulu sebelum memutuskan mendaftar. 

Tujuan integrasi ini adalah menghadirkan tombol sekunder "Detail" di setiap kartu kelas secara berdampingan dengan tombol CTA utama, serta menjadikan elemen thumbnail dan judul kelas dapat diklik menuju pratinjau kelas (`/course/:id`).

## 3. Alur Integrasi Teknis
1. **Navigasi Pratinjau**:
   - Menautkan thumbnail kartu dan judul kelas langsung ke `/course/:id` dengan feedback visual hover (`group-hover/thumb:scale-105` dan `group-hover/title:text-[#00BCD4]`).
2. **Desain Aksi Berpasangan (Action Pairing)**:
   - Sesuai standar UI/UX Pro Max, tombol aksi dibagi menjadi dua level hierarki:
     - **Sekunder**: Tombol "Detail" dengan ikon `visibility`, berbingkai halus (*subtle border*), latar belakang adaptif light/dark mode, dan feedback hover toska.
     - **Primer**: Tombol CTA utama ("Mulai Belajar", "Ambil Gratis", atau "Daftar Kelas") yang memenuhi sisa lebar baris (`flex-1`), dilengkapi status loading (*spinner*) dan handling disable saat proses API berjalan.
3. **Aksesibilitas & Ergonomi Sentuh**:
   - Ketinggian tombol 42px (`py-2.5`), memenuhi standar target sentuh mobile WCAG 2.2.
   - Dilengkapi atribut `title` untuk *tooltip* deskriptif.

## 4. Status Pengujian & Verifikasi
- Pengujian navigasi ke `/course/:id` berfungsi mulus.
- Alur pendaftaran kelas gratis dan berbayar tetap berjalan normal dengan optimistic feedback.
- Produksi build (`npm run build`) berhasil tanpa error lint/TypeScript.
