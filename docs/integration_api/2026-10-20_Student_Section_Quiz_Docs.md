# SPESIFIKASI INTEGRASI API: STUDENT SECTION QUIZ
*(Kuis di Akhir Sesi Materi Kurikulum Kelas)*

- **Modul:** Course Classroom & Curriculum Quiz (Student Side)
- **Tanggal Diperbarui:** 20 Oktober 2026
- **Penanggung Jawab Backend:** Katib Cloud API Team
- **Target Frontend Consumer:** `ngodingai-lms` (Student Learning Platform)
- **Referensi Backend Docs:** 
  - `docs/integration_api/2026-09-10_Quiz_Notification_Ecert_Docs.md`
  - `docs/integration_api/2026-09-22_Course_Quiz_Status_Docs.md`

---

## 1. Ringkasan Endpoint

| No | Nama Aksi | Method | Endpoint Path | Keterangan & Kegunaan |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **List Kuis Kelas & Siswa** | `GET` | `/list/course_quiz/:course_id/:customer_id` | Mengambil seluruh kuis per course dengan relasi `section_id`, status publikasi (`publish`/`draft`), dan riwayat kelulusan siswa. |
| 2 | **Detail Kuis & Soal** | `GET` | `/detail/course_quiz/:quiz_id` | Mengambil metadata kuis (`time_limit`, `passing_score`) dan daftar butir pertanyaan pilihan ganda (`questions`). |
| 3 | **Submit Jawaban Kuis** | `POST` | `/submit/course_quiz` | Mengirimkan lembar jawaban siswa, kalkulasi skor instan, penentuan status lulus, dan pemicu notifikasi otomatis. |
| 4 | **Notifikasi Kelulusan** *(Opsional)* | `GET` | `/list/notifications/:customer_id` | Mengambil riwayat notifikasi keberhasilan kuis siswa. |

Semua request wajib menyertakan otentikasi Bearer token:
```http
Authorization: Bearer <AUTH_TOKEN>
Accept: application/json
```

---

## 2. Alur Penggunaan pada Kurikulum Pembelajaran Siswa (*User Flow*)

```
[Buka Halaman Classroom/Materi]
               │
               ▼
1. GET /list/course_quiz/:course_id/:customer_id
               │
               ▼
Filter: Cocokkan `quiz.section_id === section.section_id` & `quiz.status === 'publish'`
               │
               ▼
Tampilkan Kartu Kuis di paling akhir materi pada setiap Section
               │
      [Siswa Klik "Mulai Kuis"]
               │
               ▼
2. GET /detail/course_quiz/:quiz_id
   - Buka Modal / Halaman Kuis Interaktif
   - Tampilkan timer waktu berdasarkan `time_limit`
   - Tampilkan butir pertanyaan berurutan (`order_index`)
               │
      [Siswa Menjawab & Klik "Kumpulkan"]
               │
               ▼
3. POST /submit/course_quiz
   - Evaluasi jawaban dan kalkulasi skor server-side
   - Tampilkan Modal Hasil (Skor, Benar/Total, Status Lulus "yes"/"no")
   - Jika Lulus: Buka akses / tandai centang hijau pada sesi materi
```

---

## 3. Rincian Spesifikasi Endpoint

### 3.1. List Kuis Kelas & Progres Siswa
Endpoint ini digunakan saat menyusun daftar materi kurikulum di ruang kelas siswa.

- **Method:** `GET`
- **Path:** `/list/course_quiz/:course_id/:customer_id`
- **Parameter URL:**
  - `course_id` (Number): ID kursus yang sedang dibuka siswa.
  - `customer_id` (Number): ID akun siswa yang sedang login.

#### Respons Sukses (200 OK):
```json
{
  "listData": [
    {
      "quiz_id": 10,
      "course_id": 1,
      "section_id": 1,
      "section_name": "Development Tools Preparation",
      "title": "Kuis Evaluasi Modul 1",
      "description": "Uji pemahaman dasar mengenai instalasi environment development.",
      "passing_score": 80,
      "time_limit": 15,
      "status": "publish",
      "highest_score": 100,
      "attempts": 1,
      "is_passed": 1
    },
    {
      "quiz_id": 11,
      "course_id": 1,
      "section_id": 2,
      "section_name": "Dasar Pemrograman TypeScript",
      "title": "Kuis Logika & Tipe Data",
      "description": "Kuis pemahaman logika variabel dan tipe data.",
      "passing_score": 75,
      "time_limit": 20,
      "status": "publish",
      "highest_score": null,
      "attempts": 0,
      "is_passed": 0
    }
  ]
}
```

