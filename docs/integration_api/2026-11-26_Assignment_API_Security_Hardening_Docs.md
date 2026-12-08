# Dokumentasi Keamanan API: Assignment Proxy Hardening

## 1. Ringkasan Perubahan
Memperkuat keamanan endpoint proxy Assignment (`/api/assignments/get-table` dan `/api/assignments/crud`) untuk menutup celah **Unauthenticated Access**, **IDOR (Read/Create/Update/Delete)**, serta **TLS bypass global**, tanpa mengubah perilaku **Optimistic UI** di frontend (`hooks/useAssignments.ts` dan `AssignmentsTab.tsx`).

---

## 2. Daftar Endpoint & Kebijakan Keamanan

### A. `GET /api/assignments/get-table`
- **File**: `app/api/assignments/get-table/route.ts`
- **Validasi Sesi**: Wajib memiliki cookie `auth_session` (atau `token`) yang valid dan `session_expires_at` yang belum kedaluwarsa (`401 Unauthorized` jika tidak valid).
- **Anti-IDOR**:
  - Jika query param `customerId` dikirim dan tidak sama dengan `session.customerId`, server mengembalikan `403 Forbidden`.
  - Request ke backend Katib (`GET /table/course_assignment/:customer_id/:page`) selalu menggunakan `session.customerId`.

### B. `POST /api/assignments/crud`
- **File**: `app/api/assignments/crud/route.ts`
- **Validasi Sesi**: Wajib terautentikasi (`401 Unauthorized` jika tidak valid).
- **Anti-IDOR**: Menolak (`403 Forbidden`) jika `body.customer_id` berbeda dengan `session.customerId`, dan selalu mengikat `customer_id` payload ke `session.customerId`.
- **Validasi Input & URL**:
  - `project_title` dan `description` wajib terisi (`400 Bad Request` jika kosong).
  - `git_repo_url` dan `deployment_url` (jika diisi) wajib berprotokol `http:` atau `https:`.

### C. `PUT /api/assignments/crud?id=:assignment_id` (Update & Soft-Delete)
- **File**: `app/api/assignments/crud/route.ts`
- **Validasi Sesi**: Wajib terautentikasi (`401 Unauthorized`).
- **Verifikasi Kepemilikan (`verifyAssignmentOwnership`)**:
  - Sebelum meneruskan request ke `/update/course_assignment/:id` atau `/delete/course_assignment/:id`, server memeriksa daftar tugas milik `session.customerId` di Katib Cloud.
  - Jika `assignment_id` bukan milik siswa yang sedang login, server mengembalikan `403 Forbidden`.

---

## 3. Hardening Token & TLS
- Preferensi token server-side menggunakan `process.env.KATIB_SERVICE_TOKEN` dengan fallback `process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN` melalui `lib/assignment-security.ts`.
- `process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"` hanya diaktifkan pada `NODE_ENV === "development"`, tidak pada build production.
