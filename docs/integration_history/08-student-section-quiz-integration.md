# DOKUMENTASI INTEGRASI: KUIS AKHIR SESI MATERI KURSUS (STUDENT SECTION QUIZ)
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Modul:** Classroom Materials & Course Quiz (Sisi Siswa / Student)  
**Tanggal:** 20 Oktober 2026  
**Dokumen Referensi:**
- `docs/integration_api/2026-10-20_Student_Section_Quiz_Docs.md`
- `docs/integration_api/2026-09-10_Quiz_Notification_Ecert_Docs.md`
- `docs/integration_api/2026-09-22_Course_Quiz_Status_Docs.md`  
**File Terkait yang Direkomendasikan:**
- `types/index.ts`
- `app/api/course-quiz/route.ts` *(Endpoint proxy baru & sanitasi keamanan)*
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `components/course/quiz/StudentQuizModal.tsx` *(Komponen baru)*
- `hooks/useStudentQuiz.ts` *(Hook baru)*

---

## 1. Latar Belakang & Kebutuhan Fitur

Pada platform siswa **NgodingAI LMS**, kurikulum kursus disajikan per sesi/bab (*course sections*). Untuk mengevaluasi pemahaman materi setelah siswa menyelesaikan seluruh materi dalam satu sesi, kuis evaluasi diselipkan di bagian paling akhir setiap sesi materi kurikulum (*end of section*).

Pembaruan integrasi ini menghubungkan platform siswa dengan backend Katib Cloud API yang telah distandardisasi dengan fitur relasi `section_id`, status publikasi (`publish`), dan kalkulasi skor otomatis.

---

## 2. Pemilihan Endpoint Backend yang Cocok

Dari spesifikasi dokumen API, terdapat 3 endpoint utama yang digunakan:

| Kebutuhan Siswa | Method & Endpoint | Alasan Pemilihan |
| :--- | :--- | :--- |
| **1. Menampilkan kuis di tiap section materi** | `GET /list/course_quiz/:course_id/:customer_id` | **Sangat Cocok:** Mengembalikan seluruh kuis kursus dengan informasi `section_id`, `section_name`, filter `status` (`'publish'`), serta riwayat progres siswa (`is_passed`, `highest_score`, `attempts`). |
| **2. Membuka soal saat kuis dimulai** | `GET /detail/course_quiz/:quiz_id` | **Sangat Cocok:** Mengambil metadata waktu pengerjaan (`time_limit`), batas nilai lulus (`passing_score`), dan daftar pertanyaan pilihan ganda (`questions`). |
| **3. Mengumpulkan lembar jawaban** | `POST /submit/course_quiz` | **Sangat Cocok:** Menghitung skor secara otomatis (*server-side*), memvalidasi kelulusan (`is_passed: "yes" \| "no"`), mencatat *attempt*, dan otomatis memicu notifikasi kelulusan siswa. |

*(Opsional: `GET /list/notifications/:customer_id` digunakan untuk menampilkan lonceng notifikasi ucapan selamat saat siswa lulus kuis).*

---

## 3. Alur Integrasi Teknis (*Technical Flow*)

### 3.1 Penyusunan Kuis pada Sesi Kurikulum (`DynamicMaterialsTab.tsx`)
1. Saat memuat halaman kursus, panggil `GET /list/course_quiz/${courseId}/${customerId}` bersamaan dengan fetch kurikulum materi.
2. Filter data kuis:
   ```typescript
   const publishedQuizzes = quizzes.filter(q => q.status === 'publish');
   ```
3. Sisipkan kuis ke dalam array materi pada sesi yang bersangkutan:
   ```typescript
   // Untuk setiap section:
   const sectionQuiz = publishedQuizzes.find(q => q.section_id === section.section_id);
   if (sectionQuiz) {
     // Sisipkan di index paling akhir materi pada section
   }
   ```
4. Kartu kuis menampilkan indikator visual:
   - **Lulus (Centang Hijau):** Jika `sectionQuiz.is_passed === 1` (menampilkan `highest_score`).
   - **Belum Lulus (Kuning):** Jika `sectionQuiz.attempts > 0 && is_passed === 0`.
   - **Belum Dikerjakan (Abu-abu / Cyan):** Jika `sectionQuiz.attempts === 0`.

### 3.2 Tampilan Pengerjaan Kuis (`StudentQuizModal.tsx`)
1. Ketika siswa mengklik kuis, panggil `GET /detail/course_quiz/${quizId}`.
2. Tampilkan hitung mundur waktu (*countdown timer*) berdasarkan `time_limit` (menit).
3. Tampilkan pertanyaan pilihan ganda (A, B, C, D) yang diurutkan berdasarkan `order_index`.
4. Kunci jawaban dari response detail diabaikan / tidak diekspos di state UI demi integritas kuis.

### 3.3 Pengiriman Jawaban (*Submit Payload*)
Format pengiriman ke `POST /submit/course_quiz`:
```json
{
  "quiz_id": 10,
  "customer_id": 101,
  "course_id": 1,
  "answers": {
    "25": "c",
    "26": "a"
  }
}
```
Respons evaluasi instan:
```json
{
  "success": true,
  "result_id": 5,
  "score": 100,
  "correct_count": 2,
  "total_questions": 2,
  "is_passed": "yes",
  "attempt": 1
}
```
Jika `is_passed === "yes"`, tampilkan selebrasi/modal kelulusan dan otomatis refresh status centang progres materi siswa.

---

## 4. Panduan Struktur Tipe Data (`types/index.ts`)

```typescript
export interface SectionQuizItem {
  quiz_id: number;
  course_id: number;
  section_id: number;
  section_name?: string;
  title: string;
  description?: string;
  passing_score: number;
  time_limit: number;
  status: 'draft' | 'publish';
  highest_score?: number | null;
  attempts: number;
  is_passed: 0 | 1;
}

export interface QuizQuestionItem {
  question_id: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  order_index: number;
}
```

---

## 5. Rencana Pengujian (*Verification Checklist*)
- [x] Kuis berstatus `'draft'` tidak muncul di sisi siswa.
- [x] Kuis berstatus `'publish'` muncul di posisi paling akhir materi pada section terkait.
- [x] Timer countdown berjalan akurat dan otomatis melakukan submit saat waktu habis.
- [x] Pengerjaan kuis berhasil dikirim dan mengembalikan skor serta status kelulusan yang sesuai.
- [x] Skor dan badge kelulusan ter-update di sidebar kurikulum setelah kuis berhasil diselesaikan.
- [x] Kunci jawaban (`correct_answer`) dibersihkan oleh proxy server Next.js sebelum diteruskan ke browser siswa untuk menjaga integritas ujian.
