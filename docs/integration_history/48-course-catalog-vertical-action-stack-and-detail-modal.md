# Riwayat Integrasi: 48 - Course Catalog Vertical Action Stack and Detail Modal

## 1. Judul Modul & File Terdampak
- **Modul**: Home Course Catalog Vertical Buttons & Overview Detail Modal
- **File Terdampak**:
  - `app/(dashboard)/home/page.tsx`
  - `docs/integration_api/2026-11-23_Course_Catalog_Detail_Button_Docs.md`
  - `docs/integration_history/48-course-catalog-vertical-action-stack-and-detail-modal.md`
  - `docs/maintenance_history/48-course-catalog-vertical-action-stack-and-detail-modal.md`

## 2. Latar Belakang & Tujuan
Berdasarkan umpan balik evaluasi antarmuka pengguna:
1. Tombol aksi yang berdampingan secara horizontal (`flex` atau 2 kolom) pada layar berukuran menengah atau sempit dapat memicu pemotongan teks (*text ellipsis/truncation*), seperti teks "Ambil Kelas Gratis" atau "Daftar Kelas (Berbayar)".
2. Mengklik tombol "Detail" sebelumnya langsung mengalihkan siswa ke halaman pemutar kursus (`/course/:id`), padahal calon siswa ingin terlebih dahulu membaca overview, silabus, dan profil pengajar melalui pop-up tanpa meninggalkan halaman katalog.

## 3. Alur Integrasi Teknis
1. **Vertical Action Stack**:
   - Menyusun tombol aksi secara vertikal (`flex flex-col gap-2.5`) dengan lebar penuh `w-full`.
   - Tombol atas: CTA Utama yang mencolok (Mulai Belajar / Ambil Kelas Gratis / Daftar Kelas).
   - Tombol bawah: Tombol sekunder "Lihat Detail Kelas" dengan ikon `visibility` dan kontras ramah pengguna.
2. **Modal Dialog Overview Pop-up**:
   - Menambahkan state `selectedModalCourse`, `modalDetailData`, dan `loadingModalDetail`.
   - Saat tombol "Lihat Detail Kelas", thumbnail, atau judul kelas diklik, modal terbuka dan memanggil endpoint `/detail/course/:id` serta `/detail/course_curriculum/:id` secara paralel via `Promise.allSettled`.
   - Menampilkan banner thumbnail, harga & diskon, profil instruktur, ringkasan statistik modul, deskripsi materi lengkap, tools, target audiens, serta tombol CTA pendaftaran/belajar langsung di footer modal.
3. **Penyempurnaan Interaksi**:
   - Mengunci scroll halaman saat modal aktif (`document.body.style.overflow = "hidden"`).
   - Menutup dialog saat tombol `Escape` ditekan atau area latar belakang diklik.

## 4. Status Pengujian & Verifikasi
- Pengujian tampilan pada breakpoint mobile (360px - 412px) dan desktop menunjukkan teks tombol terbaca 100% tanpa elipsis.
- Modal pop-up overview memuat data deskripsi dengan mulus dan responsif.
- Aksi pendaftaran kelas dari dalam modal maupun dari kartu katalog bekerja secara optimal.
