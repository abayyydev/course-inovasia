# Riwayat Maintenance #22: Quiz Result Review & Deteksi Kepemilikan Sertifikat Selesai Materi

## 📌 Metadata
- **Kategori**: User Experience & Assessment Review
- **Tanggal Pembaruan**: 6 November 2026
- **Daftar File Terdampak**:
  - [`types/index.ts`](file:///C:/laragon/www/ngodingai-lms/types/index.ts)
  - [`app/api/course-quiz/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/course-quiz/route.ts)
  - [`hooks/useStudentQuiz.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useStudentQuiz.ts)
  - [`components/course/quiz/QuizReviewModal.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/quiz/QuizReviewModal.tsx)
  - [`components/course/quiz/StudentQuizModal.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/quiz/StudentQuizModal.tsx)
  - [`components/course/tabs/DynamicMaterialsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/DynamicMaterialsTab.tsx)
  - [`components/course/tabs/AssignmentsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/AssignmentsTab.tsx)

---

## 1. Deskripsi Masalah Awal & Root Cause
1. **Tidak Adanya Pembahasan Kuis Pasca-Submit**:
   Siswa yang menyelesaikan kuis hanya melihat skor akhir tanpa mengetahui butir soal mana yang keliru dan apa kunci jawaban benarnya.
2. **Ketiadaan Riwayat Percobaan (*Attempt History*)**:
   Siswa tidak memiliki sarana untuk melihat perbandingan skor antar percobaan kuis pertama dan kedua.
3. **Modal Selesai Materi Monoton**:
   Modal selamat selesai materi selalu mengajukan *"Kirim Assignment Sekarang"* meskipun siswa tersebut sebenarnya telah mengumpulkan tugas dan sertifikat kelulusannya telah diterbitkan.
4. **Popup Form Pengisian Terbuka Otomatis Tanpa Konfirmasi**:
   Ketika tombol *"Kirim Assignment Sekarang"* diklik pada modal congratulation, aplikasi secara otomatis memicu pembukaan popup formulir pengumpulan, padahal siswa ingin melihat konteks dan daftar tugas pada halaman tab tugas terlebih dahulu.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. **Penerapan Types & Hook Kuis Review**:
   - Menambahkan interface `QuizQuestionReviewItem`, `QuizResultDetail`, dan `QuizAttemptHistoryItem` di `types/index.ts`.
   - Menambahkan state `quizReview`, `quizHistory` beserta fungsi fetch `fetchQuizResult` dan `fetchQuizHistory` pada `hooks/useStudentQuiz.ts`.
2. **Komponen Pembahasan Soal & Riwayat Kuis (`QuizReviewModal.tsx`)**:
   - Membangun antarmuka modal dialog dengan 2 tab:
     - Tab Pembahasan: menampilkan opsi jawaban dengan kode warna semantik (Hijau untuk benar, Merah untuk salah, Outline putus-putus untuk kunci jawaban).
     - Tab Riwayat: menampilkan daftar attempt sebelumnya dengan skor dan tombol penelaahan.
3. **Penyisipan Tombol Pembahasan di `StudentQuizModal.tsx`**:
   - Menempatkan tombol "Lihat Pembahasan" pada kartu hasil kuis baik untuk status kelulusan maupun belum lulus.
4. **Deteksi Sertifikat & Navigasi Bersih di `DynamicMaterialsTab.tsx`**:
   - Menambahkan fungsi `checkCertificateStatus()` yang memeriksa penerbitan sertifikat kelas saat materi selesai.
   - Mengalihkan tombol utama menjadi **"Lihat Sertifikat"** (ke `/profile?tab=certificates`) bila siswa sudah bersertifikat.
   - Menghapus auto-open popup formulir assignment pada tombol **"Kirim Assignment Sekarang"**, sehingga pengguna murni diarahkan ke halaman tab tugas (`assignments`).

---

## 3. Hasil Verifikasi & Pengujian
- **Status Kompilasi**: TypeScript lulus 0 error.
- **Pengujian Alur UI**:
  - Tombol kuis "Lihat Pembahasan" merespons dengan menampilkan modal rincian soal kuis.
  - Alur kelulusan materi dengan sertifikat terdeteksi menampilkan CTA "Lihat Sertifikat", sedangkan yang belum bersertifikat menampilkan CTA "Kirim Assignment Sekarang" dan beralih ke tab tugas tanpa popup terbuka sendiri.
