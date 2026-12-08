# 30. Persistent Quiz Review & Attempt History Modal Accessibility

## 📋 Informasi Perbaikan
- **Kategori**: User Experience & Assessment Review Accessibility
- **Tanggal**: 10 November 2026
- **Status**: Selesai & Terverifikasi

---

## 🔍 Root Cause / Masalah Awal
- Komponen `QuizReviewModal` terisolasi di dalam `StudentQuizModal.tsx` sehingga tertutup dan hilang saat modal pengerjaan ditutup.
- Di kartu modul kuis kurikulum `DynamicMaterialsTab.tsx`, hanya tersedia opsi "Mulai Kerjakan Kuis" atau "Kerjakan Ulang Kuis (Latihan)" tanpa ada tombol langsung untuk membuka pembahasan hasil pengerjaan sebelumnya.
- Jika endpoint `history/course_quiz_results` mengembalikan array kosong dari backend, tab "Riwayat Percobaan" menampilkan state kosong meskipun siswa baru saja submit.

---

## 🔧 Tindakan Perbaikan (Maintenance Actions)
1. **Direct Action Button di Kartu Kuis**:
   - Di `DynamicMaterialsTab.tsx`, menambahkan state `reviewModalState` dan merender `QuizReviewModal`.
   - Menambahkan tombol aksi `Lihat Pembahasan & Riwayat` saat `attempts > 0`.
2. **Resilience & Fallback Tab Riwayat Percobaan**:
   - Di `QuizReviewModal.tsx`, menambahkan `effectiveHistory` yang memetakan data review pengerjaan aktif ke list riwayat jika list dari endpoint history backend kosong.
   - Memastikan tab `history` selalu dapat diakses dan menampilkan butir skor serta status percobaan.

---

## 📊 Hasil Pengujian
1. Buka materi kuis yang sudah pernah dikerjakan (`attempts > 0`).
2. Muncul tombol **"Lihat Pembahasan & Riwayat"**.
3. Saat diklik, modal terbuka dan menampilkan:
   - **Tab Pembahasan Soal**: Detail kunci jawaban, jawaban yang dipilih, dan pembahasan.
   - **Tab Riwayat Percobaan**: Daftar percobaan ke-1 & ke-2 beserta skor dan tanggal.
