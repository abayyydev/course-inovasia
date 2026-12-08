# Riwayat Integrasi 43: Optimistic UI & Reaktif CRUD Tanpa Reload

## Modul & File Terdampak
- `hooks/useAssignments.ts`
- `components/course/tabs/AssignmentsTab.tsx`
- `components/assignments/AssignmentTable.tsx`
- `components/profile/PortfolioTab.tsx`
- `docs/integration_api/2026-11-19_Optimistic_UI_Assignments_and_CRUD.md`

---

## Latar Belakang & Tujuan
Pengguna melaporkan bahwa saat menambahkan tugas / proyek baru, data tidak langsung muncul secara responsif tanpa reload (belum truly optimistic UI), modal lambat menutup karena menunggu respons server, dan nilai tugas yang belum dinilai secara keliru menampilkan angka 5.

Tujuan integrasi ini:
1. Menjadikan operasi CRUD Assignment (Tambah, Ubah, Hapus) 100% Optimistic UI: modal tertutup seketika (0ms), data langsung terupdate di tabel seketika.
2. Mencegah data menghilang akibat replikasi lag server dengan mekanisme merge cerdas antara item pending lokal dengan respons backend.
3. Menyelaraskan pembaruan data secara real-time antar-halaman/komponen (misal etalase portofolio di profile) menggunakan event bus `ngodingai_assignment_updated`.
4. Memperbaiki logika evaluasi skor agar tidak menggunakan fallback default 5 pada tugas yang belum direview.

---

## Alur Integrasi Teknis
1. **`useAssignments.ts`**:
   - `fetchAssignments(page, search, options?: { silent?: boolean })`: jika `options?.silent` aktif, tidak mengaktifkan loading spinner yang menimpa tabel.
   - Menggabungkan pending optimistic item (`assignment_id < 0`) dengan data server jika server belum selesai mengindeks item baru.
   - `submitAssignment`: membuat optimistic item dengan temporary ID negatif (`tempId = -Date.now()`), menyisipkan ke state dan memancarkan event `ngodingai_assignment_updated`. Menyinkronkan ID asli setelah respons server diterima.
   - `deleteAssignment`: menghapus item dari state lokal secara instan, menyiarkan event, dan melakukan rollback jika server gagal.
2. **`AssignmentsTab.tsx`**:
   - Menutup modal form dan modal konfirmasi hapus seketika sebelum menunggu request selesai.
   - Mengeliminasi duplicate refetch yang menyebabkan flickering UI.
3. **`AssignmentTable.tsx`**:
   - Memperbaiki perhitungan `rawScore` dari `item.evaluation_score || item.score || 5` menjadi validasi eksplisit string/angka tanpa fallback angka 5.
   - Menambahkan status badge "Menyinkronkan..." saat `item.assignment_id < 0` dan menonaktifkan tombol edit/hapus sementara.
4. **`PortfolioTab.tsx`**:
   - Menambahkan event listener `ngodingai_assignment_updated` untuk silent refresh etalase tugas saat terjadi modifikasi di tab course.

---

## Status Pengujian & Verifikasi
- **Production Build Next.js (`npm run build`)**: Lulus dengan kode keluar 0 tanpa kesalahan linting atau kompilasi TypeScript.
- **Optimistic Responsiveness**: Form submission dan deletion berjalan instan (0ms latency persepsi pengguna) tanpa reload halaman.
