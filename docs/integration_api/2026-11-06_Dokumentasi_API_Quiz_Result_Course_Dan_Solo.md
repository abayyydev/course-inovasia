# Dokumentasi Resmi API — Quiz Result (Kuis Kursus & Kuis Mandiri / Solo Quiz)
**Proyek**: NgodingAI LMS API  
**Modul**: Course Quiz Result & Review Pengerjaan Siswa  
**Tanggal Rilis**: 6 November 2026  
**Status**: Produksi / Aktif  
**File Implementasi**: 
- Router: [`components/lms/course-quiz/router.js`](file:///C:/laragon/www/ngodingai-lms-API/components/lms/course-quiz/router.js)
- Controller: [`components/lms/course-quiz/get.js`](file:///C:/laragon/www/ngodingai-lms-API/components/lms/course-quiz/get.js)

---

## 1. Pendahuluan

Dokumen ini merupakan panduan integrasi khusus untuk **Melihat dan Meninjau Hasil Kuis (Quiz Result)** pada modul Kuis Kursus (LMS) dan Kuis Mandiri (Solo Quiz). 

Dokumentasi ini mencakup:
1. Rekap hasil pengerjaan seluruh siswa untuk instruktur/admin (*Result Table View*).
2. Peninjauan detail butir soal, opsi A-D, kunci jawaban, jawaban yang dipilih siswa, serta status kebenaran (*Detailed Breakdown Review*).
3. Riwayat seluruh percobaan kuis oleh siswa (*Attempt History*).
4. Katalog seluruh hasil kuis yang pernah diikuti oleh siswa (*Student Result Archive*).
5. Akses review publik tanpa kewajiban otentikasi token (*Public Result Review*).

---

## 2. Standar Autentikasi & Header

Kecuali endpoint publik, seluruh endpoint API membutuhkan header otentikasi Bearer Token:

```http
Authorization: Bearer <JWT_AUTH_TOKEN>
Content-Type: application/json
Accept: application/json
```

---

## 3. Matriks Endpoint Quiz Result

| No | Method | Path Endpoint | Akses | Deskripsi Singkat |
|:---:|:---:|---|:---:|---|
| **1** | `GET` | `/table/course_quiz_results/:quiz_id/:current_page` | Guru / Admin | Rekap tabel seluruh siswa yang telah mengerjakan kuis (paginasi & pencarian nama). |
| **2** | `GET` | `/detail/course_quiz_result/:quiz_id/:customer_id` | Siswa / Guru | Detail lengkap pembahasan kuis siswa (pertanyaan, jawaban siswa, kunci, poin). |
| **3** | `GET` | `/detail/course_quiz_result_by_id/:result_id` | Siswa / Guru | Detail lengkap pembahasan kuis langsung berdasarkan `result_id`. |
| **4** | `GET` | `/public/detail/course_quiz_result_by_id/:result_id` | Publik (No Auth) | Review hasil pengerjaan kuis tanpa memerlukan Bearer Token. |
| **5** | `GET` | `/history/course_quiz_results/:quiz_id/:customer_id` | Siswa / Guru | Riwayat seluruh percobaan (*attempts*) siswa pada kuis tertentu. |
| **6** | `GET` | `/list/course_quiz_results/:customer_id` | Siswa / Guru | Daftar riwayat seluruh kuis yang pernah dikerjakan siswa di semua/satu kursus. |

---

## 4. Spesifikasi & Format Data Endpoint

### 4.1. Rekap Tabel Hasil Kuis Seluruh Siswa (Admin/Guru View)

Digunakan pada dashboard instruktur/admin untuk memantau daftar murid yang telah menyelesaikan kuis, skor tertinggi mereka, jumlah percobaan, dan status kelulusan.

* **Method**: `GET`
* **Path**: `/table/course_quiz_results/:quiz_id/:current_page`
* **URL Parameters**:
  * `quiz_id` *(Integer, required)*: ID Kuis.
  * `current_page` *(Integer, required)*: Halaman aktif (mulai dari `1`, default limit 10 per halaman).
* **Query Parameters**:
  * `search` *(String, optional)*: Filter pencarian berdasarkan nama murid (`customer.nama`).

#### Contoh Request:
```http
GET /table/course_quiz_results/15/1?search=Budi
Authorization: Bearer eyJhbGciOi...
```

#### Contoh Response Sukses (`200 OK`):
```json
{
  "tableData": [
    {
      "customer_id": 101,
      "nama": "Budi Santoso",
      "highest_score": "100.00",
      "attempts": 2,
      "is_passed": 1
    },
    {
      "customer_id": 102,
      "nama": "Siti Aminah",
      "highest_score": "66.67",
      "attempts": 1,
      "is_passed": 0
    }
  ],
  "totalRecords": 2,
  "totalPages": 1,
  "currentPage": 1
}
```

---

### 4.2. Detail Breakdown Hasil Pengerjaan Siswa (Review & Pembahasan)

Mengambil data hasil pengerjaan kuis siswa secara lengkap beserta evaluasi butir demi butir pertanyaan. Sangat cocok untuk halaman **Review Pembahasan Kuis** setelah kuis selesai.

* **Method**: `GET`
* **Path**: 
  * `GET /detail/course_quiz_result/:quiz_id/:customer_id`
  * Alias: `GET /detail/quiz_result/:quiz_id/:customer_id`
* **URL Parameters**:
  * `quiz_id` *(Integer, required)*: ID Kuis.
  * `customer_id` *(Integer, required)*: ID Siswa.
* **Query Parameters (Opsional)**:
  * `attempt` *(Integer)*: Mengambil attempt ke-N (misal: `?attempt=1`).
  * `result_id` *(Integer)*: Mengambil rekaman spesifik berdasarkan ID hasil kuis (misal: `?result_id=89`).
  * `sort` *(String)*: Gunakan `sort=highest` untuk mengambil attempt dengan nilai tertinggi. Default: attempt terbaru (*latest*).
  * `highest` *(Boolean)*: `?highest=true` (ekuivalen dengan `sort=highest`).

#### Contoh Request:
```http
GET /detail/course_quiz_result/15/101?sort=highest
Authorization: Bearer eyJhbGciOi...
```

#### Contoh Response Sukses (`200 OK`):
```json
{
  "data": {
    "result_id": 89,
    "quiz_id": 15,
    "quiz_title": "Kuis Fundamental Pemrograman Web",
    "quiz_description": "Ujian evaluasi logika dan sintaks dasar JavaScript.",
    "passing_score": 75,
    "customer_id": 101,
    "customer_name": "Budi Santoso",
    "course_id": 10,
    "course_title": "Fullstack Web Developer",
    "score": 100,
    "correct_count": 2,
    "total_questions": 2,
    "is_passed": "yes",
    "attempt": 2,
    "answers": {
      "101": "b",
      "102": "c"
    },
    "created_at": "2026-11-04T10:15:30.000Z",
    "updated_at": "2026-11-04T10:15:30.000Z",
    "questions": [
      {
        "question_id": 101,
        "index": 0,
        "order_index": 1,
        "question_text": "Apa output dari perintah typeof null di JavaScript?",
        "question_type": "multiple_choice",
        "options": [
          { "id": "a", "text": "null" },
          { "id": "b", "text": "object" },
          { "id": "c", "text": "undefined" },
          { "id": "d", "text": "number" }
        ],
        "option_a": "null",
        "option_b": "object",
        "option_c": "undefined",
        "option_d": "number",
        "user_answer": "b",
        "correct_answer": "b",
        "is_answered": true,
        "is_correct": true,
        "points": 100,
        "points_earned": 100,
        "time_limit": 30
      },
      {
        "question_id": 102,
        "index": 1,
        "order_index": 2,
        "question_text": "Variabel yang dideklarasikan dengan const nilainya tidak dapat di-reassign.",
        "question_type": "true_false",
        "options": [
          { "id": "a", "text": "True" },
          { "id": "b", "text": "False" }
        ],
        "option_a": "True",
        "option_b": "False",
        "option_c": null,
        "option_d": null,
        "user_answer": "c",
        "correct_answer": "a",
        "is_answered": true,
        "is_correct": false,
        "points": 100,
        "points_earned": 0,
        "time_limit": 20
      }
    ]
  }
}
```

#### Penjelasan Field Objek `questions`:
* `user_answer`: Pilihan yang dijawab oleh murid (`"a"`, `"b"`, `"c"`, `"d"`, atau string teks). Bernilai `null` jika soal tidak diisi.
* `correct_answer`: Kunci jawaban yang benar dari pembuat soal.
* `is_answered`: `true` jika murid mengisi jawaban, `false` jika dikosongkan.
* `is_correct`: `true` jika jawaban murid persis sama dengan kunci jawaban.
* `points`: Bobot poin soal (default: 100).
* `points_earned`: Poin yang didapat murid (penuh jika benar, 0 jika salah).
* `options`: Struktur array seragam `[{ id, text }]` siap pakai untuk komponen radio button/card di antarmuka frontend.

---

### 4.3. Detail Hasil Pengerjaan berdasarkan Result ID

Digunakan ketika Frontend sudah memiliki `result_id` (misal dari respon `/submit/course_quiz` atau riwayat pengerjaan).

* **Method**: `GET`
* **Path**: 
  * `GET /detail/course_quiz_result_by_id/:result_id`
  * Alias: `GET /detail/quiz_result/id/:result_id`
  * Alias: `GET /detail/course_quiz_result/id/:result_id`
* **URL Parameters**:
  * `result_id` *(Integer, required)*: ID Hasil Kuis (`course_quiz_results.result_id`).

#### Contoh Request:
```http
GET /detail/course_quiz_result_by_id/89
Authorization: Bearer eyJhbGciOi...
```

#### Respon:
Format data JSON identik dengan Bab 4.2 (`data: { result_id, quiz_id, score, questions: [...] }`).

---

### 4.4. Review Hasil Kuis Publik (Public No-Token Review)

Digunakan untuk membagikan tautan hasil evaluasi/sertifikat kepada pihak eksternal, orang tua, atau portofolio tanpa memerlukan login akun/token bearer.

* **Method**: `GET`
* **Path**:
  * `GET /public/detail/course_quiz_result_by_id/:result_id`
  * Alias: `GET /public/detail/quiz_result/:result_id`
  * Alias: `GET /public/detail/course_quiz_result/:quiz_id/:customer_id`
* **Autentikasi**: **TIDAK PERLU (Public Access)**

#### Contoh Request:
```http
GET /public/detail/course_quiz_result_by_id/89
```

#### Respon:
Sama dengan Bab 4.2. Mengembalikan status `404 Not Found` jika `result_id` tidak valid atau berstatus terhapus (`deleted = 'yes'`).

---

### 4.5. Riwayat Seluruh Percobaan Siswa (Attempt History)

Mengambil rekap seluruh percobaan yang pernah dilakukan siswa pada satu kuis tertentu. Berguna untuk menampilkan tabel *"Riwayat Percobaan Kuis Saya"*.

* **Method**: `GET`
* **Path**: 
  * `GET /history/course_quiz_results/:quiz_id/:customer_id`
  * Alias: `GET /history/course_quiz_result/:quiz_id/:customer_id`
  * Alias: `GET /table/course_quiz_result_history/:quiz_id/:customer_id`
* **URL Parameters**:
  * `quiz_id` *(Integer, required)*
  * `customer_id` *(Integer, required)*

#### Contoh Request:
```http
GET /history/course_quiz_results/15/101
Authorization: Bearer eyJhbGciOi...
```

#### Contoh Response Sukses (`200 OK`):
```json
{
  "data": [
    {
      "result_id": 89,
      "quiz_id": 15,
      "quiz_title": "Kuis Fundamental Pemrograman Web",
      "customer_id": 101,
      "course_id": 10,
      "score": 100,
      "correct_count": 2,
      "total_questions": 2,
      "is_passed": "yes",
      "attempt": 2,
      "passing_score": 75,
      "created_at": "2026-11-04T10:15:30.000Z"
    },
    {
      "result_id": 78,
      "quiz_id": 15,
      "quiz_title": "Kuis Fundamental Pemrograman Web",
      "customer_id": 101,
      "course_id": 10,
      "score": 50,
      "correct_count": 1,
      "total_questions": 2,
      "is_passed": "no",
      "attempt": 1,
      "passing_score": 75,
      "created_at": "2026-11-04T09:00:12.000Z"
    }
  ]
}
```

---

### 4.6. Katalog Seluruh Hasil Kuis Milik Siswa (All Results by Customer)

Mengambil daftar seluruh kuis yang pernah diselesaikan siswa pada kursus tertentu atau seluruh kursus LMS.

* **Method**: `GET`
* **Path**:
  * `GET /list/course_quiz_results/:customer_id` (Seluruh kursus)
  * `GET /list/course_quiz_results/:course_id/:customer_id` (Spesifik kursus tertentu)
* **Query Parameters (Opsional)**:
  * `course_id` *(Integer)*: Filter kuis pada ID kursus tertentu jika menggunakan path single-parameter.

#### Contoh Request:
```http
GET /list/course_quiz_results/10/101
Authorization: Bearer eyJhbGciOi...
```

#### Contoh Response Sukses (`200 OK`):
```json
{
  "data": [
    {
      "result_id": 89,
      "quiz_id": 15,
      "quiz_title": "Kuis Fundamental Pemrograman Web",
      "customer_id": 101,
      "course_id": 10,
      "course_title": "Fullstack Web Developer",
      "score": 100,
      "correct_count": 2,
      "total_questions": 2,
      "is_passed": "yes",
      "attempt": 2,
      "passing_score": 75,
      "created_at": "2026-11-04T10:15:30.000Z"
    }
  ]
}
```

---

## 5. Panduan Alur Integrasi Frontend (UI/UX)

```mermaid
flowchart TD
    A["Siswa Submit Kuis<br/>POST /submit/course_quiz"] --> B["Dapat respon:<br/>{ result_id: 89, score: 100, is_passed: 'yes' }"]
    B --> C["Tampilkan Modal Skor Ringkas<br/>(Nilai, Status Lulus, Jumlah Benar)"]
    C --> D{"User klik aksi?"}
    D -- "Lihat Pembahasan" --> E["Panggil API Review:<br/>GET /detail/course_quiz_result_by_id/89"]
    D -- "Lihat Riwayat Percobaan" --> F["Panggil API Riwayat:<br/>GET /history/course_quiz_results/:quiz_id/:customer_id"]
    D -- "Ulangi Kuis" --> G["Mulai pengerjaan attempt baru"]
    E --> H["Render Butir Soal:<br/>- Opsi yang dipilih murid (user_answer)<br/>- Kunci jawaban (correct_answer)<br/>- Badge Benar / Salah (is_correct)"]
```

### 5.1. Contoh Implementasi Fetching di Frontend (JavaScript / React / Vue)

```javascript
// Service untuk mengambil detail review hasil kuis
export async function getQuizReview(resultId, token) {
  const response = await fetch(`https://api.ngodingai.com/detail/course_quiz_result_by_id/${resultId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error('Gagal memuat hasil kuis');
  }

  const json = await response.json();
  return json.data; // Objek hasil lengkap beserta array 'questions'
}
```

### 5.2. Penanganan Status Warna & Badge pada UI

Saat merender butir soal di array `questions`:
* **Jawaban Murid Benar** (`is_correct === true`):
  * Tampilkan background opsi hijau lembut (`bg-green-50 border-green-500`).
  * Tambahkan icon centang (✓) dan badge `+100 Poin`.
* **Jawaban Murid Salah** (`is_correct === false`):
  * Opsi yang dipilih siswa: Background merah (`bg-red-50 border-red-500`) dengan icon silang (✗).
  * Opsi kunci jawaban yang benar: Highlight hijau (`border-green-600 font-semibold`) sebagai petunjuk koreksi.
* **Tidak Dijawab** (`is_answered === false`):
  * Beri label `Tidak Dijawab` dan beri highlight pada kunci jawaban yang benar.

---

## 6. Penanganan Error (Error Codes & Responses)

| HTTP Status | Kondisi | Contoh Pesan Error |
|:---:|---|---|
| `401 Unauthorized` | Token Bearer tidak dikirim atau sudah kedaluwarsa | `{"message": "Unauthorized"}` |
| `404 Not Found` | Data hasil kuis tidak ditemukan atau telah dihapus | `{"message": "Result not found"}` |
| `500 Internal Server Error` | Kesalahan internal server / koneksi database MySQL | `{"message": "Internal Server Error"}` |

---

*Dokumen ini dibuat otomatis sebagai spesifikasi resmi NgodingAI LMS API.*
