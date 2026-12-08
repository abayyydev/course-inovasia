# DOKUMENTASI INTEGRASI: PENUGASAN (ASSIGNMENTS CRUD)
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Modul:** Penugasan Siswa & Pengumpulan Tugas  
**File Terkait:**
- `app/api/assignments/crud/route.ts`
- `app/api/assignments/get-table/route.ts`
- `hooks/useAssignments.ts`
- `components/course/tabs/AssignmentsTab.tsx`
- `components/assignments/AssignmentTable.tsx`
- `components/assignments/AssignmentFormModal.tsx`
- `components/assignments/AssignmentDeleteModal.tsx`

---

## 1. Latar Belakang & Tujuan Integrasi
Menyediakan fitur pengumpulan tugas proyek akhir berbasis portofolio (Link GitHub Repo dan Live Deployment). Backend Katib memiliki aturan skema data yang sangat ketat (*strict 8-column payload*). Integrasi ini menjembatani form input pengguna dengan API Katib melalui Next.js API Proxy.

---

## 2. Alur Integrasi Teknis

### 2.1 Pengambilan Tabel Penugasan (`/api/assignments/get-table`)
- **Query Params:** `customerId`, `courseId`, `page`, `search`.
- **Mekanisme Khusus:**
  1. Melakukan request ke Katib: `${baseUrl}/table/course_assignment/${customerId}/${page}` dengan 3x retry timeout guard.
  2. Karena endpoint Katib mengembalikan seluruh tugas siswa di semua kelas, API proxy Next.js melakukan **filter client-side tambahan** untuk hanya menyisakan data dengan `course_id === requestedCourseId`.
  3. Menghitung ulang `totalRecords` dan `totalPages` berdasarkan hasil filter sebelum dikirim ke UI.

### 2.2 Penambahan Tugas Baru (POST CRUD)
- **Endpoint Internal:** `POST /api/assignments/crud`
- **Upstream Endpoint:** `POST ${baseUrl}/add/course_assignment`
- **Pembersihan Payload (Strict 8 Columns):**
  ```typescript
  const payloadKeKatib = {
    owner_id: Number(body.owner_id || process.env.NEXT_PUBLIC_OWNER_ID),
    course_id: Number(body.course_id),
    customer_id: Number(body.customer_id),
    date: formattedDate, // Format YYYY-MM-DD
    project_title: body.project_title,
    git_repo_url: body.git_repo_url || body.git_repo || "",
    deployment_url: body.deployment_url || "",
    description: body.description || ""
  };
  ```
- **Normalisasi Tanggal:** Jika frontend mengirim `DD/MM/YYYY`, otomatis dikonversi ke format ISO `YYYY-MM-DD`.

### 2.3 Pembaruan Tugas (PUT CRUD)
- **Endpoint Internal:** `PUT /api/assignments/crud?id=${assignmentId}`
- **Upstream Endpoint:** `PUT ${baseUrl}/update/course_assignment/${assignmentId}`
- Mengirim struktur 8 kolom yang sama persis untuk menjaga konsistensi database.

### 2.4 Penghapusan Tugas (Soft Delete via PUT)
- Ketika siswa mengonfirmasi hapus pada `AssignmentDeleteModal.tsx`:
  - Frontend memanggil PUT dengan body `{ visibility: 'no' }`.
  - Next.js Proxy mendeteksi `isDeleteAction` dan membelokkan request ke:
    `PUT ${baseUrl}/delete/course_assignment/${assignmentId}` dengan body `{ visibility: 'no' }`.
  - Data tidak dihapus permanen dari basis data (*soft delete*), melainkan disembunyikan dari daftar siswa.

---

## 3. Status Pengujian & Verifikasi
- [x] Input `owner_id` tidak lagi bernilai `null` berkat pembacaan dari `process.env.NEXT_PUBLIC_OWNER_ID`.
- [x] Tanggal berformat `DD/MM/YYYY` berhasil dikonversi ke `YYYY-MM-DD` tanpa penolakan server.
- [x] Aksi tambah dan edit memicu toast sukses dan memuat ulang tabel secara otomatis.
- [x] Aksi hapus tugas berhasil menyembunyikan baris tugas dari tabel riwayat siswa.
