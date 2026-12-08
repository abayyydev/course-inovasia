# 21. Course Completion Assignment Proposal

## 1. Informasi Integrasi
- **Modul**: Course Learning Flow & Certificate Prerequisites
- **Tanggal**: 2026-11-06
- **File Terdampak**:
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `components/course/tabs/AssignmentsTab.tsx`
  - `docs/integration_api/2026-11-06_Course_Completion_Assignment_Proposal_Docs.md`

---

## 2. Latar Belakang & Tujuan
Menghubungkan alur penuntasan materi kelas dengan pengumpulan tugas akhir. Agar siswa paham bahwa prasyarat mutlak penerbitan sertifikat kelulusan adalah dengan menyetorkan portofolio tugas (link GitHub & live demo).

---

## 3. Alur Integrasi Teknis
1. Di [`DynamicMaterialsTab.tsx`](components/course/tabs/DynamicMaterialsTab.tsx):
   - Merancang kartu proposisi assignment dengan badge `Wajib` dan copy edukatif.
   - Tombol utama "Kirim Assignment Sekarang" memicu event:
     - `window.dispatchEvent(new CustomEvent('switchTab', { detail: 'assignments' }))`
     - `window.dispatchEvent(new CustomEvent('openAssignmentModal'))`
2. Di [`AssignmentsTab.tsx`](components/course/tabs/AssignmentsTab.tsx):
   - Menambahkan event listener `openAssignmentModal` pada `useEffect` yang secara otomatis memicu `handleOpenAdd()`.

---

## 4. Status Pengujian & Verifikasi
- TypeScript check (`npx tsc --noEmit`): 0 error.
- Next.js Production Build (`npm run build`): Berhasil.
