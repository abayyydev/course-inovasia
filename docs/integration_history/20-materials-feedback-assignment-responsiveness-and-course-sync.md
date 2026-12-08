# 20. Materials Feedback, Assignment Responsiveness, and Course Sync

## 1. Informasi Integrasi
- **Modul**: Course Learning Player, Assignments CRUD, & Course Access Synchronization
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

---

## 2. Latar Belakang & Tujuan Integrasi
1. **Pembaruan Hak Akses Tanpa Logout**:
   Peserta yang mendapat penambahan atau pengurangan kelas di backend sebelumnya harus logout lalu login kembali karena daftar hak akses tersimpan statis di `localStorage` saat login OTP. Integrasi ini menghubungkan pemanggilan `${BASE_URL}/list/course_customer/:customer_id` secara otomatis saat halaman `/my-class` atau `/course/:id` dimuat ulang (refresh/F5).
2. **Modernisasi Dialog Kelulusan & Materi**:
   Menggantikan native browser dialog `alert()` saat memulai kelas, menyelesaikan materi, atau menuntaskan kurikulum dengan sistem `useToast` dan sebuah modal dialog selebrasi kelulusan modern.
3. **Reaktivitas Tabel Tugas (Assignments CRUD)**:
   Menyelesaikan isu data penugasan yang tidak langsung muncul setelah siswa menambahkan, mengedit, atau menghapus penugasan dengan mengaktifkan automatic background refetch dan mematikan caching proxy route.

---

## 3. Alur Integrasi Teknis
1. **DynamicMaterialsTab**:
   - Menghubungkan hook `useToast` dari `@/components/ui/ToastProvider`.
   - Menambahkan event feedback `showToast('success', ...)` saat tombol checklist atau next diklik.
   - Menghadirkan `CourseCompletionModal` dengan backdrop blur, icon trophy, badge 100%, serta tautan langsung untuk mengecek sertifikat.
2. **Assignments BFF Proxy & Hook**:
   - `app/api/assignments/get-table/route.ts` dan `app/api/assignments/crud/route.ts` disematkan `export const dynamic = 'force-dynamic'` dan header `Cache-Control: no-store`.
   - `hooks/useAssignments.ts` meng-ekspor `fetchAssignments` dan memanggilnya secara otomatis setelah operasi POST/PUT selesai.
   - `components/course/tabs/AssignmentsTab.tsx` memanggil `await fetchAssignments(1, "")` pasca-submit formulir dan pasca-konfirmasi hapus.
3. **Course Auto-Sync di `/my-class` & `CourseAccessGuard`**:
   - Memanggil `GET /list/course_customer/:customer_id` saat `fetchCourses` berjalan.
   - Mengupdate state `allowedCourseIds` dan memperbarui `localStorage.setItem('allowed_courses', ...)` secara dinamis.
   - Pada `CourseAccessGuard.tsx`, jika sebuah kelas belum tercatat di cache lokal, dilakukan verifikasi cepat ke backend sebelum mengunci akses.

---

## 4. Status Pengujian & Verifikasi
- TypeScript check (`npx tsc --noEmit`): 0 error.
- Next.js Production Build (`npm run build`): Berhasil.
- Uji endpoint upstream: `GET /list/course_customer/:customer_id` berhasil mengembalikan daftar kelas terbaru.
