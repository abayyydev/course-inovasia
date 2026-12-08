# SPESIFIKASI INTEGRASI & REFERENSI BASE URL PER MODUL
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Dokumen Versi:** 1.2.0  
**Tanggal Pembaruan:** 2026-10-22  
**Kebijakan Lingkungan:**
- **Localhost & Vercel Domain:** Menuju `https://dev.katib.cloud`
- **Production Domain:** Menuju `https://prod.katib.cloud`
- **Standar Pembacaan:** Seluruh pembacaan URL **WAJIB** melalui variabel lingkungan (`process.env.NEXT_PUBLIC_API_BASE_URL`).

---

## 1. Konfigurasi Lingkungan (Environment Matrix)

| Variabel | Lingkungan Dev / Local / Vercel | Lingkungan Production | Keterangan |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | `https://dev.katib.cloud` | `https://prod.katib.cloud` | Base URL upstream Katib Cloud (Wajib via ENV) |
| `NEXT_PUBLIC_API_URL` | `https://dev.katib.cloud` | `https://prod.katib.cloud` | Fallback alias Base URL jika diperlukan |
| `NEXT_PUBLIC_OWNER_ID` | `4409` | `4409` | Identifier tenant LMS |
| `NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN` | Bearer Token Dev | Bearer Token Prod | Service Token BFF proxy ke Katib |

---

## 2. Pemetaan Base URL per Modul

### 2.1 Modul Autentikasi (OTP & Session)
- **Sumber Base URL:** `process.env.NEXT_PUBLIC_API_BASE_URL`
- **Endpoints:**
  - `GET /customer_login/:owner_id/:phone` -> Request OTP WhatsApp
  - `POST /otp/customer_login` -> Verifikasi 6-digit OTP
  - `GET /table/course_customer_alls/:owner_id/1` -> Counter siswa aktif

### 2.2 Modul Katalog & Beranda
- **Sumber Base URL:** `BASE_URL` via `process.env.NEXT_PUBLIC_API_BASE_URL`
- **Endpoints:**
  - `GET /table/course_level/:owner_id/:page` -> Master level kursus
  - `GET /table/all_course/:owner_id/:page?level_id=:id&status=published` -> Daftar kursus
  - `GET /detail/course/:id` -> Metadata detail kursus
  - `GET /thumbnail/course/:filename` -> Aset thumbnail

### 2.3 Modul Penugasan Siswa (Assignments)
- **Client Route (BFF):**
  - `GET /api/assignments/get-table?customerId=:id&page=:page&search=:query&courseId=:courseId`
  - `POST /api/assignments/crud` (Submit tugas 8 kolom)
  - `PUT /api/assignments/crud?id=:id` (Edit / Soft delete)
- **Upstream Target Katib:**
  - `GET ${baseUrl}/table/course_assignment/:customerId/:page`
  - `POST ${baseUrl}/add/course_assignment`
  - `PUT ${baseUrl}/update/course_assignment/:id`

### 2.4 Modul Silabus & Materi (Curriculum & Materials)
- **Sumber Base URL:** `BASE_URL` via `process.env.NEXT_PUBLIC_API_BASE_URL`
- **Endpoints:**
  - `GET /detail/course_curriculum/:slug/:customerId` -> Data silabus & progres
  - `POST /add/course_progress` -> Tambah progres materi
  - `PUT /update/course_progress/:id/:customerId` -> Update status selesai
  - `GET /list/course_roadmap/:slug` -> Roadmap kelas
  - `GET /detail/course_instructor/:userId` -> Profil instruktur

### 2.5 Modul Video & Rekaman Kelas
- **Client Route (BFF):** `GET /api/course-video/list?courseId=:id&customerId=:id`
- **Upstream Target Katib:** `GET ${baseUrl}/list/course_video/:courseId/:customerId`

### 2.6 Modul Kuis Kelas (Course Quiz)
- **Client Route (BFF):**
  - `GET /api/course-quiz?courseId=:id&customerId=:id`
  - `GET /api/course-quiz?action=detail&quizId=:quizId`
  - `POST /api/course-quiz`
- **Upstream Target Katib:**
  - `GET ${baseUrl}/list/course_quiz/:courseId/:customerId`
  - `GET ${baseUrl}/detail/course_quiz/:quizId` (Sanitized)
  - `POST ${baseUrl}/submit/course_quiz`

### 2.7 Modul Notifikasi Siswa
- **Client Route (BFF):**
  - `GET /api/notifications?customerId=:id`
  - `GET /api/notifications?customerId=:id&action=count`
  - `PUT /api/notifications`
  - `DELETE /api/notifications?notifId=:id`
- **Upstream Target Katib:**
  - `GET ${baseUrl}/list/notifications/:customerId`
  - `GET ${baseUrl}/count/notifications/:customerId`
  - `PUT ${baseUrl}/read/notification/:notifId`
  - `PUT ${baseUrl}/read/notifications/all/:customerId`
  - `PUT ${baseUrl}/delete/notification/:notifId`

### 2.8 Modul Profil & Wilayah
- **Client Route (BFF):**
  - `GET /api/profile/get-detail?id=:id`
  - `PUT /api/profile/update`
  - `POST /api/profile/upload-photo?id=:id`
  - `GET /api/region?keyword=:search`
- **Upstream Target Katib:**
  - `GET ${baseUrl}/detail/customer/:id`
  - `PUT ${baseUrl}/update/customer/:id`
  - `PUT ${baseUrl}/update/customer_photo/:id` (Multipart)
  - `GET ${baseUrl}/table/region/:ownerId/1?search=:search`

### 2.9 Modul Sertifikat Kursus
- **Client Route / Direct:** `GET /list/course_certificate/:customerId` & `GET /detail/course_certificate/:courseId/:customerId`
- **Upstream Target Katib:** `${baseUrl}/list/course_certificate/:customerId` dan `${baseUrl}/detail/course_certificate/:courseId/:customerId`

### 2.10 Modul Evaluasi & Testimoni
- **Sumber Base URL:** `BASE_URL` (`lib/api.ts`)
- **Upstream Target Katib:**
  - `GET ${BASE_URL}/list/course_testimoni/:ownerId`
  - `POST ${BASE_URL}/add/course_testimoni`

### 2.11 Modul Proxy Gambar (Image Proxy)
- **Client Route (BFF):** `GET /api/proxy-image?url=:imageUrl`
- **Upstream Target Katib:** Relay gambar dengan auth Bearer token tanpa CORS blocking.
