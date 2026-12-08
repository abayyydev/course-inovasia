# RIWAYAT MAINTENANCE: INTEGRASI KUIS AKHIR SESI KURIKULUM & MODAL INTERAKTIF
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Kategori:** Fitur Pembelajaran Baru, API Integration, State Management, & Keamanan Ujian Siswa  
**Tanggal:** 20 Oktober 2026  
**File Terdampak:**
- `types/index.ts`
- `app/api/course-quiz/route.ts` *(Baru)*
- `hooks/useStudentQuiz.ts` *(Baru)*
- `components/course/quiz/StudentQuizModal.tsx` *(Baru)*
- `components/course/tabs/DynamicMaterialsTab.tsx`

---

## 1. Deskripsi Kebutuhan & Latar Belakang
1. **Evaluasi Pemahaman per Modul:** Platform sebelumnya hanya mendukung penyelesaian materi sekuensial (artikel, video, dokumen). Diperlukan fitur kuis evaluasi di bagian paling akhir setiap bab/sesi kurikulum (*section*) agar siswa dapat menguji penguasaan materi sebelum lanjut ke sesi berikutnya.
2. **Standardisasi Backend Katib Cloud:** Backend API Katib telah menyediakan endpoint kuis berbasis relasi `section_id`, status publikasi (`publish`/`draft`), dan kalkulasi skor otomatis server-side (`POST /submit/course_quiz`).
3. **Integritas Ujian (Anti-Cheat):** Kunci jawaban kuis (`correct_answer`) yang tersimpan di server Katib tidak boleh sampai terbongkar di sisi browser siswa (DOM atau DevTools Network inspection).
4. **Resiliensi Jaringan & Akses CORS/SSL:** Request kuis dari klien membutuhkan penanganan aman terhadap toleransi sertifikat internal dan fallback token jika session siswa parsial.

---

## 2. Tindakan Perbaikan & Implementasi (Maintenance Actions)

### 2.1 Definisi Kontrak Tipe Data (`types/index.ts`)
Menambahkan interface TypeScript:
- `SectionQuizItem`: Representasi kuis dalam daftar per sesi (`quiz_id`, `section_id`, `passing_score`, `time_limit`, `status`, `is_passed`, `highest_score`, `attempts`).
- `QuizQuestionItem`: Struktur butir pertanyaan pilihan ganda tanpa field sensitif jawaban.
- `QuizDetailData`: Struktur metadata kuis beserta array pertanyaan.
- `QuizSubmitPayload` & `QuizSubmitResult`: Kontrak request dan response pengumpulan jawaban.

### 2.2 Next.js API Proxy & Sanitasi Data Keamanan (`app/api/course-quiz/route.ts`)
- Meneruskan request `GET` (list kuis dan detail pertanyaan) serta `POST` (pengumpulan lembar kuis).
- Mengimplementasikan sanitasi keamanan di server:
  ```typescript
  const sanitizedQuestions = rawQuestions.map((q: any) => {
    const { correct_answer, ...safeQ } = q;
    return safeQ;
  });
  ```
- Menggunakan `NODE_TLS_REJECT_UNAUTHORIZED = "0"` dan fallback token authorization yang tangguh.

### 2.3 Custom Hook Pengelola State Kuis (`hooks/useStudentQuiz.ts`)
- Menyediakan fungsi `fetchQuizzes`, `fetchQuizDetail`, dan `submitQuiz`.
- Menangani loading state, error handling, dan data caching yang bersih terpisah dari UI komponen.

### 2.4 Komponen Kuis Interaktif Siswa (`components/course/quiz/StudentQuizModal.tsx`)
- Alur 4 tahap: **Intro** -> **In Progress** -> **Submitting** -> **Result**.
- Tampilan kartu peraturan, batas kelulusan (`passing_score`), dan durasi kuis (`time_limit`).
- Hitung mundur timer otomatis (MM:SS) dengan auto-submit ketika waktu habis.
- Navigasi nomor soal berstatus terjawab/belum, konfirmasi submit, dan dialog konfirmasi keluar.
- Tampilan hasil evaluasi langsung: skor instan, status lulus/belum, dan tombol untuk mengulang kuis atau lanjut belajar.

### 2.5 Penyisipan Kuis pada Kurikulum Materi (`DynamicMaterialsTab.tsx`)
- Memanggil `GET /list/course_quiz/:course_id/:customer_id` bersamaan dengan pengambilan kurikulum sesi.
- Menyaring hanya kuis berstatus `status === 'publish'`.
- Menyisipkan kuis sebagai item paling akhir di setiap sesi materi kurikulum terkait (`end of section`).
- Logika unlock: kuis dapat dikerjakan bila materi sebelumnya dalam sesi telah selesai/terbuka.
- Status badge kuis: *Lulus (hijau)*, *Ulangi / Belum Lulus (kuning)*, atau *Kuis (cyan/abu-abu)*.
- Menampilkan kartu kuis terintegrasi di panel konten utama lengkap dengan tombol pemicu modal kuis.

---

## 3. Hasil Pengujian & Verifikasi
- [x] TypeScript check (`npx tsc --noEmit`) berhasil 100% tanpa error kompilasi.
- [x] Kuis berstatus `'draft'` otomatis tersaring dan tidak muncul di daftar materi siswa.
- [x] Kuis berstatus `'publish'` muncul tepat di posisi paling akhir materi pada sesi yang sesuai.
- [x] Endpoint `POST /submit/course_quiz` berhasil teruji dengan backend Katib (Status: `201 OK`, mengembalikan skor dan status `is_passed: "yes"`).
- [x] Respons detail kuis di sisi browser tidak memuat `correct_answer`.
- [x] Sidebar materi menampilkan badge status kelulusan dan nilai tertinggi secara responsif.
