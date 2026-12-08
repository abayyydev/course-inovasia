# 20. Materials Feedback, Assignment Responsiveness, and Course Sync

## 1. Kategori
- **Kategori**: User Experience, State Management, & API Hardening
- **Tanggal**: 2026-11-06
- **File Terdampak**:
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `components/course/tabs/AssignmentsTab.tsx`
  - `hooks/useAssignments.ts`
  - `app/api/assignments/get-table/route.ts`
  - `app/api/assignments/crud/route.ts`
  - `app/(dashboard)/my-class/page.tsx`
  - `components/course/CourseAccessGuard.tsx`
  - `docs/integration_api/2026-11-06_Materials_Feedback_and_Course_Sync_Docs.md`
  - `docs/integration_history/20-materials-feedback-assignment-responsiveness-and-course-sync.md`

---

## 2. Deskripsi Masalah Awal (Root Cause)
1. **Dialog Native JS**:
   Penggunaan `alert(...)` di `DynamicMaterialsTab.tsx` menurunkan konsistensi UI modern aplikasi dan mengganggu pengalaman belajar peserta.
2. **Keterlambatan Tampilan Penugasan**:
   Setelah form input assignment dikirim, data tidak langsung muncul di tabel karena endpoint `/api/assignments/get-table` belum mematikan cache proxy Next.js, dan hook tidak secara konsisten memicu refetch segar setelah proses submit/delete.
3. **Penyimpanan Izin Kelas Statis**:
   Daftar kelas yang diizinkan (`allowed_courses`) hanya diekstrak saat login akun, sehingga perubahan kurikulum atau hak akses yang dilakukan admin backend Katib tidak dapat langsung terlihat hanya dengan me-refresh halaman (siswa terpaksa harus logout dan login ulang).

---

## 3. Tindakan Perbaikan (Maintenance Actions)
1. **DynamicMaterialsTab**:
   - Menghapus seluruh pemanggilan `alert()` dan menggantinya dengan notifikasi `showToast()` yang elegan.
   - Merancang modal perayaan kelulusan kelas (`showCompletionModal`) dengan UI modern berbasis glassmorphism dan aksi langsung menuju tab sertifikat.
2. **Assignments BFF Proxy & Hook**:
   - Menambahkan `export const dynamic = 'force-dynamic'` dan header `Cache-Control: no-store` pada route handler tugas.
   - Memperkuat fungsi `getAuthData()` di `useAssignments.ts` agar mengekstrak session customer id dari berbagai fallback atribut session.
   - Menjalankan re-fetch otomatis `await fetchAssignments(1, "")` segera setelah aksi submit formulir atau hapus tugas berhasil dieksekusi.
3. **Sinkronisasi Otomatis Kelas (`/my-class` & `CourseAccessGuard`)**:
   - Menambahkan pemanggilan background ke `${BASE_URL}/list/course_customer/${customerId}` di `my-class/page.tsx`.
   - Mengupdate cache `allowed_courses` dan `user_profile` di `localStorage` saat halaman di-refresh.
   - Pada `CourseAccessGuard.tsx`, menambahkan mekanisme fallback sinkronisasi real-time sebelum memblokir akses ke rute kelas baru.

---

## 4. Hasil Verifikasi & Pengujian
- TypeScript validasi (`npx tsc --noEmit`): Lulus tanpa kendala.
- Build Next.js (`npm run build`): Berhasil tanpa error.
- Pengujian API ke `${BASE_URL}/list/course_customer/:id` berhasil mengembalikan data kelas siswa yang valid.
