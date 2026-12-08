# Riwayat Maintenance 43: Refactoring Optimistic UI & Reaktif State CRUD

## Kategori
User Experience, State Management, API Hardening & Cross-Component Reactivity

## Tanggal Pembaruan & Daftar File Terdampak
**Tanggal:** 19 November 2026  
**File Terdampak:**
- `hooks/useAssignments.ts`
- `components/course/tabs/AssignmentsTab.tsx`
- `components/assignments/AssignmentTable.tsx`
- `components/profile/PortfolioTab.tsx`

---

## Deskripsi Masalah Awal (Root Cause)
1. **Modal Menunggu Jaringan**:
   Pada `AssignmentsTab.tsx`, fungsi `handleFormSubmit` dan `confirmDelete` baru menutup modal setelah request `await submitAssignment(...)` / `await deleteAssignment(...)` selesai (1-3 detik). Pengguna mengira aplikasi macet atau belum merespons.
2. **Penghapusan Optimistic Row oleh Loading Spinner**:
   `fetchAssignments` selalu mengeksekusi `setLoading(true)`. Saat item optimistik baru ditambahkan dan server dipanggil ulang, tabel langsung di-unmount dan digantikan teks `"Memuat data tugas..."`. Bila backend memiliki replikasi lag (100-300ms), baris tugas baru tersebut lenyap sementara sebelum di-reload manual.
3. **Bug Nilai Default 5**:
   Pada `AssignmentTable.tsx`: `const rawScore = item.evaluation_score || item.score || 5;`. Pengecekan truthy JavaScript membuat item yang belum memiliki nilai atau bernilai 0 jatuh ke angka `5`.
4. **Disinkronisasi Antar-Tab**:
   Saat pengguna menambah tugas di halaman kelas, tab Portofolio di halaman profil tidak ter-update tanpa refresh halaman.

---

## Tindakan Perbaikan (Maintenance Actions)
1. **Immediate Modal Dismiss**:
   Menutup modal form (`setIsModalOpen(false)`) dan modal hapus (`setDeleteId(null)`) pada langkah pertama handler (0ms latency).
2. **Silent Fetch & Persistent Optimistic Merge**:
   Menambahkan flag `silent: true` pada `fetchAssignments` agar tidak memicu loading spinner. Mempertahankan baris item lokal dengan ID negatif di atas hasil server hingga ID server berhasil dipetakan.
3. **Penyelarasan Nilai Evaluasi**:
   Memvalidasi eksistensi nilai `evaluation_score` dan `score` secara eksplisit (`!== undefined && !== null && !== "" && !== "0"`), menampilkan tanda `-` jika belum dinilai.
4. **Event Bus Lintas Komponen**:
   Mengirimkan event `ngodingai_assignment_updated` setiap kali operasi tambah, edit, atau hapus dieksekusi, dan menambahkan subscriber di `PortfolioTab.tsx` untuk silent refetch.

---

## Hasil Verifikasi & Pengujian
- `npm run build` berhasil 100% tanpa error TypeScript.
- Interaksi tambah, ubah, dan hapus tugas terjadi secara instan tanpa page reload.
