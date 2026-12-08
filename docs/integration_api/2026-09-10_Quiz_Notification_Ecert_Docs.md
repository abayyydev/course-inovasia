# Dokumentasi Integrasi Frontend - LMS API
**Tanggal Update**: 10 September 2026
**Modul**: Course Quiz, Course Notification, & E-Certificate

Dokumen ini mencakup *endpoint*, metode, *request body*, dan *output response* dari API terbaru untuk memudahkan integrasi oleh tim Frontend. 

Semua API membutuhkan **Authorization Header**:
`Authorization: Bearer <AUTH_TOKEN>`

---

## 1. Modul Course Quiz

### 1.1. Add Course Quiz
- **Method**: `POST`
- **Endpoint**: `/add/course_quiz`
- **Deskripsi**: Menambahkan kuis baru untuk sebuah course.
- **Request Body (JSON)**:
```json
{
  "owner_id": 1,
  "course_id": 1,
  "section_id": null, 
  "title": "Kuis Tengah Semester",
  "description": "Kerjakan dengan jujur",
  "passing_score": 75,
  "time_limit": 30
}
```
- **Response**:
```json
{
  "success": true,
  "quiz_id": 10
}
```

### 1.2. Add Quiz Question
- **Method**: `POST`
- **Endpoint**: `/add/course_quiz_question`
- **Deskripsi**: Menambahkan pertanyaan ke dalam kuis yang sudah ada.
- **Request Body (JSON)**:
```json
{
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
```
- **Response**:
```json
{
  "success": true,
  "question_id": 25
}
```

### 1.3. Submit Course Quiz
- **Method**: `POST`
- **Endpoint**: `/submit/course_quiz`
- **Deskripsi**: Menyimpan jawaban user, menghitung skor, dan mengirim auto-notifikasi jika lulus.
- **Request Body (JSON)**:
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
- **Response**:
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

### 1.4. Update Course Quiz
- **Method**: `PUT`
- **Endpoint**: `/update/course_quiz/:quiz_id`
- **Request Body (JSON)**:
```json
{
  "title": "Kuis Tengah Semester (Updated)",
  "passing_score": 80
}
```
- **Response**:
```json
{
  "success": true,
  "message": "Quiz updated"
}
```

### 1.5. Delete Course Quiz
- **Method**: `PUT`
- **Endpoint**: `/delete/course_quiz/:quiz_id`
- **Response**:
```json
{
  "success": true,
  "message": "Quiz deleted"
}
```

### 1.6. Get Quizzes List
- **Method**: `GET`
- **Endpoint**: `/table/course_quiz/:course_id/:current_page?search=keyword`
- **Response**:
```json
{
  "tableData": [
    {
      "quiz_id": 10,
      "title": "Kuis Tengah Semester",
      "passing_score": 80,
      "time_limit": 30
    }
  ],
  "totalRecords": 1,
  "totalPages": 1,
  "currentPage": 1
}
```

### 1.7. Get Quiz Detail & Questions
- **Method**: `GET`
- **Endpoint**: `/detail/course_quiz/:quiz_id`
- **Deskripsi**: Mengambil detail informasi kuis (judul, passing score, limit waktu, sesi materi) beserta seluruh daftar butir pertanyaan pilihan ganda dan kunci jawaban yang telah dibuat.
- **URL Parameter**:
  - `quiz_id` (integer): ID kuis (contoh: `/detail/course_quiz/5`).
- **Response**:
```json
{
  "data": {
    "quiz": {
      "quiz_id": 5,
      "owner_id": 1,
      "course_id": 1,
      "section_id": 1,
      "title": "Vibe Coding Quiz",
      "description": "Deskripsi kuis",
      "passing_score": 75,
      "time_limit": 30,
      "deleted": "no",
      "created_at": "2026-09-21T07:47:14.000Z",
      "updated_at": "2026-09-21T07:47:14.000Z"
    },
    "questions": [
      {
        "question_id": 5,
        "question_text": "Pertanyaan #1",
        "option_a": "Pilihan A",
        "option_b": "Pilihan B",
        "option_c": "Pilihan C",
        "option_d": "Pilihan D",
        "correct_answer": "a",
        "order_index": 1
      },
      {
        "question_id": 6,
        "question_text": "Pertanyaan #2",
        "option_a": "Pilihan A2",
        "option_b": "Pilihan B2",
        "option_c": "Pilihan C2",
        "option_d": "Pilihan D",
        "correct_answer": "d",
        "order_index": 2
      }
    ]
  }
}
```

---

## 2. Modul Course Notification

### 2.1. Get Notifications List
- **Method**: `GET`
- **Endpoint**: `/list/notifications/:customer_id`
- **Deskripsi**: Mengambil daftar seluruh notifikasi milik customer.
- **Response**:
```json
{
  "listData": [
    {
      "notif_id": 12,
      "title": "Selamat! Anda Lulus Quiz",
      "message": "Anda telah lulus quiz dengan skor 100.",
      "type": "quiz",
      "source": "Quiz",
      "is_read": "no",
      "created_at": "2026-09-10T10:00:00.000Z"
    }
  ]
}
```

### 2.2. Count Unread Notifications
- **Method**: `GET`
- **Endpoint**: `/count/notifications/:customer_id`
- **Response**:
```json
{
  "unread_count": 3
}
```

### 2.3. Mark Notification as Read
- **Method**: `PUT`
- **Endpoint**: `/read/notification/:notif_id`
- **Response**:
```json
{
  "success": true,
  "message": "Notification marked as read"
}
```

