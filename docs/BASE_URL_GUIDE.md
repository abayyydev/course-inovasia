# DOKUMENTASI PENGGUNAAN BASE URL PER OPERASI & MODUL
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Dokumen Status:** Approved / Source of Truth (SOT)  
**Terakhir Diperbarui:** 27 November 2026  
**Ketentuan Utama:**
1. **Localhost & Domain Vercel (`*.vercel.app`)** menggunakan: `https://dev.katib.cloud` (atau `http://localhost:3000` khusus backend lokal saat development)
2. **Production Domain (`*.inovasia.co.id`)** menggunakan: `https://prod.katib.cloud`
3. **Semua pembacaan URL** melalui helper terpusat [`lib/api.ts`](file:///C:/laragon/www/ngodingai-lms/lib/api.ts) (`getApiBaseUrl()`) dan [`lib/config.ts`](file:///C:/laragon/www/ngodingai-lms/lib/config.ts) dengan prioritas Environment Variable (`process.env.NEXT_PUBLIC_API_BASE_URL`).

---

## 1. Ikhtisar Arsitektur Base URL & Pola Komunikasi

Aplikasi **NgodingAI LMS** menerapkan 2 (dua) tingkat pengalamatan URL (Dual-Tier URL Architecture):

1. **Internal BFF Proxy (`/api/*`)**:
   - Panggilan dari sisi browser / komponen klien menggunakan relative path internal (contoh: `/api/auth`, `/api/assignments/*`, `/api/profile/*`, `/api/notifications`, `/api/course-quiz`, `/api/certificate`, `/api/proxy-image`).
   - Bertujuan untuk mengisolasi token rahasia (`KATIB_SERVICE_TOKEN` / `NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN`), menegakkan validasi sesi & anti-IDOR (seperti di [`lib/assignment-security.ts`](file:///C:/laragon/www/ngodingai-lms/lib/assignment-security.ts)), mengeliminasi isu CORS di browser, menangani toleransi SSL mandiri hanya pada `NODE_ENV === "development"`, serta menerapkan timeout & retry logic.
2. **Upstream Katib Cloud Engine (`NEXT_PUBLIC_API_BASE_URL`)**:
   - Dieksekusi oleh Server BFF Next.js (atau sebagian komponen klien yang mengakses langsung endpoint publik/semi-publik).
   - Mengarahkan request ke engine Katib Cloud sesuai environment yang didefinisikan via ENV:
     - **Local & Vercel Preview:** `https://dev.katib.cloud`
     - **Production:** `https://prod.katib.cloud`

```mermaid
flowchart TD
    Client["Client / Browser (React Hook & Component)"]
    
    subgraph AppServer["Next.js Application Layer"]
        BFF["Internal BFF Proxy (/api/*)\n- Node.js Runtime\n- SSL Bypass & Timeout\n- Service Token Injection"]
        DirectFE["Direct Client Calls\n(Public/Read operations)"]
    end
    
    subgraph UpstreamBackend["Katib Cloud Backend Engine (via ENV)"]
        KatibDev["Local & Vercel Preview:\nhttps://dev.katib.cloud"]
        KatibProd["Production:\nhttps://prod.katib.cloud"]
    end

    Client -->|1. Internal Relative Call| BFF
    Client -.->|Direct Call with Session| DirectFE
    BFF -->|2. Upstream Relay via process.env.NEXT_PUBLIC_API_BASE_URL| UpstreamBackend
    DirectFE -->|Upstream Call via ENV| UpstreamBackend
```

---

## 2. Variabel Lingkungan & Kebijakan Pembacaan ENV

### 2.1 Konfigurasi Environment Variables (`.env` & `.env.example`)

Seluruh pembacaan URL wajib melalui Environment Variable tanpa melakukan hardcode domain di dalam kode logika aplikasi:

| Lingkungan (Environment) | Variabel ENV | Nilai Konfigurasi Target | Keterangan |
| :--- | :--- | :--- | :--- |
| **Local / Development** | `NEXT_PUBLIC_API_BASE_URL` | `https://dev.katib.cloud` | Digunakan saat `localhost` / `127.0.0.1` |
| **Staging / Preview Vercel** | `NEXT_PUBLIC_API_BASE_URL` | `https://dev.katib.cloud` | Digunakan pada domain `*.vercel.app` |
| **Production** | `NEXT_PUBLIC_API_BASE_URL` | `https://prod.katib.cloud` | Digunakan pada domain utama production |
| **Tenant / Owner ID** | `NEXT_PUBLIC_OWNER_ID` | `4409` (Dev & Prod) | Identifier tenant LMS |
| **Server Token (Prioritas)** | `KATIB_SERVICE_TOKEN` | Bearer Token JWT | Token server-only untuk BFF Route (diprioritaskan di Assignment API) |
| **Client/Fallback Token** | `NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN` | Bearer Token JWT | Token fallback untuk BFF & direct client read calls |

### 2.2 Helper Sentralisasi: `lib/api.ts` & `lib/config.ts`

- **`lib/api.ts` (`getApiBaseUrl`)**:
  ```ts
  export const getApiBaseUrl = (): string => {
    const envUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
    if (envUrl && envUrl.includes('katib.cloud')) {
      return envUrl;
    }

    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;
      if (
        hostname.includes('dev.') ||
        hostname.includes('staging.') ||
        hostname.includes('master.') ||
        hostname.includes('vercel.app')
      ) {
        return envUrl || 'https://dev.katib.cloud';
      }
      if (hostname.includes('inovasia.co.id')) {
        return envUrl || 'https://prod.katib.cloud';
      }
      if (
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname.includes('local') ||
        hostname.includes('test')
      ) {
        return envUrl && !envUrl.includes('localhost') ? envUrl : 'https://dev.katib.cloud';
      }
    }

    return envUrl && !envUrl.includes('localhost')
      ? envUrl
      : (process.env.NODE_ENV === 'production' ? 'https://prod.katib.cloud' : 'https://dev.katib.cloud');
  };

  export const API_BASE_URL = getApiBaseUrl();
  export const BASE_URL = API_BASE_URL;
  ```

- **`lib/config.ts` (`getApiBaseUrl`)**:
  Digunakan terutama oleh API Routes (Server BFF) dengan deteksi runtime:
  - Client-side: `localhost`/`127.0.0.1` → `envUrl` atau `http://localhost:3000`; `*.vercel.app` → `https://dev.katib.cloud`; `*.inovasia.co.id` → `https://prod.katib.cloud`.
  - Server-side: membaca `envUrl` (`localhost` / `127.0.0.1` bila ada), atau `http://localhost:3000` saat `NODE_ENV === "development"`, atau fallback `https://dev.katib.cloud`.

---

## 3. Matriks Penggunaan Base URL per Modul & Operasi

Semua modul membaca nilai base URL melalui `process.env.NEXT_PUBLIC_API_BASE_URL` atau via helper [`lib/api.ts`](file:///C:/laragon/www/ngodingai-lms/lib/api.ts):

### 3.1 Modul Autentikasi (OTP & Login Siswa)
- **Komponen / Hook / Proxy:** [`useAuthLogic.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useAuthLogic.ts), [`app/(auth)/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(auth)/page.tsx), [`app/api/auth/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/auth/route.ts)
- **Aturan Prioritas Upstream (Wajib):** Karena Owner `4409` (Inovasia) dan WhatsApp Gateway resmi terdaftar di **`https://prod.katib.cloud`**, proxy `/api/auth` **WAJIB memprioritaskan `https://prod.katib.cloud` terlebih dahulu** (baik di Production maupun Vercel Dev/Preview), dengan `https://dev.katib.cloud` sebagai fallback dan penghapusan `localhost` di serverless. Jika `action=participants` gagal upstream, kembalikan fallback `200` (`total_student: 350`).

| No | Operasi / Aksi | Method | Endpoint Upstream |
| :--- | :--- | :--- | :--- |
| 1 | Request OTP WhatsApp | `GET` | `${baseUrl}/customer_login/${ownerId}/${cleanPhone}` |
| 2 | Verifikasi OTP Login | `POST` | `${baseUrl}/otp/customer_login` |
| 3 | Total Peserta Siswa | `GET` | `${baseUrl}/table/course_customer_alls/${ownerId}/1` |

### 3.2 Modul Beranda, Katalog & My Course
- **Komponen / Halaman:** [`app/(dashboard)/home/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/home/page.tsx), [`app/(dashboard)/my-class/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/my-class/page.tsx), [`components/course/CourseAccessGuard.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/CourseAccessGuard.tsx), [`app/course/[id]/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/course/[id]/page.tsx)
- **Sumber Base URL:** `getApiBaseUrl()` dari [`lib/api.ts`](file:///C:/laragon/www/ngodingai-lms/lib/api.ts)

| No | Operasi / Aksi | Method | Endpoint Upstream / Internal |
| :--- | :--- | :--- | :--- |
| 1 | Sinkronisasi Hak Akses Kelas Siswa | `GET` | `${baseUrl}/list/course_customer/${customerId}?t=${timestamp}` |
| 2 | Master Level Kelas | `GET` | `${baseUrl}/table/course_level/${ownerId}/${page}` |
| 3 | Master Kategori Kelas (Learning Path) | `GET` | `${baseUrl}/table/course_category/${ownerId}/${page}` |
| 4 | Daftar Katalog Kursus | `GET` | `${baseUrl}/table/all_course/${ownerId}/${page}` (+ filter `category_id`, `level_id` & `status=published` di `/home`) |
| 5 | Daftar Kelas Gratis | `POST` | `${baseUrl}/add/course_customer` |
| 6 | Pendaftaran Kelas Berbayar | `POST` | `${baseUrl}/add/sales_ads` |
| 6b | Tanya Admin In-House Training (WA) | `POST` | `${baseUrl}/add/sales_ads_wa` *(hanya untuk kelas `in_house_training: "yes"` yang belum terdaftar `isEnrolled`, diawali input pertanyaan siswa & data profil dari session login)* |
| 7 | Progres Kurikulum di My Course | `GET` | `${baseUrl}/detail/course_curriculum/${courseId}/${customerId}?t=${timestamp}` |
| 8 | Status Kuis di My Course (Proxy) | `GET` | `/api/course-quiz?courseId=${courseId}&customerId=${customerId}&t=${timestamp}` *(resolusi dinamis via `resolveQuizBaseUrl(request)` di [`app/api/course-quiz/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/course-quiz/route.ts), menghindari `localhost` di Vercel)* |
| 9 | Aset Thumbnail & Foto Instruktur | `GET` | `/api/proxy-image?url=${encodeURIComponent(rawUrl)}` |
| 10 | Detail & Metadata SSR | `GET` | `${baseUrl}/detail/course/${courseId}` (`React.cache()` + `Promise.any` cloud-first + client fallback [`CourseDetailFallbackShell.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/CourseDetailFallbackShell.tsx)) |

### 3.3 Modul Penugasan Siswa (Assignments)
- **Komponen / Hook:** [`useAssignments.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useAssignments.ts), [`AssignmentsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/AssignmentsTab.tsx)
- **BFF Routes & Security:** [`app/api/assignments/get-table/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/assignments/get-table/route.ts), [`app/api/assignments/crud/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/assignments/crud/route.ts), [`lib/assignment-security.ts`](file:///C:/laragon/www/ngodingai-lms/lib/assignment-security.ts) *(wajib cookie `auth_session` valid & verifikasi kepemilikan anti-IDOR)*

| No | Operasi / Aksi | Client Endpoint (Relative) | Upstream Target URL (via ENV) | Method |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Riwayat Tugas | `/api/assignments/get-table?customerId={}&page={}&search={}&courseId={}` | `${baseUrl}/table/course_assignment/${session.customerId}/${page}` | `GET` |
| 2 | Submit Tugas Baru | `/api/assignments/crud` | `${baseUrl}/add/course_assignment` | `POST` |
| 3 | Edit Tugas | `/api/assignments/crud?id={assignmentId}` | `${baseUrl}/update/course_assignment/${assignmentId}` | `PUT` |
| 4 | Soft Delete Tugas | `/api/assignments/crud?id={assignmentId}` (`visibility: "no"`) | `${baseUrl}/delete/course_assignment/${assignmentId}` | `PUT` |

### 3.4 Modul Silabus & Materi (Curriculum & Materials)
- **Komponen & Helper:** [`DynamicMaterialsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/DynamicMaterialsTab.tsx), [`DynamicOverviewTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/DynamicOverviewTab.tsx), [`lib/curriculum.ts`](file:///C:/laragon/www/ngodingai-lms/lib/curriculum.ts) (`filterAndSortCurriculum`)
- **Sumber Base URL:** `BASE_URL` via `process.env.NEXT_PUBLIC_API_BASE_URL`
- **Aturan Kurikulum (Defense-in-Depth):**
  1. Urutkan section & materi ascending berdasarkan `order_index` (fallback ID numerik).
  2. **Section `draft`:** Jangan tampilkan section beserta seluruh materi di dalamnya (meskipun materinya `published`).
  3. **Section `published` + Materi `draft`:** Tampilkan section saja pada daftar materi dengan keterangan *"Materi sedang dipersiapkan."*, sedangkan materi `draft` tetap disembunyikan dan tidak dihitung dalam progres/kelulusan.

| No | Operasi / Aksi | Method | Endpoint Upstream |
| :--- | :--- | :--- | :--- |
| 1 | Detail Silabus & Progress | `GET` | `${BASE_URL}/detail/course_curriculum/${courseSlug}/${customerId}` |
| 2 | Tambah Progress Bab | `POST` | `${BASE_URL}/add/course_progress` |
| 3 | Update Progress Bab | `PUT` | `${BASE_URL}/update/course_progress/${currentId}/${customerId}` |
| 4 | Roadmap Kelas | `GET` | `${baseUrl}/list/course_roadmap/${courseSlug}` |
| 5 | Detail Instruktur | `GET` | `${baseUrl}/detail/course_instructor/${instructorUserId}` |

### 3.5 Modul Rekaman Video Kelas
- **Komponen / Hook:** [`useClassroomVideos.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useClassroomVideos.ts)
- **BFF Route:** [`app/api/course-video/list/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/course-video/list/route.ts)

| No | Operasi / Aksi | Client Endpoint (Relative) | Upstream Target URL (via ENV) | Method |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Batch & Rekaman Video | `/api/course-video/list?courseId={}&customerId={}` | `${baseUrl}/list/course_video/${courseId}/${customerId}` | `GET` |

### 3.6 Modul Kuis Kelas & Section (Course Quiz)
- **Komponen / Hook:** [`useStudentQuiz.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useStudentQuiz.ts)
- **BFF Route:** [`app/api/course-quiz/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/course-quiz/route.ts)

| No | Operasi / Aksi | Client Endpoint (Relative) | Upstream Target URL (via ENV) | Method |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Daftar Kuis Siswa | `/api/course-quiz?courseId={}&customerId={}` | `${baseUrl}/list/course_quiz/${courseId}/${customerId}` | `GET` |
| 2 | Detail Soal (Sanitized) | `/api/course-quiz?action=detail&quizId={}` | `${baseUrl}/detail/course_quiz/${quizId}` | `GET` |
| 3 | Submit Lembar Jawaban | `/api/course-quiz` | `${baseUrl}/submit/course_quiz` | `POST` |
| 4 | Riwayat Hasil Kuis | `/api/course-quiz?action=history&quizId={}&customerId={}` / `user-results` | `${baseUrl}/list/course_quiz_results/${courseId}/${customerId}` | `GET` |
| 5 | Draft Jawaban Kuis | `/api/course-quiz?action=draft` | Sinkronisasi draft kuis per siswa | `GET` / `POST` / `DELETE` |

### 3.7 Modul Notifikasi Siswa
- **Komponen / Hook:** [`useNotifications.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useNotifications.ts)
- **BFF Route:** [`app/api/notifications/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/notifications/route.ts)

| No | Operasi / Aksi | Client Endpoint (Relative) | Upstream Target URL (via ENV) | Method |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Daftar Notifikasi | `/api/notifications?customerId={}` | `${baseUrl}/list/notifications/${customerId}` | `GET` |
| 2 | Jumlah Belum Dibaca | `/api/notifications?customerId={}&action=count` | `${baseUrl}/count/notifications/${customerId}` | `GET` |
| 3 | Tandai Dibaca | `/api/notifications` | `${baseUrl}/read/notification/${notifId}` | `PUT` |
| 4 | Tandai Semua Dibaca | `/api/notifications` | `${baseUrl}/read/notifications/all/${customerId}` | `PUT` |
| 5 | Hapus Notifikasi | `/api/notifications?notifId={}` | `${baseUrl}/delete/notification/${notifId}` | `DELETE` / `PUT` |

### 3.8 Modul Profil & Wilayah
- **Komponen / Hook:** [`useProfileLogic.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useProfileLogic.ts)
- **BFF Routes:** [`app/api/profile/*`](file:///C:/laragon/www/ngodingai-lms/app/api/profile/get-detail/route.ts), [`app/api/region/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/region/route.ts)

| No | Operasi / Aksi | Client Endpoint (Relative) | Upstream Target URL (via ENV) | Method |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Detail Profil Siswa | `/api/profile/get-detail?id={customerId}` | `${baseUrl}/detail/customer/${customerId}` | `GET` |
| 2 | Update Biodata Siswa | `/api/profile/update` | `${baseUrl}/update/customer/${customerId}` | `PUT` |
| 3 | Upload Foto Avatar | `/api/profile/upload-photo?id={customerId}` | `${baseUrl}/update/customer_photo/${customerId}` | `PUT` |
| 4 | Autocomplete Wilayah | `/api/region?keyword={keyword}` | `${baseUrl}/table/region/${ownerId}/1?search={keyword}` | `GET` |

### 3.9 Modul E-Sertifikat Kursus
- **Komponen / Hook:** [`useCertificatesTab.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useCertificatesTab.ts), [`app/api/certificate/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/certificate/route.ts)
- **Sumber Base URL:** `process.env.NEXT_PUBLIC_API_BASE_URL`

| No | Operasi / Aksi | Method | Endpoint Upstream |
| :--- | :--- | :--- | :--- |
| 1 | Daftar Sertifikat Siswa | `GET` | `${baseUrl}/list/course_certificate/${customerId}` |
| 2 | Detail Data Sertifikat | `GET` | `${baseUrl}/detail/course_certificate/${courseId}/${customerId}` |

### 3.10 Modul Evaluasi & Testimoni
- **Komponen:** [`EvaluationTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/profile/EvaluationTab.tsx)
- **Sumber Base URL:** `BASE_URL` via [`lib/api.ts`](file:///C:/laragon/www/ngodingai-lms/lib/api.ts)

| No | Operasi / Aksi | Method | Endpoint Upstream |
| :--- | :--- | :--- | :--- |
| 1 | Riwayat Testimoni | `GET` | `${BASE_URL}/list/course_testimoni/${ownerId}` |
| 2 | Submit Ulasan | `POST` | `${BASE_URL}/add/course_testimoni` |

### 3.11 Modul Proxy Gambar (Image Proxy)
- **BFF Route:** [`app/api/proxy-image/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/proxy-image/route.ts)
- **Fungsi:** Mengambil aset gambar upstream menggunakan service token dan mengembalikan binary stream tanpa blokade CORS.
