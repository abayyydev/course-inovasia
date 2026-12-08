# Riwayat Maintenance #27: Sinkronisasi Status Terdaftar & Refresh pada Katalog Home

## 📌 Metadata
- **Kategori**: User Experience & Real-Time Catalog Synchronization
- **Tanggal Pembaruan**: 6 November 2026
- **Daftar File Terdampak**:
  - [`app/(dashboard)/home/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/home/page.tsx)

---

## 1. Deskripsi Masalah Awal & Kebutuhan
Sebelumnya, halaman Home (`/home`) hanya menampilkan kartu kelas dalam status katalog umum dengan tombol non-aktif "Pilih Kelas", tanpa mendeteksi apakah kelas tersebut sebenarnya sudah dimiliki atau baru saja ditambahkan oleh admin untuk akun siswa yang sedang login. Akibatnya, siswa harus berpindah ke menu My Courses untuk mengakses kelasnya.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. Menyelaraskan logika sinkronisasi `list/course_customer/:customerId` ke dalam `CatalogPage` ([`app/(dashboard)/home/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/home/page.tsx)).
2. Menghadirkan deteksi status kepemilikan kelas (`isEnrolled`) pada setiap kartu kursus katalog Home.
3. Mengubah tombol aksi kartu yang sudah dimiliki siswa menjadi **"Mulai Belajar"** menuju `/course/:id`.
4. Menyematkan tombol **"Segarkan Katalog"** di header halaman Home.

---

## 3. Hasil Verifikasi & Pengujian
- **Status Kompilasi**: TypeScript lulus 0 error.
- **Pengujian Fungsional**: Saat halaman Home di-refresh (atau tombol Segarkan Katalog diklik), katalog kelas dan hak akses siswa langsung ter-update seketika tanpa perlu logout.
