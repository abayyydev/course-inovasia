# Riwayat Integrasi: 54 - Security Hardening API Assignment (Session Guard, Anti-IDOR & Optimistic UI)

## 1. Informasi Modul & File Terdampak
- **Modul**: Student Course Assignments & API Proxy Security
- **File Terdampak**:
  - `lib/assignment-security.ts` (baru)
  - `app/api/assignments/get-table/route.ts`
  - `app/api/assignments/crud/route.ts`

---

## 2. Latar Belakang & Tujuan
Pada audit keamanan modul Assignment, ditemukan bahwa rute `/api/assignments/*` dikecualikan dari `proxy.ts` dan belum memvalidasi cookie sesi maupun kepemilikan data (`customer_id` dan `assignment_id`). Akibatnya endpoint proxy mengizinkan akses baca, tambah, ubah, dan hapus tugas lintas pengguna tanpa autentikasi.

Tujuan integrasi ini:
1. Menegakkan validasi sesi berbasis HTTP cookies (`auth_session` + `session_expires_at`) pada seluruh endpoint assignment.
2. Menutup celah IDOR pada `GET`, `POST`, dan `PUT` (edit & soft-delete) dengan mengikat `customer_id` ke sesi dan memverifikasi kepemilikan `assignment_id` sebelum mutasi.
3. Memvalidasi skema URL (`http:`/`https:`) untuk tautan Git repo dan deployment, serta membatasi bypass TLS hanya untuk development lokal.
4. Mempertahankan penuh alur **Optimistic UI** (pembaruan instan, rollback otomatis saat error, dan silent refetch) di `hooks/useAssignments.ts`.

---

## 3. Alur Integrasi Teknis
1. Membuat helper terpusat di `lib/assignment-security.ts`:
   - `getAuthenticatedStudentSession()` membaca `cookies()` (`auth_session`/`token` dan `session_expires_at`).
   - `verifyAssignmentOwnership()` memastikan `assignment_id` milik `session.customerId`.
   - `isValidHttpUrlOrEmpty()` memvalidasi protokol URL agar aman.
   - `getAssignmentServiceToken()` memprioritaskan `KATIB_SERVICE_TOKEN` sebelum fallback `NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN`.
2. Memperbarui `app/api/assignments/get-table/route.ts` dan `app/api/assignments/crud/route.ts` agar menggunakan helper tersebut tanpa mengubah struktur response JSON yang dikonsumsi `hooks/useAssignments.ts`.

---

## 4. Status Pengujian & Verifikasi
- [x] Pengecekan TypeScript (`npx tsc --noEmit`) berjalan setelah seluruh edit selesai.
- [x] Kontrak response JSON dan status error kompatibel penuh dengan Optimistic UI & rollback di `hooks/useAssignments.ts`.
