# 28. Refactoring Course Progress Calculation & Card Action States

## 📋 Informasi Perbaikan
- **Kategori**: User Experience & State Management Hardening
- **Tanggal**: 10 November 2026
- **Status**: Selesai & Terverifikasi

---

## 🔍 Root Cause / Masalah Awal
1. **Premature 100% Progress**:
   - Backend Katib `progress_summary.percentage` hanya mengalkulasi status penyelesaian `materials` (bacaan & video).
   - Akibatnya, jika siswa membaca seluruh teks materi tetapi belum menyentuh kuis evaluasi, progres bar langsung melompat ke 100% dan memicu klaim kelulusan prematur.
2. **Ketiadaan Indikator Kuis di Halaman My Courses**:
   - Siswa tidak mengetahui bahwa ada kuis yang menunggu untuk dikerjakan tanpa harus masuk ke dalam satu per satu modul kursus.
   - Label aksi di kartu kelas tidak membedakan antara kebutuhan membaca materi lanjutan vs kebutuhan mengerjakan kuis evaluasi sesi.

---

## 🔧 Tindakan Perbaikan (Maintenance Actions)

1. **Integrated Multi-Type Progress Calculation**:
   - Di `DynamicMaterialsTab.tsx` dan `app/(dashboard)/my-class/page.tsx`, perhitungan progres menggabungkan seluruh modul pembelajaran (`materials` + `published quizzes`).
   - Menerapkan penguncian batas atas (cap 95%) jika terdapat setidaknya satu kuis `publish` yang belum berstatus `is_passed === 1`.
   - Mengunci `handleFinishCourse` agar memvalidasi kelulusan seluruh kuis sebelum memunculkan modal perayaan kelulusan.

2. **Smart Sequential Learning State Evaluation**:
   - Mengevaluasi urutan kurikulum sekuensial untuk mendeteksi `firstUnfinished` item:
     - Jika `firstUnfinished.type === 'quiz'` -> Status: `need_quiz` ("Kerjakan Quiz").
     - Jika `firstUnfinished.type === 'material'` -> Status: `continue` ("Lanjutkan").
     - Jika tidak ada item yang belum selesai -> Status: `completed` ("Selesai").

3. **Cache & Session Synchronization**:
   - Menambahkan key `course_action_${courseId}` di `localStorage` agar status kartu langsung tampil instan tanpa flicker saat refresh.
   - Memperbarui `lib/auth.ts` (`destroySessionAndCache`) untuk turut membersihkan `course_action_*` saat logout.

---

## 📊 Hasil Pengujian
1. **Skenario Kuis Belum Dikerjakan**:
   - Kartu kelas di My Courses menampilkan badge ungu `Kerjakan Quiz`.
   - Progress bar tidak mencapai 100%.
2. **Skenario Kuis Telah Lulus & Ada Materi Selanjutnya**:
   - Kartu kelas kembali menampilkan badge cyan `Lanjutkan`.
3. **Skenario Seluruh Materi & Kuis Selesai**:
   - Kartu kelas menampilkan badge hijau `Selesai`.
   - Progress bar 100%.
   - Tombol selesai di dalam kelas dapat ditrigger untuk sertifikat.
