# 30. Direct Quiz Review & Attempt History Access on Curriculum Tab

## 📋 Ringkasan Fitur
Penambahan tombol aksi persisten **"Lihat Pembahasan & Riwayat"** secara langsung pada kartu kuis di tab kurikulum materi (`DynamicMaterialsTab.tsx`) serta penyempurnaan fallback data riwayat percobaan pada `QuizReviewModal.tsx`.

---

## 🎯 Latar Belakang & Kebutuhan
1. Sebelumnya, `QuizReviewModal` (yang memuat tab **Pembahasan Soal** dan tab **Riwayat Percobaan**) hanya dapat diakses melalui tombol sesaat di dalam `StudentQuizModal` setelah submit. Jika modal pengerjaan ditutup, siswa tidak dapat membuka kembali lembar pembahasan dan riwayat percobaan dari kartu modul kuis di halaman kursus.
2. Siswa yang telah menyelesaikan kuis (baik telah lulus, belum lulus, maupun telah mencapai batas 2x percobaan) membutuhkan akses kapan saja untuk meninjau kunci jawaban, pembahasan tiap butir soal, dan rekapan skor pada setiap percobaan sebelumnya.

---

## 🛠️ Implementasi Teknis & Solusi

1. **Pemasangan Tombol di Kartu Kuis (`DynamicMaterialsTab.tsx`)**:
   - Jika `activeChapter.quizData.attempts > 0` (kuis sudah pernah dikerjakan minimal 1 kali):
     - Ditampilkan tombol **"Lihat Pembahasan & Riwayat"** (atau "Lihat Pembahasan Percobaan 1" jika baru 1x attempt dan belum lulus).
     - Tombol ini membuka `QuizReviewModal` secara langsung tanpa harus masuk ke lembar ujian kuis.
2. **Penyempurnaan Riwayat Percobaan (`QuizReviewModal.tsx`)**:
   - Menambahkan mekanisme fallback cerdas (`effectiveHistory`): Jika endpoint riwayat Katib kosong namun data `quizReview` aktif tersedia, modal secara otomatis memetakan data percobaan aktif tersebut ke dalam tab **Riwayat Percobaan**.
   - Tab **Riwayat Percobaan** kini dijamin selalu menampilkan rekapan pengerjaan (Percobaan Ke-1, Percobaan Ke-2, skor, tanggal, dan status kelulusan).

---

## 📁 File Terdampak
1. `components/course/tabs/DynamicMaterialsTab.tsx`
2. `components/course/quiz/QuizReviewModal.tsx`
3. `docs/integration_history/30-quiz-review-and-attempt-history-button.md`
4. `docs/maintenance_history/30-quiz-review-and-attempt-history-button.md`

---

## 🧪 Status Verifikasi
- Build Next.js sukses (0 error).
- Tombol pembahasan muncul saat kuis berstatus `attempts > 0` di halaman materi.
- Tab Riwayat Percobaan menampilkan daftar pengerjaan kuis siswa dengan rapi.
