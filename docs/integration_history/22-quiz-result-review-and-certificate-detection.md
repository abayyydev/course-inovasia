# Riwayat Integrasi #22: Quiz Result Review & Deteksi Kepemilikan Sertifikat Selesai Materi

## 📌 Metadata & File Terdampak
- **Modul**: Course Quiz Review Breakdown, Attempt History, & Course Completion Conditional Proposal
- **Tanggal Integrasi**: 6 November 2026
- **File Terdampak**:
  - [`types/index.ts`](file:///C:/laragon/www/ngodingai-lms/types/index.ts)
  - [`app/api/course-quiz/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/course-quiz/route.ts)
  - [`hooks/useStudentQuiz.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useStudentQuiz.ts)
  - [`components/course/quiz/QuizReviewModal.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/quiz/QuizReviewModal.tsx)
  - [`components/course/quiz/StudentQuizModal.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/quiz/StudentQuizModal.tsx)
  - [`components/course/tabs/DynamicMaterialsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/DynamicMaterialsTab.tsx)
  - [`components/course/tabs/AssignmentsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/AssignmentsTab.tsx)

---

## 1. Latar Belakang & Tujuan
1. **Penyelarasan API Quiz Result Review**:
   Mengintegrasikan spesifikasi `docs/integration_api/2026-11-06_Dokumentasi_API_Quiz_Result_Course_Dan_Solo.md` agar siswa dapat meninjau lembar jawaban kuis, kunci jawaban benar, opsi yang dipilih, perolehan poin per butir, serta riwayat seluruh percobaan (*attempt history*) setelah mengerjakan kuis.
2. **Kondisional Proposisi Sertifikat & Kirim Assignment**:
   Pada modal dialog kelulusan materi (`DynamicMaterialsTab`):
   - Sistem mendeteksi apakah siswa sudah memiliki sertifikat resmi untuk kelas tersebut (`GET /api/certificate?courseId=...&customerId=...`).
   - **Jika sudah memiliki sertifikat**: Propose aksi utama **"Lihat Sertifikat"** yang langsung mengarahkan ke tab sertifikat di profil (`/profile?tab=certificates`).
   - **Jika belum memiliki sertifikat**: Propose aksi utama **"Kirim Assignment Sekarang"** yang langsung mengalihkan siswa ke tab tugas (`assignments`) tanpa langsung memicu popup/formulir pengisian, sehingga siswa dapat menelaah instruksi dan daftar tugas terlebih dahulu.

---

## 2. Alur Integrasi Teknis

### 2.1 Quiz Result Review & History Proxy (`app/api/course-quiz/route.ts`)
- `GET /api/course-quiz?action=review&resultId=:resultId`: Mengambil rincian butir soal, kunci jawaban vs jawaban murid via backend `${baseUrl}/detail/course_quiz_result_by_id/:result_id`.
- `GET /api/course-quiz?action=history&quizId=:quizId&customerId=:customerId`: Mengambil daftar riwayat seluruh percobaan siswa dari `${baseUrl}/history/course_quiz_results/:quiz_id/:customer_id`.
- `GET /api/course-quiz?action=public-review&resultId=:resultId`: Jalur tinjauan hasil tanpa bearer token `${baseUrl}/public/detail/course_quiz_result_by_id/:result_id`.

### 2.2 Komponen Interaktif `QuizReviewModal.tsx`
- Modal dialog modern 2 tab:
  1. **Pembahasan Soal**:
     - Status kelulusan & skor perolehan.
     - Pewarnaan opsi A–D: Hijau (`emerald`) untuk jawaban benar siswa, Merah (`rose`) untuk jawaban salah siswa, serta Garis Hijau Putus-putus (`border-dashed border-emerald-500`) untuk menunjukkan kunci jawaban resmi saat siswa salah/tidak menjawab.
     - Poin perolehan per butir soal (`+X Pts` atau `0 Pts`).
  2. **Riwayat Percobaan**:
     - Rekap seluruh attempt: nomor attempt, tanggal pengerjaan, skor, jumlah jawaban benar, dan tombol aksi "Buka Review" untuk memuat pembahasan percobaan tersebut.

### 2.3 Tombol "Lihat Pembahasan" pada `StudentQuizModal.tsx`
- Ditambahkan tombol sekunder **"Lihat Pembahasan"** baik pada status pengerjaan **Lulus** maupun **Belum Lulus** (baik percobaan 1 maupun percobaan ke-2 batas maksimal).

### 2.4 Deteksi Sertifikat & Navigasi Bersih pada `DynamicMaterialsTab.tsx`
- Helper `checkCertificateStatus`:
  - Melakukan query paralel/prioritas ke `/api/certificate?courseId=${courseSlug}&customerId=${customerId}` dan fallback ke list `/api/certificate?customerId=${customerId}`.
  - Memverifikasi status sertifikat (`status === 'issued'` atau ketersediaan sertifikat yang sah).
- Tampilan Modal Kelulusan:
  - **Sudah Terbit**: Card hijau emerald *"Sertifikat Kelulusan Resmi Anda Sudah Terbit 🎓"* dengan CTA *"Lihat Sertifikat"*.
  - **Belum Terbit**: Card cyan *"Klaim E-Certificate Kelulusan Resmi"* dengan CTA *"Kirim Assignment Sekarang"*.
  - Mengeliminasi event otomatis `openAssignmentModal` agar saat tombol diklik, tampilan beralih ke halaman tab tugas tanpa membuka popup pengisian secara paksa.

---

## 3. Status Verifikasi
- TypeScript checking & build dinyatakan lulus tanpa error tipe.
- Penanganan state offline/fallback tetap terjaga dengan aman.