#### Aturan Penyajian di Frontend LMS:
- **Penyaringan Section:** Kelompokkan kuis berdasarkan `quiz.section_id`. Tempatkan item kuis di urutan terakhir materi pada section yang bersangkutan.
- **Filter Publikasi:** Hanya tampilkan kuis jika `quiz.status === 'publish'` (sembunyikan kuis berstatus `'draft'`).
- **Badge Progres Siswa:**
  - `is_passed === 1`: Tampilkan status *"Selesai / Lulus"* (badge hijau) beserta skor tertinggi `highest_score`.
  - `attempts > 0 && is_passed === 0`: Tampilkan status *"Belum Lulus"* (badge kuning) dengan tombol *"Ulangi Kuis"*.
  - `attempts === 0`: Tampilkan status *"Belum Dikerjakan"* (badge abu-abu) dengan tombol *"Mulai Kuis"*.

---

### 3.2. Detail Kuis & Soal Pertanyaan
Dipanggil ketika siswa membuka kuis untuk memulai pengerjaan.

- **Method:** `GET`
- **Path:** `/detail/course_quiz/:quiz_id`
- **Parameter URL:**
  - `quiz_id` (Number): ID kuis yang akan dikerjakan.

#### Respons Sukses (200 OK):
```json
{
  "data": {
    "quiz": {
      "quiz_id": 10,
      "course_id": 1,
      "section_id": 1,
      "title": "Kuis Evaluasi Modul 1",
      "description": "Uji pemahaman dasar mengenai instalasi environment development.",
      "passing_score": 80,
      "time_limit": 15,
      "status": "publish"
    },
    "questions": [
      {
        "question_id": 25,
        "question_text": "Perintah apa yang digunakan untuk memeriksa versi Node.js yang terpasang?",
        "option_a": "node -v",
        "option_b": "npm start",
        "option_c": "git version",
        "option_d": "node init",
        "order_index": 1
      },
      {
        "question_id": 26,
        "question_text": "Package manager standar bawaan instalasi Node.js adalah...",
        "option_a": "Yarn",
        "option_b": "NPM",
        "option_c": "Composer",
        "option_d": "Pip",
        "order_index": 2
      }
    ]
  }
}
```

> **Catatan Frontend:** Properti `correct_answer` tidak dikirimkan ke client atau harus diabaikan demi integritas ujian siswa.

---

### 3.3. Submit Lembar Jawaban Kuis
Dipanggil saat siswa menekan tombol "Kumpulkan Jawaban" atau ketika hitung mundur `time_limit` habis.

- **Method:** `POST`
- **Path:** `/submit/course_quiz`
- **Headers:**
  ```http
  Authorization: Bearer <AUTH_TOKEN>
  Content-Type: application/json
  Accept: application/json
  ```

#### Payload Request (JSON):
```json
{
  "quiz_id": 10,
  "customer_id": 101,
  "course_id": 1,
  "answers": {
    "25": "a",
    "26": "b"
  }
}
```
*Keterangan:* Object `answers` memetakan pasangan key-value berupa `"[question_id]": "opsi_jawaban"` (huruf kecil: `"a"`, `"b"`, `"c"`, atau `"d"`).

#### Respons Sukses (200 OK):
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

#### Respons Jika Tidak Lulus (`score < passing_score`):
```json
{
  "success": true,
  "result_id": 6,
  "score": 50,
  "correct_count": 1,
  "total_questions": 2,
  "is_passed": "no",
  "attempt": 2
}
```

---

## 4. Rekomendasi Tipe Data TypeScript (Frontend LMS)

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

export interface QuizQuestion {
  question_id: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  order_index: number;
}

export interface QuizSubmitPayload {
  quiz_id: number;
  customer_id: number;
  course_id: number;
  answers: Record<string | number, 'a' | 'b' | 'c' | 'd'>;
}

export interface QuizSubmitResult {
  success: boolean;
  result_id: number;
  score: number;
  correct_count: number;
  total_questions: number;
  is_passed: 'yes' | 'no';
  attempt: number;
}
```
