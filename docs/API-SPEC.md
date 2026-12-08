# API SPECIFICATION & BACKEND INTEGRATION CONTRACT
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Document Version:** 1.0.0  
**Status:** Approved / Source of Truth (SOT)  
**Author:** System Analyst & Backend Liaison  
**Environment:** Next.js BFF (Backend For Frontend) & Katib Cloud Upstream Engine

---

## 1. Architectural Architecture & Auth Strategy

Aplikasi NgodingAI LMS mengadopsi pola **Backend For Frontend (BFF)** menggunakan Next.js App Router API Routes. Klien browser tidak menembak seluruh API sensitif secara langsung ke Katib Cloud, melainkan melalui lapisan Proxy internal (`/app/api/*`).

### Variabel Lingkungan Kunci (Environment Variables)
```env
NEXT_PUBLIC_API_BASE_URL=https://dev.katib.cloud
NEXT_PUBLIC_OWNER_ID=4409
NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Standar Autentikasi:
- **Client to BFF Proxy:** Membawa cookie sesi (`auth_session`, `token`) atau parameter ID pelanggan (`customerId`).
- **BFF Proxy to Upstream Engine:** Menginjeksi header `Authorization: Bearer ${process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN}` secara aman tanpa membocorkan kunci ke publik.

---

## 2. Next.js API Routes (BFF Proxy Endpoints)

---

### 2.1 Modul Penugasan (Assignments)

#### 2.1.1 Submit Penugasan Baru (Add Assignment)
- **Endpoint:** `POST /api/assignments/crud`
- **Tujuan:** Menerima pengumpulan tugas dari siswa, melakukan sanitasi 8 kolom ketat, dan meneruskan ke backend Katib.
- **Request Headers:**
  ```http
  Content-Type: application/json
  ```
- **Request Body Contract:**
  ```json
  {
    "owner_id": 49,
    "course_id": 1,
    "customer_id": 1024,
    "date": "2026-09-18",
    "project_title": "Aplikasi E-Commerce Next.js",
    "git_repo_url": "https://github.com/username/project",
    "deployment_url": "https://myproject.vercel.app",
    "description": "Telah mengimplementasikan seluruh fitur CRUD dan otentikasi."
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Assignment berhasil disimpan",
    "data": { "id": 884 }
  }
  ```
- **Error Response (400 / 500 / 504):**
  ```json
  {
    "error": "Judul Proyek dan Deskripsi wajib diisi!"
  }
  ```

#### 2.1.2 Update Penugasan & Soft Delete
- **Endpoint:** `PUT /api/assignments/crud?id={assignmentId}`
- **Tujuan:** Memperbarui data tugas yang sudah dikumpul ATAU melakukan soft-delete dengan mengubah visibilitas.
- **Query Params:** `id` (Number, ID tugas).
- **Request Body (Mode Update):**
  ```json
  {
    "owner_id": 49,
    "course_id": 1,
    "customer_id": 1024,
    "date": "2026-09-18",
    "project_title": "Aplikasi E-Commerce V2",
    "git_repo_url": "https://github.com/username/project-v2",
    "deployment_url": "https://myproject-v2.vercel.app",
    "description": "Pembaruan styling dan integrasi payment gateway."
  }
  ```
- **Request Body (Mode Soft-Delete):**
  ```json
  {
    "visibility": "no"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Data berhasil diperbarui"
  }
  ```

#### 2.1.3 Ambil Tabel Riwayat Penugasan
- **Endpoint:** `GET /api/assignments/get-table`
- **Query Params:**
  - `customerId` (Required, string/number)
  - `courseId` (Optional, string/number)
  - `page` (Optional, default: 1)
  - `search` (Optional, keyword pencarian)
- **Fitur Khusus:** Disertai *3x retry backoff* dan *client-side filter* spesifik per kelas.
- **Response (200 OK):**
  ```json
  {
    "tableData": [
      {
        "id": 884,
        "course_id": 1,
        "customer_id": 1024,
        "date": "2026-09-18",
        "project_title": "Aplikasi E-Commerce Next.js",
        "git_repo_url": "https://github.com/username/project",
        "deployment_url": "https://myproject.vercel.app",
        "description": "Telah mengimplementasikan seluruh fitur CRUD.",
        "grade": 95,
        "status": "graded"
      }
    ],
    "totalRecords": 1,
    "totalPages": 1,
    "currentPage": 1
  }
  ```

---

### 2.2 Modul Classroom & Video

#### 2.2.1 Ambil Daftar Video Pembelajaran
- **Endpoint:** `GET /api/course-video/list`
- **Query Params:**
  - `courseId` (Required, ID kelas)
  - `customerId` (Required, ID pelanggan)
- **Fitur Khusus:** Pelindung *Timeout 8 Detik* via AbortController untuk menepis error `ECONNRESET`.
- **Response (200 OK):**
  ```json
  {
    "listData": [
      {
        "module_id": 1,
        "module_title": "Pengenalan Prompt Engineering",
        "videos": [
          {
            "id": "vid-101",
            "title": "Dasar-Dasar LLM",
            "url": "https://www.youtube.com/embed/dQw4w9WgXcQ",
            "duration": "14:20",
            "type": "youtube"
          }
        ]
      }
    ]
  }
  ```

---

### 2.3 Modul Sertifikat Digital

#### 2.3.1 Verifikasi Kelayakan & Detail Sertifikat
- **Endpoint:** `GET /api/certificate`
- **Query Params:**
  - `courseId` (Required)
  - `customerId` (Required)
 raid-**Response (200 OK):**
  ```json
  {
    "data": {
      "certificate_no": "CERT/NGODINGAI/2026/09/0042",
      "student_name": "Budi Santoso",
      "course_title": "Fullstack AI Web Development",
      "issue_date": "18 September 2026",
      "instructor_name": "Andita Urban",
      "instructor_signature_url": "/images/signatures/andita-sig.png"
    }
  }
  ```

---

### 2.4 Modul Profil & Wilayah

#### 2.4.1 Ambil Rincian Profil Siswa
- **Endpoint:** `GET /api/profile/get-detail?id={customerId}`
- **Response (200 OK):**
  ```json
  {
    "detail": {
      "id": 1024,
      "nama": "Budi Santoso",
      "email": "budi@example.com",
      "telepon": "081234567890",
      "foto": "customer_1024.jpg",
      "bio": "Enthusiastic Learner",
      "pekerjaan": "Frontend Engineer",
      "institusi": "PT Inovasi Teknologi",
      "kota": "Jakarta Selatan"
    }
  }
  ```

#### 2.4.2 Update Data Profil
- **Endpoint:** `PUT /api/profile/update` atau `POST /api/profile/update`
- **Request Body:**
  ```json
  {
    "customer_id": 1024,
    "nama": "Budi Santoso",
    "email": "budi@example.com",
    "bio": "Enthusiastic AI Learner",
    "pekerjaan": "Software Engineer",
    "institusi": "Tech Corp",
    "kota": "Bandung"
  }
  ```

#### 2.4.3 Unggah Foto Profil (Multipart)
- **Endpoint:** `POST /api/profile/upload-photo?id={customerId}`
- **Content-Type:** `multipart/form-data`
- **Form Fields:** `file` (Binary Image, max 2MB).
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "photo_url": "https://dev.katib.cloud/photo/customer/avatar_1024.jpg"
  }
  ```

