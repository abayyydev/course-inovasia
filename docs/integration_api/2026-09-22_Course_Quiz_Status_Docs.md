# Dokumentasi Integrasi Frontend - LMS API (Update)
**Tanggal Update**: 22 September 2026  
**Modul**: Course Quiz & Course Curriculum  

Dokumen ini mencakup pembaruan API per tanggal 22 September 2026, yang meliputi penambahan kolom `status` pada kuis, endpoint update status kuis, pengelolaan (update/delete) soal kuis, penyertaan nama section pada kuis, serta endpoint pengambilan daftar section berdasarkan `course_id`.

Semua API membutuhkan **Authorization Header**:
```http
Authorization: Bearer <AUTH_TOKEN>
```

---

## 1. Modul Course Quiz

### 1.1. Perubahan Skema Database
Kolom baru ditambahkan pada tabel `course_quiz`:
- **Nama Kolom**: `status`
- **Tipe Data**: `ENUM('draft', 'publish', 'published')`
- **Default**: `'draft'`
- **Pilihan Nilai**: `'draft'` atau `'publish'`

---

### 1.2. Update Status Course Quiz
Endpoint khusus untuk memperbarui status publikasi kuis antara `draft` dan `publish`.

- **Method**: `PUT`
- **Endpoint**: `/update/course_quiz/status/:quiz_id`  
  *(Didukung juga alias: `/update/course_quiz_status/:quiz_id`)*
- **Header**:
  ```http
  Authorization: Bearer <AUTH_TOKEN>
  Content-Type: application/json
  ```
- **URL Parameters**:
  - `quiz_id` (Number/Integer): ID kuis yang ingin diupdate statusnya.

#### Request Body (JSON):
```json
{
  "status": "publish"
}
```
*Atau untuk mengubah kembali ke draft:*
```json
{
  "status": "draft"
}
```

#### Response Success (200 OK):
```json
{
  "success": true,
  "message": "Status quiz berhasil diperbarui menjadi publish."
}
```

#### Response Error:
- **Status tidak valid (400 Bad Request)**:
```json
{
  "message": "Status tidak valid. Gunakan 'draft' atau 'publish'."
}
```
- **Kuis tidak ditemukan (404 Not Found)**:
```json
{
  "success": false,
  "message": "Quiz not found"
}
```

---

### 1.3. Add Course Quiz (Dukungan Status)
- **Method**: `POST`
- **Endpoint**: `/add/course_quiz`
- **Deskripsi**: Menambahkan kuis baru untuk sebuah course. Kini mendukung field opsional `status` (default: `'draft'`).
- **Request Body (JSON)**:
```json
{
  "owner_id": 1,
  "course_id": 1,
  "section_id": 2, 
  "title": "Kuis Pemrograman Web",
  "description": "Kuis pengujian modul 1",
  "passing_score": 75,
  "time_limit": 30,
  "status": "draft"
}
```
- **Response**:
```json
{
  "success": true,
  "quiz_id": 10
}
```

---

### 1.4. Update Soal Kuis (Quiz Question)
- **Method**: `PUT`
- **Endpoint**: `/update/course_quiz_question/:question_id`  
  *(Alias didukung: `/update/course_quiz/question/:question_id`)*
- **Deskripsi**: Mengupdate teks pertanyaan, pilihan jawaban, kunci jawaban, atau urutan soal.
- **Request Body (JSON)** (Kirim field yang ingin diperbarui):
```json
{
  "question_text": "Apa warna langit di siang hari cerah?",
  "option_a": "Merah",
  "option_b": "Kuning",
  "option_c": "Biru Terang",
  "option_d": "Hijau",
  "correct_answer": "c",
  "order_index": 1
}
```
- **Response**:
```json
{
  "success": true,
  "message": "Question updated"
}
```

---

### 1.5. Delete Soal Kuis (Soft Delete)
- **Method**: `PUT` atau `DELETE`
- **Endpoint**: 
  - `PUT /delete/course_quiz_question/:question_id`
  - `DELETE /delete/course_quiz_question/:question_id`
  *(Alias didukung: `/delete/course_quiz/question/:question_id` dan `DELETE /course_quiz_question/:question_id`)*
- **Deskripsi**: Melakukan soft-delete soal kuis (`deleted = 'yes'`).
- **Response**:
```json
{
  "success": true,
  "message": "Question deleted"
}
```

---

### 1.6. Detail Soal Kuis
- **Method**: `GET`
- **Endpoint**: `/detail/course_quiz_question/:question_id`  
  *(Alias didukung: `/detail/course_quiz/question/:question_id`)*
