# Dokumentasi Integrasi API — Optimistic UI & Reaktif CRUD Tanpa Reload

**Tanggal:** 19 November 2026  
**Modul:** Assignment/Project Submission, Portfolio Showcase, Profile & Enrollment Reactivity  
**Target:** Seluruh CRUD di LMS berjalan instan (0ms latency di sisi UI), tanpa perlu refresh halaman (zero-reload), dengan auto-sync dan rollback proteksi.

---

## 1. Arsitektur Optimistic UI

Sebelum pembaruan ini, penambahan atau perubahan tugas menunggu respons jaringan selesai sebelum menutup modal dan kemudian memanggil `fetchAssignments` dengan `loading: true`, yang mengakibatkan tabel berkedip/kosong dan bila server mengalami replication lag, data baru hilang sementara.

Arsitektur baru menerapkan **True Optimistic UI**:
1. **0ms Modal Close**: Form modal dan konfirmasi delete ditutup seketika saat tombol aksi ditekan.
2. **Local Temporary State & Sync**:
   - Menghasilkan ID negatif unik sementara (`tempId = -Date.now()`).
   - Langsung disisipkan di baris teratas state `assignments`.
   - Mengaktifkan badge `"Menyinkronkan..."` dan menonaktifkan tombol aksi sementara.
3. **Optimistic Merge Anti-Replication Lag**:
   - `fetchAssignments` mendukung parameter `options: { silent: true }` tanpa mereset `loading` menjadi `true`.
   - Merging cerdas: item pending lokal (`assignment_id < 0`) tidak dihapus saat server mengembalikan payload jika backend belum selesai mereplikasi data baru.
4. **Cross-Component / Cross-Tab Global Event Sync**:
   - Menggunakan `window.dispatchEvent(new CustomEvent('ngodingai_assignment_updated', { detail: { action, item, id } }))`.
   - Komponen etalase portofolio (`PortfolioTab.tsx`) langsung melakukan silent re-fetch secara otomatis saat ada penambahan/perubahan/penghapusan tugas.
5. **Rollback Otomatis**:
   - Jika endpoint backend mengembalikan HTTP 4xx/5xx atau terjadi error jaringan, state assignments dan total records otomatis dikembalikan ke snapshot sebelumnya (`previousAssignments`).

---

## 2. Spesifikasi Endpoint CRUD Tugas

### A. Simpan / Perbarui Tugas (Submit Assignment)
- **Method**: `POST` (Tambah baru) / `PUT` (Perbarui)
- **Endpoint**:
  - Add: `/api/assignments/crud`
  - Edit: `/api/assignments/crud?id=:assignment_id`
- **Request Headers**:
  ```http
  Content-Type: application/json
  Accept: application/json
  ```
- **Request Body (JSON)**:
  ```json
  {
    "owner_id": 4409,
    "customer_id": 12345,
    "course_id": 101,
    "date": "19/11/2026",
    "project_title": "Aplikasi E-Commerce Next.js",
    "git_repo_url": "https://github.com/user/project",
    "deployment_url": "https://project.vercel.app",
    "description": "Deskripsi lengkap tugas dan implementasi fitur"
  }
  ```
- **Response Success (200 / 201)**:
  ```json
  {
    "success": true,
    "data": {
      "id": 9821,
      "message": "Data berhasil disimpan"
    }
  }
  ```
- **Response Error (400 / 500)**:
  ```json
  {
    "error": "Gagal menyimpan data ke server"
  }
  ```

---

### B. Hapus Tugas (Soft Delete)
- **Method**: `PUT`
- **Endpoint**: `/api/assignments/crud?id=:assignment_id`
- **Request Body (JSON)**:
  ```json
  {
    "visibility": "no"
  }
  ```
- **Response Success (200)**:
  ```json
  {
    "success": true,
    "message": "Tugas berhasil dihapus!"
  }
  ```

---

### C. Ambil Daftar Tugas (Table Data)
- **Method**: `GET`
- **Endpoint**: `/api/assignments/get-table?customerId=:customerId&page=:page&search=:search&courseId=:courseId&t=:timestamp`
- **Cache Strategy**: `no-store`, `Pragma: no-cache`
- **Sample Response JSON**:
  ```json
  {
    "status": "success",
    "data": {
      "tableData": [
        {
          "assignment_id": 9821,
          "owner_id": 4409,
          "customer_id": 12345,
          "course_id": 101,
          "date": "19/11/2026",
          "course": "Fullstack Web Development",
          "project_title": "Aplikasi E-Commerce Next.js",
          "git_repo_url": "https://github.com/user/project",
          "deployment_url": "https://project.vercel.app",
          "description": "Deskripsi tugas...",
          "evaluation_score": 95,
          "comment": "Implementasi sangat rapi!",
          "reviewed": "yes"
        }
      ],
      "totalPages": 1,
      "totalRecords": 1,
      "currentPage": 1
    }
  }
  ```

---

## 3. Status Evaluasi & Nilai Default
- Nilai evaluasi `evaluation_score` / `score` tidak lagi memiliki default fallback hardcoded ke angka `5` saat masih belum dinilai (`reviewed === 'no'`).
- Tampilan skor menampilkan `-` saat belum dinilai / kosong, dan menampilkan skor aktual saat sudah direview oleh mentor.
