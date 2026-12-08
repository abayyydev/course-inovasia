# Dokumentasi Integrasi API: Course Auto-Sync, Assignment Table Responsiveness, & Material Feedback

**Tanggal**: 2026-11-06  
**Status**: Active / Production Ready  
**Terkait**: Sinkronisasi dinamis daftar kelas aktif, feedback penuntasan materi berbasis Toast/Modal, dan auto-refetch tabel penugasan.

---

## 1. Latar Belakang & Analisis Masalah

1. **Sinkronisasi Daftar Kelas Tanpa Logout**:
   - Sebelumnya, data kelas siswa (`allowed_courses`) hanya disimpan ke dalam `localStorage` saat login via OTP.
   - Ketika admin menambahkan atau mengurangi kelas siswa di backend Katib Cloud, siswa harus logout dan login kembali untuk melihat perubahannya.
   - **Solusi**: Memanfaatkan endpoint `${BASE_URL}/list/course_customer/:customer_id` pada saat me-refresh halaman `/my-class` dan `/course/:id` untuk menyinkronkan array ID kelas langsung ke `localStorage` dan state antarmuka.

2. **Dialog Penyelesaian Materi Native JS vs Modern Modal/Toast**:
   - Sebelumnya, penuntasan seluruh materi pada `DynamicMaterialsTab` masih memunculkan `alert(...)` bawaan browser.
   - **Solusi**: Mengganti seluruh `alert(...)` dengan `showToast(...)` terpusat dari `ToastProvider` serta menambahkan modal dialog modern selebrasi kelulusan kelas (*Course Completion Modal*).

3. **Responsivitas Tabel Penugasan (Assignments CRUD)**:
   - Setelah user menambahkan tugas baru, mengedit, atau menghapus data, tabel penugasan tidak langsung merender data terbaru secara reaktif tanpa refresh halaman manual.
   - **Solusi**: Menyematkan `export const dynamic = 'force-dynamic'` dan header `Cache-Control: no-store` pada `/api/assignments/get-table`, menyinkronkan ID respon server, serta mengeksekusi `fetchAssignments(1, "")` secara otomatis segera setelah operasi CRUD berhasil.

---

## 2. Spesifikasi Endpoint

### A. List Enrolled Course Customer (Auto-Sync)
- **Method**: `GET`
- **Endpoint**: `https://prod.katib.cloud/list/course_customer/:customer_id`
- **Request Headers**:
  ```http
  Accept: application/json
  Authorization: Bearer DpacnJf3uEQeM7HN
  Cache-Control: no-store
  ```
- **Response Format (200 OK)**:
  ```json
  {
    "listData": [
      {
        "course_customer_id": 713,
        "customer_id": 32455,
        "course_id": 1,
        "instructor_id": 4420,
        "thumbnail": "https://prod.katib.cloud/thumbnail/course/...",
        "course": "NgodingAI: Membangun Web Aplikasi Dalam Waktu Singkat"
      }
    ]
  }
  ```
- **Pemetaan Frontend**:
  - Seluruh `course_id` diekstrak menjadi `[1, 15, ...]`.
  - Disimpan ke `localStorage.setItem('allowed_courses', JSON.stringify(freshIds))` dan `setAllowedCourseIds(freshIds)`.

### B. Assignment Table Data (`/api/assignments/get-table`)
- **Method**: `GET`
- **Query Params**: `customerId`, `courseId`, `page`, `search`, `t`
- **Response Headers**:
  ```http
  Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate
  Pragma: no-cache
  Expires: 0
  ```
- **Response Format (200 OK)**:
  ```json
  {
    "tableData": [
      {
        "assignment_id": 884,
        "course_id": 1,
        "customer_id": 32455,
        "project_title": "Portfolio Web App",
        "git_repo_url": "https://github.com/...",
        "deployment_url": "https://...",
        "description": "Final project...",
        "reviewed": "no"
      }
    ],
    "totalRecords": 1,
    "totalPages": 1,
    "currentPage": 1
  }
  ```
