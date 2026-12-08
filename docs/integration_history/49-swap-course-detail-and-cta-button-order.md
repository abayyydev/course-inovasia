# Riwayat Integrasi: 49 - Swap Course Detail and CTA Button Order

## 1. Judul Modul & File Terdampak
- **Modul**: Home Course Catalog Button Hierarchy Reordering
- **File Terdampak**:
  - `app/(dashboard)/home/page.tsx`
  - `docs/integration_api/2026-11-23_Course_Catalog_Detail_Button_Docs.md`
  - `docs/integration_history/49-swap-course-detail-and-cta-button-order.md`
  - `docs/maintenance_history/49-swap-course-detail-and-cta-button-order.md`

## 2. Latar Belakang & Tujuan
Menindaklanjuti permintaan perubahan urutan tombol aksi kartu katalog kelas di halaman Home:
Sebelumnya tombol CTA utama berada di atas dan tombol "Lihat Detail Kelas" berada di bawah. Untuk meningkatkan kenyamanan penjelajahan di mana calon siswa didorong meninjau detail materi terlebih dahulu sebelum mengeksekusi pendaftaran atau mulai belajar, posisi tombol ditukar:
- Tombol **"Lihat Detail Kelas"** diletakkan di posisi **atas**.
- Tombol **CTA Utama** ("Mulai Belajar", "Ambil Kelas Gratis", "Daftar Kelas") diletakkan di posisi **bawah**.

## 3. Alur Integrasi Teknis
1. Di `app/(dashboard)/home/page.tsx`, merestrukturisasi elemen pembungkus tombol kartu katalog (`flex flex-col gap-2.5`):
   - Elemen pertama: `<button type="button" onClick={() => handleOpenDetailModal(course)} className="w-full ...">` memuat ikon `visibility` dan label "Lihat Detail Kelas".
   - Elemen kedua: Tombol CTA pendaftaran/belajar dengan lebar penuh `w-full` dan status adaptif (Mulai Belajar / Ambil Kelas Gratis / Daftar Kelas).
2. Mempertahankan seluruh fungsionalitas modal overview popup, penanganan keyboard `Escape`, dan penguncian scroll latar belakang.

## 4. Status Pengujian & Verifikasi
- Tampilan kartu katalog rapi dengan tombol "Lihat Detail Kelas" tepat di atas tombol CTA.
- Mengklik "Lihat Detail Kelas" membuka modal popup overview dengan mulus tanpa reload halaman.
- Tombol CTA di bawah berfungsi normal untuk eksekusi langsung.
- Verifikasi `npm run build` berhasil tanpa kendala.
