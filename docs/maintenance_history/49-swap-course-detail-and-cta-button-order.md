# Riwayat Maintenance: 49 - Swap Course Detail and CTA Button Order

## 1. Kategori
- **User Interface (UI) Polishing**
- **User Experience (UX) Information Flow**

## 2. Tanggal & Daftar File Terdampak
- **Tanggal**: 24 November 2026
- **Daftar File Terdampak**:
  - `app/(dashboard)/home/page.tsx`
  - `docs/integration_api/2026-11-23_Course_Catalog_Detail_Button_Docs.md`
  - `docs/integration_history/49-swap-course-detail-and-cta-button-order.md`
  - `docs/maintenance_history/49-swap-course-detail-and-cta-button-order.md`

## 3. Deskripsi Masalah Awal (Root Cause)
Pada kartu katalog sebelumnya, tombol CTA utama ditempatkan di posisi paling atas dan tombol "Lihat Detail Kelas" berada di bawahnya. Pengguna menginginkan urutan eksplorasi yang lebih wajar di mana tombol peninjauan detail kelas berada di posisi atas sebagai opsi pertama sebelum tombol transaksi/aksi di posisi bawah.

## 4. Tindakan Perbaikan (Maintenance Actions)
1. **Penukaran Urutan Tombol**:
   - Memindahkan tombol `Lihat Detail Kelas` ke urutan pertama di dalam kontainer `flex flex-col gap-2.5`.
   - Menempatkan tombol CTA utama (`Mulai Belajar` / `Ambil Kelas Gratis` / `Daftar Kelas`) pada urutan kedua (bawah).
2. **Validasi Kompilasi**:
   - Menjalankan `npm run build` untuk memverifikasi tipe TypeScript dan kompilasi Turbopack.

## 5. Hasil Verifikasi
- Urutan tombol kartu katalog berubah menjadi:
  1. Lihat Detail Kelas (atas)
  2. CTA Utama (bawah)
- Seluruh teks tombol tidak terpotong (bebas elipsis).
- Kompilasi build Next.js sukses (exit code 0).
