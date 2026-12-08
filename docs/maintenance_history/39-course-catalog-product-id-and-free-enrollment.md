# Riwayat Maintenance: 39 - Implementasi Tombol Aksi Katalog Berbasis Product ID & Fitur Enroll Mandiri

## 1. Kategori Maintenance
**Feature Implementation / Course Catalog UX / API Integration**

---

## 2. Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal**: 18 November 2026
- **Daftar File Terdampak**:
  - `app/(dashboard)/home/page.tsx`

---

## 3. Deskripsi Masalah / Root Cause
- Tombol pada kartu kursus di katalog utama sebelumnya berstatus pasif/disabled (`Pilih Kelas`) untuk semua kelas yang belum dimiliki siswa, terlepas dari apakah kelas tersebut gratis atau berbayar.
- Backend API menambahkan penanda `product_id` untuk membedakan kelas berbayar vs kelas gratis, sehingga diperlukan pembaruan tombol agar siswa dapat langsung mengambil kelas gratis tanpa hambatan.

---

## 4. Tindakan Perbaikan (Maintenance Actions)
1. **Pembaruan Interface `Course`**:
   - Menambahkan field `product_id?: number | null;` dan `landing_page?: string;`.
2. **Penyisipan Fungsi `handleEnrollFreeCourse`**:
   - Menghubungkan klik tombol ke `POST /add/course_customer` dengan body payload `{ customer_id, course_id }`.
   - Menambahkan loading state individual per kartu kelas (`enrollingCourseId`) guna mencegah double-submit.
   - Mengintegrasikan notifikasi keberhasilan menggunakan `showToast` dan live optimistic update pada `allowedCourseIds` & LocalStorage.
3. **Penyelarasan Tampilan Kartu Kursus**:
   - Membedakan tampilan badge thumbnail (*"Kelas Gratis"* vs diskon berbayar).
   - Menampilkan tombol *"Ambil Kelas Gratis"* (emerald) untuk kursus gratis dan tombol *"Beli Kelas"* (link eksternal ke landing page) untuk kursus berbayar.

---

## 5. Hasil Verifikasi & Pengujian
- Siswa dapat mengklik tombol *"Ambil Kelas Gratis"* dan langsung terdaftar di kelas secara otomatis.
- Tombol berubah menjadi *"Mulai Belajar"* seketika setelah pendaftaran berhasil tanpa perlu refresh manual.
