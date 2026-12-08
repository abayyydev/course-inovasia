# Riwayat Maintenance #24: Sinkronisasi Reaktif Status Sertifikat Pasca Review Mentor

## 📌 Metadata
- **Kategori**: Real-Time Data Synchronization & Certificate Lifecycle
- **Tanggal Pembaruan**: 6 November 2026
- **Daftar File Terdampak**:
  - [`app/api/certificate/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/certificate/route.ts)
  - [`hooks/useCertificatesTab.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useCertificatesTab.ts)
  - [`components/profile/CertificatesTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/profile/CertificatesTab.tsx)
  - [`components/course/tabs/AssignmentsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/AssignmentsTab.tsx)

---

## 1. Deskripsi Masalah Awal & Root Cause
1. **Ketidakpastian Status Sertifikat di Tab Tugas**:
   Setelah siswa mengumpulkan tugas praktik, tidak ada indikator yang memberitahukan apakah tugas sedang direview, sudah selesai dinilai, atau apakah sertifikat kelulusan sudah terbit.
2. **Ketergantungan pada Hard-Reload / Logout Browser**:
   Ketika mentor telah meninjau tugas dan menerbitkan sertifikat, perubahan sering kali tidak langsung tampak pada tab sertifikat profil karena cache HTTP dari browser atau CDN.
3. **Ketiadaan Tombol Refresh Mandiri**:
   Tidak ada tombol penyegaran status terpadu pada tab tugas maupun tab sertifikat profil untuk menarik data terbaru tanpa me-reload aplikasi secara keseluruhan.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. **Penetapan No-Store & Force-Dynamic pada API Proxy (`app/api/certificate/route.ts`)**:
   - Menerapkan `export const dynamic = 'force-dynamic'` dan `export const revalidate = 0`.
   - Mengirimkan header anti-cache `Cache-Control: no-store, no-cache, must-revalidate` ke klien.
   - Menambahkan timestamp cache-busting `?t=${Date.now()}` saat memanggil endpoint upstream Katib Cloud.
2. **Indikator Dinamis & Refresh di Tab Assignment (`AssignmentsTab.tsx`)**:
   - Menerapkan fungsi `checkCourseCertificate()` yang memeriksa status sertifikat terkini secara otomatis setiap kali data tugas berubah atau setelah add/edit/delete tugas.
   - Menghadirkan banner adaptif:
     - Hijau-Emerald: jika sertifikat sudah terbit atau tugas telah dinilai mentor (`reviewed === 'yes'`).
     - Kuning-Amber: jika tugas telah dikumpulkan dan sedang menunggu review mentor.
     - Cyan: jika belum ada tugas yang dikumpulkan.
   - Menambahkan tombol *"Segarkan"* di header halaman tugas.
3. **Penyegaran Mandiri pada Profile Certificates Tab (`CertificatesTab.tsx` & `useCertificatesTab.ts`)**:
   - Menambahkan tombol *"Segarkan Status"* di header daftar sertifikat profil.
   - Mengalihkan fetch ke proxy internal `/api/certificate` dengan mode `cache: 'no-store'`.

---

## 3. Hasil Verifikasi & Pengujian
- **Status Kompilasi**: TypeScript lulus 0 error.
- **Penyinkronan Data**: Status sertifikat pada tab assignment langsung berubah sesuai kondisi review tugas, dan dapat diperbarui secara instan lewat tombol Segarkan tanpa reload halaman.