#### 2.4.4 Autocomplete Wilayah Indonesia
- **Endpoint:** `GET /api/region?keyword={searchQuery}`
- **Response (200 OK):**
  ```json
  [
    { "id": 3171, "name": "KOTA JAKARTA SELATAN" },
    { "id": 3172, "name": "KOTA JAKARTA TIMUR" }
  ]
  ```

#### 2.4.5 Image Proxy (CORS-Bypass)
- **Endpoint:** `GET /api/proxy-image?url={encodedRemoteUrl}`
- **Tujuan:** Mengalirkan gambar thumbnail dan avatar pihak ketiga dengan header `Cache-Control: public, max-age=86400` untuk menghindari blokade hotlink dan CORS.

---

## 3. Upstream Endpoints Reference (Direct Katib Cloud)

| No | Modul | HTTP Method & Upstream URL | Kegunaan |
| :--- | :--- | :--- | :--- |
| 1 | Auth | `GET /customer_login/{ownerId}/{phone}` | Kirim kode OTP ke WhatsApp user |
| 2 | Auth | `POST /otp/customer_login` | Validasi kode OTP dan ambil kredensial |
| 3 | Kursus | `GET /table/course_level/{ownerId}/1` | Daftar level pembelajaran (Pemula/Menengah/Mahir) |
| 4 | Kursus | `GET /detail/course/{id}` | Informasi detail silabus dan pengajar |
| 5 | Tugas | `POST /add/course_assignment` | Penyimpanan tugas ke basis data Katib |
| 6 | Tugas | `PUT /update/course_assignment/{id}` | Perubahan data pengumpulan tugas |
| 7 | Tugas | `PUT /delete/course_assignment/{id}` | Soft-delete penugasan siswa |
| 8 | Video | `GET /list/course_video/{courseId}/{customerId}` | Pengambilan daftar playlist video kelas |
| 9 | Sertifikat | `GET /detail/sales_course_certificate/{courseId}/{customerId}` | Data penerbitan sertifikat digital |
| 10 | Profil | `GET /detail/customer/{id}` | Profil lengkap akun pelanggan |
| 11 | Profil | `PUT /update/customer/{id}` | Update biodata dan pekerjaan/institusi |
| 12 | Profil | `PUT /update/customer_photo/{id}` | Simpan berkas foto avatar |
| 13 | Wilayah | `GET /table/region/{ownerId}/1?search={query}` | Database wilayah resmi dari Katib |

