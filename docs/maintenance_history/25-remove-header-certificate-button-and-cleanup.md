# Riwayat Maintenance #25: Penghapusan Tombol Sertifikat di Header Tab Assignment

## 📌 Metadata
- **Kategori**: User Interface Refinement & Component Cleanup
- **Tanggal Pembaruan**: 6 November 2026
- **Daftar File Terdampak**:
  - [`components/course/tabs/AssignmentsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/AssignmentsTab.tsx)

---

## 1. Deskripsi Masalah Awal & Root Cause
Tombol *"Lihat Sertifikat"* di header tab Assignment berdekatan dengan tombol *"Segarkan"*. Hal ini menimbulkan redundancy (duplikasi) navigasi visual karena di bagian bawah header telah tersedia banner status sertifikat yang dinamis dan informatif.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. Menghapus tombol *"Lihat Sertifikat"* pada container tombol header di [`components/course/tabs/AssignmentsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/AssignmentsTab.tsx).
2. Mempertahankan tombol *"Segarkan"* dan *"Kumpulkan Tugas Baru"* pada header.
3. Memastikan banner kelulusan dan tautan menuju sertifikat di atas tabel tugas tetap berfungsi secara responsif sesuai status evaluasi mentor.

---

## 3. Hasil Verifikasi & Pengujian
- **Status Kompilasi**: TypeScript lulus 0 error.
- **Tampilan UI**: Header tab Assignment kini tampak lebih lapang dan proporsional.
