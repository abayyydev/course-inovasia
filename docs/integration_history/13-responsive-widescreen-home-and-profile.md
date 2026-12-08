# Riwayat Integrasi #13: Penyelarasan Layout Responsif Melebar pada Halaman Home & Profile

**Tanggal:** 23 Oktober 2026  
**Modul Terdampak:**
- `app/(dashboard)/home/page.tsx`
- `app/(dashboard)/profile/page.tsx`
- `components/profile/CertificatesTab.tsx`
- `components/profile/PortfolioTab.tsx`
- `components/layout/Navbar.tsx`
- `components/layout/AppLayout.tsx`

---

## 1. Latar Belakang & Tujuan
Sebelumnya, halaman **Home** (`app/(dashboard)/home/page.tsx`) dan halaman **Profile** (`app/(dashboard)/profile/page.tsx`) memiliki batas kontainer statis (`max-w-7xl` pada Home dan `max-w-5xl` pada Profile). 

Ketika siswa menciutkan atau menutup sidebar navigasi (mode fokus), konten halaman **My Courses** (`/my-class`) secara responsif meregang dan memanfaatkan seluruh lebar layar horizontal. Namun, halaman Home dan Profile tetap terkunci di tengah dengan ruang kosong (*margin*) yang lebar di kiri dan kanan.

Penyelarasan ini bertujuan agar:
1. Konten utama halaman **Home** meregang secara responsif dan mengisi seluruh lebar layar saat sidebar diperkecil, identik dengan halaman My Courses.
2. Halaman **Profile** beserta seluruh tab di dalamnya (*General*, *Portofolio*, *Certificates*, dan *Feedback*) ikut melebar memanfaatkan ruang horizontal monitor.
3. Menghapus kontrol minimize/maximize navbar atas sesuai arahan pengguna agar navbar utama tetap permanen, kokoh, dan bersih pada tinggi standar 64px.

---

## 2. Alur Integrasi Teknis

### A. Penyesuaian Responsif Halaman Home (`app/(dashboard)/home/page.tsx`)
- Menghapus pembatas `max-w-7xl mx-auto` pada kontainer utama dan menggantinya dengan `p-6 md:p-10 min-h-screen w-full transition-all` (mengikuti standar layout `my-class`).
- Grid katalog kelas diubah menjadi `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6 mb-8` agar dapat menampilkan hingga 5 kartu kelas secara proporsional di layar lebar saat sidebar diperkecil.

### B. Penyesuaian Responsif Halaman Profile & Tab Komponen
- **Halaman Utama (`app/(dashboard)/profile/page.tsx`):**
  Mengubah kontainer utama dari `p-6 md:p-10 max-w-5xl mx-auto min-h-screen` menjadi `p-6 md:p-10 w-full min-h-screen transition-all animate-fade-in relative` sehingga kartu profil, avatar header, dan navigasi tab melebar secara elegan.
- **Tab Sertifikat ([`components/profile/CertificatesTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/profile/CertificatesTab.tsx)):**
  - Mengubah batas detail canvas dari `max-w-5xl mx-auto` menjadi `w-full`.
  - Grid daftar kartu sertifikat diselaraskan menjadi `grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5`.
- **Tab Portofolio ([`components/profile/PortfolioTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/profile/PortfolioTab.tsx)):**
  - Menyesuaikan grid etalase tugas menjadi `grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6`.

---

## 3. Status Verifikasi
- **Typecheck TypeScript:** Lolos verifikasi penuh dengan `npx tsc --noEmit` (exit code 0).
- **Pengujian Visual:** Saat sidebar desktop diperkecil/diminimalkan, konten Home dan Profile langsung melebar secara responsif tanpa jeda atau clipping, memberikan pengalaman membaca dan manajemen akun yang luas dan nyaman.