---

## 4. Format Respons Standar & Error Handling

Semua respons API diatur untuk memberikan umpan balik terstruktur:

```typescript
// Kontrak Standar Sukses
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

// Kontrak Standar Gagal
export interface ApiErrorResponse {
  error: string;
  statusCode?: number;
  details?: Record<string, string[]>;
}
```

---

## 5. Aturan Ketahanan & Sinkronisasi Terbaru (27 November 2026)

1. **Auth Proxy (`POST/GET /api/auth`)**:
   - Memprioritaskan `https://prod.katib.cloud` di semua environment (termasuk Vercel preview/dev) karena Owner `4409` dan WhatsApp OTP Gateway terdaftar di cluster production.
   - `GET /api/auth?action=participants` memiliki *graceful fallback* HTTP `200` (`total_student: 350`) agar halaman login tidak pernah melempar `500` saat upstream lambat.
2. **Resiliensi SSR `/course/[id]`**:
   - Menggunakan `React.cache()` untuk mencegah *double-fetch* antara `generateMetadata` dan halaman utama.
   - Menggunakan `Promise.any` paralel ke `prod.katib.cloud` dan `dev.katib.cloud` dengan timeout `7.5s` serta `CourseDetailFallbackShell` di sisi client jika SSR terhambat jaringan/Cloudflare.
3. **Aturan Visibilitas Kurikulum (`lib/curriculum.ts` — `filterAndSortCurriculum`)**:
   - **Pengurutan:** Section & materi selalu diurutkan berdasarkan `order_index ?? Number(id)`.
   - **Section `draft` + Materi `published`:** Section dan seluruh materi di dalamnya **tidak ditampilkan**.
   - **Section `published` + Materi `draft`:** Section **tetap ditampilkan** pada daftar materi (dengan status kosong *"Materi sedang dipersiapkan."*), sedangkan materi `draft` disembunyikan dan tidak dihitung dalam penyebut progres maupun syarat kelulusan/e-sertifikat.
4. **CSP Vercel Preview (`next.config.ts`)**:
   - Mengizinkan `https://vercel.live` pada `script-src`, `connect-src`, `img-src`, dan `frame-src` agar toolbar preview Vercel tidak diblokir browser.
5. **Quiz Proxy & Status (`app/api/course-quiz/route.ts`)**:
   - Menggunakan `resolveQuizBaseUrl(request)` dinamis berbasis host (`inovasia.co.id` → `prod.katib.cloud`, `*.vercel.app`/dev → `dev.katib.cloud`) agar tidak memanggil `localhost:3000` di Vercel.
   - Filter visibilitas kuis menerima status `"publish"` maupun `"published"` (*case-insensitive*) sambil tetap menyembunyikan `"draft"`.
6. **Katalog `in_house_training` & Tanya Admin via WA (`POST /add/sales_ads_wa`)**:
   - Pada katalog `/home`, prioritas tombol CTA adalah: `isEnrolled` (**Mulai Belajar**) → `in_house_training === "yes"` (**Tanya Admin via WA**) → `isFree` (**Ambil Kelas Gratis**) → **Daftar Kelas**.
   - Jika siswa sudah terdaftar (`isEnrolled === true`), tombol tetap **Mulai Belajar** walaupun `in_house_training === "yes"`.
   - Jika belum terdaftar dan `in_house_training === "yes"`, sistem membuka modal input pertanyaan siswa (tanpa form biodata ulang karena data user diambil dari session login), lalu memanggil `POST /add/sales_ads_wa` dan mengarahkan ke WhatsApp Admin.

