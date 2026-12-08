# Riwayat Integrasi #23: Tombol Aksi Persisten pada Tabel Assignment & Tombol Menuju Sertifikat

## 📌 Metadata & File Terdampak
- **Modul**: Assignment Tab & Profile Certificate Navigation
- **Tanggal Integrasi**: 6 November 2026
- **File Terdampak**:
  - [`components/assignments/AssignmentTable.tsx`](file:///C:/laragon/www/ngodingai-lms/components/assignments/AssignmentTable.tsx)
  - [`components/course/tabs/AssignmentsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/AssignmentsTab.tsx)
  - [`app/(dashboard)/profile/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/profile/page.tsx)

---

## 1. Latar Belakang & Tujuan
1. **Perbaikan Visibilitas Tombol Aksi Tabel Assignment**:
   Sebelumnya tombol aksi (Edit & Hapus) disembunyikan di layar desktop dengan kelas `lg:opacity-0 group-hover:opacity-100` dan baru muncul ketika mouse berada di atas baris tabel (*mouseover*). Hal ini membingungkan pengguna dan menyulitkan pada perangkat sentuh atau saat pengguna ingin melihat aksi yang tersedia secara langsung.
2. **Navigasi Langsung Menuju Sertifikat Kelulusan**:
   Peserta yang telah mengumpulkan tugas praktik membutuhkan jalan pintas cepat (*shortcut*) untuk mengecek status dan melihat E-Certificate resmi kelulusan mereka tanpa harus mencari secara manual di menu navigasi.
3. **Dukungan URL Query Tab Profil**:
   Memastikan navigasi ke `/profile?tab=certificates` secara otomatis mengaktifkan tab sertifikat pada halaman profil pengguna.

---

## 2. Alur Integrasi Teknis

### 2.1 Visibilitas Tombol Aksi (`AssignmentTable.tsx`)
- Menghapus pembatasan `lg:opacity-0 group-hover:opacity-100` pada kolom Aksi.
- Tombol aksi Edit dan Hapus kini selalu tampil persisten dengan kontras yang jelas, transisi halus, dan feedback interaktif saat diklik (`active:scale-95`).

### 2.2 Tombol & Banner Sertifikat (`AssignmentsTab.tsx`)
- **Header Action Button**: Menambahkan tombol sekunder *"Lihat Sertifikat"* berdampingan dengan tombol *"Kumpulkan Tugas Baru"*.
- **Informative Banner**: Menambahkan kartu informasi di atas tabel tugas yang menjelaskan bahwa sertifikat kelulusan digital akan otomatis aktif setelah evaluasi mentor selesai, disertai tombol *"Cek Sertifikat"*.

### 2.3 Sinkronisasi URL Param (`ProfilePage.tsx`)
- Menambahkan `useEffect` pada `app/(dashboard)/profile/page.tsx` untuk membaca parameter `tab` dari URL (`new URLSearchParams(window.location.search)`).
- Jika query `?tab=certificates` diterima, state `activeTab` langsung disetel ke `"certificates"`.

---

## 3. Status Verifikasi
- TypeScript checking (`tsc --noEmit`): Lulus 0 error.
- Next.js build: Lulus 100%.