- **Deskripsi**: Mengambil data detail satu pertanyaan kuis berdasarkan `question_id`.
- **Response**:
```json
{
  "data": {
    "question_id": 25,
    "quiz_id": 10,
    "owner_id": 1,
    "question_text": "Apa warna langit?",
    "option_a": "Merah",
    "option_b": "Kuning",
    "option_c": "Biru",
    "option_d": "Hijau",
    "correct_answer": "c",
    "order_index": 1
  }
}
```

---

### 1.7. Get Quizzes List Table (Admin / Instructor View)
- **Method**: `GET`
- **Endpoint**: `/table/course_quiz/:course_id/:current_page?search=keyword`
- **Deskripsi**: Mengambil daftar kuis dengan pagination dan pencarian. Sudah di-join dengan tabel `course_sections` untuk menampilkan `section_name` serta menyertakan `status` kuis.
- **Response**:
```json
{
  "tableData": [
    {
      "quiz_id": 10,
      "title": "Kuis Tengah Semester",
      "description": "Kerjakan dengan jujur",
      "passing_score": 80,
      "time_limit": 30,
      "status": "publish",
      "section_id": 1,
      "section_name": "development tools preparation"
    }
  ],
  "totalRecords": 1,
  "totalPages": 1,
  "currentPage": 1
}
```

---

### 1.8. Get Quiz List with Status (Customer / Student View)
- **Method**: `GET`
- **Endpoint**: `/list/course_quiz/:course_id/:customer_id`
- **Deskripsi**: Mengambil daftar kuis per course untuk customer tertentu beserta riwayat pengerjaan, skor tertinggi, status kelulusan, `section_name`, dan `status` kuis.
- **Response**:
```json
{
  "listData": [
    {
      "quiz_id": 10,
      "title": "Kuis Tengah Semester",
      "description": "Kerjakan dengan jujur",
      "passing_score": 80,
      "time_limit": 30,
      "status": "publish",
      "section_id": 1,
      "section_name": "development tools preparation",
      "highest_score": 100,
      "attempts": 1,
      "is_passed": 1
    }
  ]
}
```

---

## 2. Modul Course Curriculum

### 2.1. Get List Sections by Course
- **Method**: `GET`
- **Endpoint**: `/list/course_sections/:course_id`
- **Deskripsi**: Mengambil daftar seluruh nama-nama dan data section dari tabel `course_sections` berdasarkan `course_id`.
- **Response**:
```json
{
  "listData": [
    {
      "section_id": 1,
      "owner_id": 4409,
      "course_id": 1,
      "title": "development tools preparation",
      "order_index": 1
    },
    {
      "section_id": 2,
      "owner_id": 4409,
      "course_id": 1,
      "title": "Dasar Pemrograman",
      "order_index": 2
    }
  ]
}
```

---

## 3. Modul E-Certificate

### 3.1. Get List Sertifikat by Customer ID
- **Method**: `GET`
- **Endpoint**: `/list/course_certificates/:customer_id`  
  *(Alias didukung: `/list/course_certificate/:customer_id`)*
- **Deskripsi**: Mengambil seluruh sertifikat kursus yang dimiliki oleh customer berdasarkan `customer_id`. Output berupa array of objects dalam format `listData`.
- **Response**:
```json
{
  "listData": [
    {
      "course_id": 1,
      "course_title": "Fullstack Web Developer",
      "customer_id": 101,
      "full_name": "Budi Santoso",
      "achievement": "Web Developer",
      "issued": "22 September 2026",
      "instructor_name": "John Doe",
      "instructor_sign": "http://localhost:3000/photo/user_ttd/ttd.png",
      "course_url": "https://example.com/course",
      "certificate_status": "issued",
      "status_message": "Sertifikat tersedia"
    }
  ]
}
```
*Catatan status sertifikat:*
- `issued`: Sertifikat tersedia dan dapat diunduh (tugas sudah direview instruktur).
- `no_assignment`: Pengguna belum mengunggah hasil tugas/assignment pada kursus tersebut.
- `pending_review`: Tugas telah dikumpulkan namun masih dalam tahap peninjauan oleh instruktur.

### 3.2. Get Detail Course Certificate
- **Method**: `GET`
- **Endpoint**: `/detail/course_certificate/:course_id/:customer_id`
- **Deskripsi**: Mengambil detail sertifikat untuk kursus tertentu milik customer.
- **Response Success (200 OK)**:
```json
{
  "detail": {
    "success": true,
    "data": {
      "customer_id": 101,
      "full_name": "Budi Santoso",
      "achievement": "Web Developer",
      "issued": "22 September 2026",
      "instructor_name": "John Doe",
      "instructor_sign": "http://localhost:3000/photo/user_ttd/ttd.png",
      "course_url": "https://example.com/course"
    }
  }
}
```
- **Response Pending / No Assignment**:
```json
{
  "detail": {
    "success": false,
    "message": "Tunggu sebentar lagi ya, hasil belajar Anda sedang ditinjau oleh mentor."
  }
}
```

