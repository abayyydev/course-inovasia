# 21. Course Completion Assignment Proposal

## 1. Kategori
- **Kategori**: User Experience & Conversion/Completion Funnel
- **Tanggal**: 2026-11-06
- **File Terdampak**:
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `components/course/tabs/AssignmentsTab.tsx`
  - `docs/integration_api/2026-11-06_Course_Completion_Assignment_Proposal_Docs.md`
  - `docs/integration_history/21-course-completion-assignment-proposal.md`

---

## 2. Deskripsi Masalah Awal (Root Cause)
Pada modal selesai kelas sebelumnya, instruksi untuk mendapatkan sertifikat masih mengarah ke tab sertifikat secara prematur tanpa menjelaskan bahwa pengumpulan tugas akhir (assignment) adalah prasyarat wajib untuk menerbitkan sertifikat. Hal ini menimbulkan kebingungan bagi siswa saat melihat sertifikat berstatus *no_assignment*.

---

## 3. Tindakan Perbaikan (Maintenance Actions)
1. **DynamicMaterialsTab**:
   - Memperbarui modal dialog penyelesaian kelas dengan kartu ajakan (*callout proposal*) pengumpulan assignment.
   - Mengubah tombol CTA menjadi "Kirim Assignment Sekarang" yang langsung mengalihkan siswa ke tab `assignments`.
2. **AssignmentsTab**:
   - Menyediakan `useEffect` listener untuk event kustom `openAssignmentModal` agar dialog input assignment otomatis terbuka saat siswa dialihkan dari modal penyelesaian materi.

---

## 4. Hasil Verifikasi & Pengujian
- Validasi compile TypeScript: Lulus 0 error.
- Validasi build Next.js: Sukses.
- Alur klik "Kirim Assignment Sekarang" memindahkan tab ke `assignments` dan membuka modal formulir secara mulus.
