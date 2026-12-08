# Riwayat Maintenance #23: Perbaikan Tombol Aksi Tabel Assignment & Tombol Menuju Sertifikat

## 📌 Metadata
- **Kategori**: User Experience & Navigation Refactoring
- **Tanggal Pembaruan**: 6 November 2026
- **Daftar File Terdampak**:
  - [`components/assignments/AssignmentTable.tsx`](file:///C:/laragon/www/ngodingai-lms/components/assignments/AssignmentTable.tsx)
  - [`components/course/tabs/AssignmentsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/AssignmentsTab.tsx)
  - [`app/(dashboard)/profile/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/profile/page.tsx)

---

## 1. Deskripsi Masalah Awal & Root Cause
1. **Tombol Aksi Hanya Muncul Saat Hover/Mouseover**:
   Pada `AssignmentTable.tsx`, baris tabel menggunakan styling conditional `lg:opacity-0 group-hover:opacity-100`. Pada desktop, tombol Edit dan Hapus disembunyikan sepenuhnya hingga kursor melayang di atas baris tersebut.
2. **Ketiadaan Tautan Menuju Sertifikat di Tab Tugas**:
   Setelah siswa mengumpulkan tugas akhir di tab Assignment, tidak ada petunjuk visual atau tombol langsung untuk mengecek apakah sertifikat kelulusan sudah terbit.
3. **Tab Profil Tidak Merespons Parameter Query**:
   URL `/profile?tab=certificates` sebelumnya tetap membuka tab `"general"` karena komponen `ProfilePage` tidak membaca nilai `window.location.search`.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. **Persistent Table Action Buttons (`AssignmentTable.tsx`)**:
   - Menghapus kelas `lg:opacity-0 group-hover:opacity-100` agar tombol aksi Edit & Hapus selalu tampak secara persisten tanpa bergantung pada mouseover/hover.
   - Memberikan styling modern dengan border lembut, background adaptif dark/light mode, dan hover feedback yang intuitif.
2. **Tombol & Banner Menuju Sertifikat (`AssignmentsTab.tsx`)**:
   - Menyematkan tombol *"Lihat Sertifikat"* di header tab Assignment di samping tombol *"Kumpulkan Tugas Baru"*.
   - Menyematkan banner notifikasi *"Klaim E-Certificate Kelulusan"* di atas tabel assignment dengan tombol aksi cepat *"Cek Sertifikat"*.
3. **Sinkronisasi Tab Profil dengan URL Query (`ProfilePage.tsx`)**:
   - Mengimplementasikan `useEffect` untuk mendeteksi `tab` query param (`certificates`, `portfolio`, `feedback`, `general`) dan menyelaraskan state `activeTab`.

---

## 3. Hasil Verifikasi & Pengujian
- **Status Kompilasi**: TypeScript `tsc --noEmit` lolos tanpa error.
- **UI Responsiveness**: Tombol Edit dan Hapus terlihat jelas di semua ukuran layar tanpa perlu mouseover.
- **Navigasi Tab Sertifikat**: Mengklik tombol sertifikat mengarahkan pengguna ke `/profile?tab=certificates` dan tab Certificates terbuka secara presisi.
