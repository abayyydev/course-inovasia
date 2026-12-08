# Riwayat Maintenance #13: Pelebaran Responsif Konten Home & Profile Saat Sidebar Diperkecil

**Kategori:** User Experience, Responsive Layout, Layout Grid Optimization  
**Tanggal Pembaruan:** 23 Oktober 2026  
**Daftar File Terdampak:**
- `app/(dashboard)/home/page.tsx`
- `app/(dashboard)/profile/page.tsx`
- `components/profile/CertificatesTab.tsx`
- `components/profile/PortfolioTab.tsx`
- `components/layout/Navbar.tsx`
- `components/layout/AppLayout.tsx`
- `docs/integration_history/13-responsive-widescreen-home-and-profile.md`

---

## 1. Masalah Awal / Root Cause
1. **Inkonsistensi Pelebaran Layar:** Di halaman My Courses (`/my-class`), saat sidebar diperkecil ke mode mini-rail, konten langsung melebar secara responsif memenuhi 100% lebar viewport. Sebaliknya, halaman Home (`/home`) dan Profile (`/profile`) tetap terkunci pada lebar tetap (`max-w-7xl` dan `max-w-5xl`), menyisakan ruang kosong besar di tepi kiri dan kanan.
2. **Permintaan Pengguna:**
   - Menghapus kontrol minimize/maximize pada navbar atas karena kontrol sidebar dan collapse materi sudah berjalan optimal.
   - Mengubah halaman Home dan Profile agar ikut melebar secara proporsional seperti halaman My Courses saat sidebar diperkecil.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. **Restorasi Standar Navbar Permanen:**
   - Menghapus kontrol minimize/maximize pada `Navbar.tsx` dan `AppLayout.tsx`.
   - Mengembalikan tinggi navbar permanen 64px (`h-16`) dan padding konten `pt-16`.
2. **Pelebaran Responsif Halaman Home:**
   - Mengganti kontainer `max-w-7xl mx-auto` dengan `w-full min-h-screen p-6 md:p-10 transition-all`.
   - Memperluas grid katalog kursus hingga breakpoint 2xl: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5`.
3. **Pelebaran Responsif Halaman Profile:**
   - Menghapus `max-w-5xl mx-auto` pada kontainer utama Profile dan menggantinya dengan `w-full min-h-screen p-6 md:p-10 transition-all`.
   - Menyelaraskan tab anak (`CertificatesTab` dan `PortfolioTab`) agar grid konten (kartu sertifikat dan etalase tugas) mendukung kolom 3 pada layar lebar (`xl:grid-cols-3`).

---

## 3. Hasil Verifikasi & Pengujian
- **Verifikasi TypeScript:** Lolos verifikasi penuh dengan `npx tsc --noEmit` (exit code 0).
- **Pengujian Responsivitas:**
  - Saat sidebar diperkecil (mode fokus), konten halaman Home dan Profile langsung melebar secara mulus memenuhi layar dengan proporsi grid yang seimbang.
  - Saat sidebar diperlebar kembali, konten menyesuaikan tanpa terjadi layout shift atau teks terpotong.