### 2.4. Mark All as Read
- **Method**: `PUT`
- **Endpoint**: `/read/notifications/all/:customer_id`
- **Response**:
```json
{
  "success": true,
  "message": "All notifications marked as read"
}
```

### 2.5. Delete Notification
- **Method**: `PUT`
- **Endpoint**: `/delete/notification/:notif_id`
- **Response**:
```json
{
  "success": true,
  "message": "Notification deleted"
}
```

---

## 3. Modul E-Certificate (Update 23 September 2026)

### 3.1. Get List Course Certificate (Tampilan Awal)
- **Method**: `GET`
- **Endpoint**: `/list/course_certificate/:customer_id`
- **Deskripsi**: Menampilkan seluruh daftar sertifikat dari kursus yang telah diikuti oleh siswa pada tampilan awal tab sertifikat.
- **Header**:
  - `Authorization: Bearer <AUTH_TOKEN>`
- **URL Parameter**:
  - `customer_id` (integer): ID unik siswa/customer.
- **Sample Response**:
```json
{
  "listData": [
    {
      "course_id": 18,
      "course": "In House Training: Backend System Development with AI Advance",
      "course_title": "In House Training: Backend System Development with AI Advance",
      "full_name": "Andita Urban",
      "achievement": "for successfully completing the “Backend System Development with AI Advance” workshop and demonstrating practical understanding of modern backend development, REST API architecture, authentication & security, database integration, and AI-assisted software development.",
      "issued": "19 August 2026",
      "course_url": "https://ngodingai.inovasia.co.id",
      "certificate_status": "issued",
      "status_message": "Sertifikat tersedia"
    }
  ]
}
```
*Keterangan Field*:
- `course`: Judul / nama pelatihan kursus utama yang ditampilkan pada kartu sertifikat (dengan fallback ke `course_title`).
*Catatan `certificate_status`*: 
- `issued` (Sertifikat tersedia dan siap ditampilkan/diunduh)
- `pending_review` (Tugas praktik akhir sedang dalam peninjauan mentor)
- `no_assignment` (Belum mengunggah tugas akhir kelas)

---

### 3.2. Get Detail Course Certificate (Halaman Rinci / Cetak)
- **Method**: `GET`
- **Endpoint**: `/detail/course_certificate/:course_id/:customer_id`
- **Deskripsi**: Mengambil data lengkap sertifikat per kelas untuk dirender pada kanvas sertifikat resmi resolusi tinggi dan diekspor ke PDF, termasuk link tanda tangan instruktur.
- **Header**:
  - `Authorization: Bearer <AUTH_TOKEN>`
- **URL Parameter**:
  - `course_id` (integer): ID kelas/kursus.
  - `customer_id` (integer): ID unik siswa/customer.
- **Sample Response**:
```json
{
  "detail": {
    "success": true,
    "data": {
      "customer_id": 32455,
      "full_name": "Andita Urban",
      "achievement": "for successfully completing the “Backend System Development with AI Advance” workshop and demonstrating practical understanding of modern backend development, REST API architecture, authentication & security, database integration, and AI-assisted software development.",
      "issued": "19 August 2026",
      "instructor_name": "Andita Urban",
      "instructor_sign": "https://prod.katib.cloud/photo/user_ttd/ttd-andita.png",
      "course_url": "https://ngodingai.inovasia.co.id"
    }
  }
}
```

> [!NOTE]
> **Spesifikasi Rendering Tanda Tangan Canvas:** Properti `instructor_sign` diproses secara otomatis via client-side smart bounding-box trimmer (`lib/signature.ts`). Apapun variasi gambar input dari instruktur (kanvas 1:1, margin transparan luas, atau scan kertas solid), sistem otomatis memangkas ke goresan tinta aktif murni dan merendernya dalam container `h-20 w-52` dengan `object-contain object-bottom` serta baseline penanda nama `w-56 border-t pt-1.5`. Hal ini menjamin tanda tangan selalu berlabuh presisi dan proporsional di atas nama instruktur.

---

### 3.3. Get Detail Sales Course Certificate (Legacy / Backward Compatibility)
- **Method**: `GET`
- **Endpoint**: `/detail/sales_course_certificate/:course_id/:customer_id`
- **Deskripsi**: Endpoint legacy untuk verifikasi sertifikat berbasis penjualan kelas. Format mengembalikan array `listData`.
- **Response**:
```json
{
  "listData": [
    {
      "customer_id": 101,
      "full_name": "Budi Santoso",
      "achievement": "Web Developer",
      "issued": "10 September 2026",
      "course_url": "https://example.com/course",
      "certificate_status": "issued",
      "status_message": "Sertifikat tersedia"
    }
  ]
}
```

---

## 4. Logika Notifikasi Tambahan (Auto-Broadcast)
- **Saat Course Dibuat (Status Draft)**: Sistem otomatis mengirimkan notifikasi kepada instruktur/pembuat course tersebut (dengan `source`: `"Input Course"`).
- **Saat Course Diubah Status Menjadi Publish**: Sistem otomatis mengirimkan notifikasi *broadcast* ke seluruh *customer* di database (dengan `source`: `"Course Publish"`) dan kepada instruktur pembuatnya.

---
*Dokumen ini akan terus diperbarui secara otomatis setiap ada penambahan atau modifikasi API di masa mendatang.*
