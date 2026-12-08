# Riwayat Integrasi #25: Penghapusan Tombol Sertifikat di Header Tab Assignment & Penataan Tata Letak

## 📌 Metadata & File Terdampak
- **Modul**: Assignment Tab Header Cleanup
- **Tanggal Integrasi**: 6 November 2026
- **File Terdampak**:
  - [`components/course/tabs/AssignmentsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/AssignmentsTab.tsx)

---

## 1. Latar Belakang & Tujuan
1. **Penyederhanaan Header Halaman Tugas**:
   Tombol *"Lihat Sertifikat"* di header tab Assignment yang berada berdampingan dengan tombol *"Segarkan"* dihapus agar tampilan header lebih bersih, minimalis, dan tidak menduplikasi akses.
2. **Pemusatan Akses E-Certificate pada Banner Dinamis**:
   Akses menuju sertifikat difokuskan pada kartu/banner status sertifikat yang berada di atas tabel tugas (yang secara otomatis muncul dengan status *"Tersedia"* dan tombol *"Buka E-Certificate"* ketika tugas selesai direview mentor atau sertifikat telah terbit).

---

## 2. Alur Integrasi Teknis
- Menghapus komponen `<Link href="/profile?tab=certificates">` dari container tombol aksi header [`AssignmentsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/AssignmentsTab.tsx).
- Mempertahankan dua tombol utama pada header:
  1. **Tombol "Segarkan"**: Untuk menyinkronkan data tugas dan memeriksa status sertifikat terkini.
  2. **Tombol "Kumpulkan Tugas Baru"**: Untuk membuka modal pengumpulan tugas praktik baru.
- Banner dinamis di atas tabel tetap menjadi pusat informasi status kelulusan peserta.

---

## 3. Status Verifikasi
- TypeScript checking (`tsc --noEmit`): Lulus 0 error.
- Next.js build: Lulus 100%.
