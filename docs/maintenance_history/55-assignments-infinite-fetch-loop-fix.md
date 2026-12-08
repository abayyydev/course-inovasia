# Riwayat Maintenance: 55 - Perbaikan Infinite Loading Loop pada Tabel Assignment

## 1. Kategori Maintenance
**Frontend State Management / Bugfix / Performance**

---

## 2. Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal**: 26 November 2026
- **Daftar File Terdampak**:
  - `hooks/useAssignments.ts`

---

## 3. Deskripsi Masalah Awal / Root Cause
Pada `hooks/useAssignments.ts`, `fetchAssignments` membungkus fungsi dengan `useCallback(..., [courseId, assignments])`.
Setiap kali fetch selesai, `setAssignments(...)` menghasilkan referensi array baru → memicu ulang pembuatan `fetchAssignments` → memicu ulang `useEffect` (`[currentPage, fetchAssignments, searchQuery]`) → memanggil `setLoading(true)` dan fetch berulang tanpa henti (*infinite loop*) baik di dev maupun production.

---

## 4. Tindakan Perbaikan (Maintenance Actions)
1. Menambahkan `assignmentsRef = useRef<AssignmentData[]>([])` yang selalu disinkronkan dengan state `assignments`.
2. Mengganti pembacaan `assignments.filter(...)` di dalam `fetchAssignments` menjadi `assignmentsRef.current.filter(...)`.
3. Menghapus `assignments` dari dependency array `useCallback` pada `fetchAssignments` sehingga hanya bergantung pada `[courseId]`.

---

## 5. Hasil Verifikasi & Pengujian
- `npx tsc --noEmit` lolos tanpa error TypeScript.
- Fetch tabel assignment hanya dipanggil saat inisialisasi, pergantian halaman, pencarian, atau mutasi data (tanpa infinite loop), sambil mempertahankan Optimistic UI.
