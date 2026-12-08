# Riwayat Maintenance: 54 - Penutupan Celah Keamanan & IDOR pada API Assignment

## 1. Kategori Maintenance
**API Security Hardening / Access Control / Anti-IDOR**

---

## 2. Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal**: 26 November 2026
- **Daftar File Terdampak**:
  - `lib/assignment-security.ts`
  - `lib/auth.ts`
  - `app/api/auth/route.ts`
  - `app/api/assignments/get-table/route.ts`
  - `app/api/assignments/crud/route.ts`
  - `hooks/useAuthLogic.ts`

---

## 3. Deskripsi Masalah Awal / Root Cause
1. Route `GET /api/assignments/get-table` dan `POST`/`PUT /api/assignments/crud` menerima `customerId`, `customer_id`, dan `id` langsung dari client tanpa memeriksa sesi login (`auth_session` & `session_expires_at`).
2. Tidak ada validasi skema URL pada `git_repo_url` dan `deployment_url` di layer server.
3. `process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"` aktif secara global tanpa pengecekan environment.

---

## 4. Tindakan Perbaikan (Maintenance Actions)
1. Menambahkan validasi sesi wajib (`401 Unauthorized` jika tidak login / sesi kedaluwarsa).
2. Menambahkan proteksi anti-IDOR (`403 Forbidden` jika mengakses/memodifikasi data milik `customer_id` atau `assignment_id` pengguna lain).
3. Menambahkan validasi protokol `http://` / `https://` pada field URL serta field wajib `project_title` dan `description`.
4. Membatasi `NODE_TLS_REJECT_UNAUTHORIZED = "0"` khusus pada `NODE_ENV === "development"`.
5. Mempertahankan kontrak respons agar **Optimistic UI** dan mekanisme rollback di `hooks/useAssignments.ts` tetap berjalan normal.

---

## 5. Hasil Verifikasi & Pengujian
- `npx tsc --noEmit` lolos tanpa error TypeScript.
