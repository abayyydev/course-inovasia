# Riwayat Maintenance: 56 - Standarisasi Skeleton Loading Tabel Data & Pembaruan SOT

## 1. Kategori Maintenance
**User Experience / Design System / Documentation (SOT)**

---

## 2. Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal**: 26 November 2026
- **Daftar File Terdampak**:
  - `components/assignments/AssignmentTable.tsx`
  - `docs/UI-GUIDELINE.md`
  - `AGENTS.md`

---

## 3. Deskripsi Masalah Awal / Root Cause
Komponen tabel data `AssignmentTable.tsx` sebelumnya menampilkan spinner lingkaran di tengah tabel (`animate-spin` + teks *"Memuat data tugas..."*) saat state `loading`, yang menyebabkan pergeseran tinggi layout dan belum terstandarisasi sebagai Skeleton Loading di dokumen SOT (`docs/UI-GUIDELINE.md`) maupun pedoman agen (`AGENTS.md`).

---

## 4. Tindakan Perbaikan (Maintenance Actions)
1. Mengganti state loading pada `components/assignments/AssignmentTable.tsx` menjadi 4 baris **Skeleton Loading** (`animate-pulse`) yang mengikuti struktur 5 kolom tabel (`Tugas & Proyek`, `Tautan & Deskripsi`, `Skor Evaluasi`, `Status & Komentar`, `Aksi`) dengan dukungan Light & Dark Mode.
2. Menambahkan Section **4.5 Standar Loading Data Tabel (Skeleton Loading)** pada dokumen SOT `docs/UI-GUIDELINE.md`.
3. Menambahkan aturan **Standar Loading State Tabel (Skeleton Loading)** pada `AGENTS.md`.

---

## 5. Hasil Verifikasi & Pengujian
- `npx tsc --noEmit` lolos tanpa error TypeScript.
- Satu-satunya komponen `<table>` di codebase (`AssignmentTable.tsx`) kini sepenuhnya menggunakan Skeleton Loading.
