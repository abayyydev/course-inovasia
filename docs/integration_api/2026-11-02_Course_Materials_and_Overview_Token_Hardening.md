# Dokumentasi Integrasi API: Course Materials and Overview Token Hardening

**Tanggal**: 2026-11-02  
**Status**: Active / Production Ready  
**Terkait**: Penanganan token otentikasi kurikulum, materi, dan overview kelas Katib Cloud.

---

## 1. Latar Belakang & Analisis Masalah

Pada modul `/course/:id`, tab Overview (`DynamicOverviewTab`) dan tab Materials (`DynamicMaterialsTab`) sebelumnya mengambil Bearer Token dari urutan:
`Cookies.get("api_token") || Cookies.get("token") || process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || "DpacnJf3uEQeM7HN"`

### Masalah Utama (Root Cause):
1. Pada proses login/OTP verification di `useAuthLogic.ts`, `Cookies.set('api_token', ...)` secara keliru menyimpan `activeUserId` (misal `"4420"`) karena response Katib Cloud login/verification tidak menyertakan JWT terpisah melainkan customer data.
2. Ketika user membuka course di browser, `Cookies.get("api_token")` mengembalikan `"4420"`.
3. Akibatnya, request ke endpoint kurikulum Katib Cloud:
   - `GET https://prod.katib.cloud/v1/curriculums/:course_id`
   - `GET https://prod.katib.cloud/v1/courses/:course_id/sections`
   - `GET https://prod.katib.cloud/v1/curriculums/:curriculum_id/sections`
   - `GET https://prod.katib.cloud/v1/customer-roadmaps/user/:customer_id/roadmap/:course_id`
   dikirim dengan header `Authorization: Bearer 4420`.
4. Endpoint Katib Cloud menolak token user ID `"4420"` dengan status **401 Unauthorized** untuk kelas (ID 15, 16, 17, 18, 19, dll.), sehingga state `curriculum` dan `sections` menjadi `null`/`[]`, menyebabkan tampilan Overview dan Materials menjadi kosong.

---

## 2. Spesifikasi Endpoint

### A. List Curriculum Sections & Materials
- **Method**: `GET`
- **Endpoints**:
  - `https://prod.katib.cloud/v1/courses/:course_id/sections`
  - `https://prod.katib.cloud/v1/curriculums/:curriculum_id/sections`
- **Request Headers**:
  ```http
  Accept: application/json
  Authorization: Bearer DpacnJf3uEQeM7HN
  ```
- **Response Format (200 OK)**:
  ```json
  {
    "code": 200,
    "status": "success",
    "data": [
      {
        "id": 101,
        "title": "Pengenalan Kursus",
        "order": 1,
        "articles": [
          {
            "id": 501,
            "title": "Welcome to the Course",
            "type": "video",
            "duration": "10:00"
          }
        ]
      }
    ]
  }
  ```

### B. Customer Roadmap & Progress
- **Method**: `GET`
- **Endpoint**: `https://prod.katib.cloud/v1/customer-roadmaps/user/:customer_id/roadmap/:course_id`
- **Request Headers**:
  ```http
  Accept: application/json
  Authorization: Bearer DpacnJf3uEQeM7HN
  ```
- **Path Parameters**:
  - `customer_id`: ID numerik customer (diambil dari `localStorage.user_profile` seperti `"4420"`).
  - `course_id`: ID kelas (contoh: `1`, `15`, `18`).
- **Response Format (200 OK)**:
  ```json
  {
    "code": 200,
    "status": "success",
    "data": {
      "course_id": 1,
      "user_id": 4420,
      "percentage": 45,
      "completed_items": [501]
    }
  }
  ```

---

## 3. Perubahan Implementasi Token

1. **Service Token Pengambilan Kurikulum**:
   - Tab Overview dan Materials kini secara konsisten menggunakan Service Token `process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || "DpacnJf3uEQeM7HN"` untuk upstream API Katib Cloud.
   - Tidak lagi tercampur dengan Customer User ID.

2. **Customer ID Resolution**:
   - `DynamicMaterialsTab` membaca `customer_id` secara ketat dari `localStorage.getItem("user_profile")` (`profile.customer_id || profile.id || profile.user_id`).
   - Cookie `auth_session` hanya digunakan jika bernilai numerik, mencegah string non-numerik seperti `'session_active'` dikirim ke endpoint customer roadmap.
