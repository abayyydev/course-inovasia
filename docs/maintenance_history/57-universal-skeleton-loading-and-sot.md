# Riwayat Maintenance: 57 - Penerapan Skeleton Loading Menyeluruh & Pembaruan SOT

## 1. Kategori Maintenance
**User Experience / Design System Consistency / Documentation (SOT)**

---

## 2. Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal**: 26 November 2026
- **Daftar File Terdampak**:
  - `app/(dashboard)/profile/page.tsx`
  - `components/course/tabs/DynamicOverviewTab.tsx`
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `components/course/quiz/StudentQuizModal.tsx`
  - `components/course/quiz/QuizReviewModal.tsx`
  - `components/profile/CertificatesTab.tsx`
  - `docs/UI-GUIDELINE.md`
  - `AGENTS.md`

---

## 3. Deskripsi Masalah Awal / Root Cause
Setelah `AssignmentTable.tsx` dan `NotificationDropdown.tsx` menerapkan Skeleton Loading, beberapa halaman, tab kursus, modal kuis, dan tab sertifikat masih menggunakan spinner terpusat (`animate-spin`) saat memuat data dari server.

---

## 4. Tindakan Perbaikan (Maintenance Actions)
1. Mengganti seluruh state pemuatan konten/data dengan **Skeleton Loading** (`animate-pulse`) yang proporsional dengan layout aktual masing-masing komponen:
   - `app/(dashboard)/profile/page.tsx`: Skeleton header profil, tab bar, dan grid form.
   - `components/course/tabs/DynamicOverviewTab.tsx`: Skeleton grid 12 kolom (deskripsi, silabus, kartu instruktur).
   - `components/course/tabs/DynamicMaterialsTab.tsx`: Skeleton sidebar daftar bab + canvas materi.
   - `components/course/quiz/StudentQuizModal.tsx`: Skeleton header kuis, navigator nomor, pertanyaan, dan 4 opsi jawaban.
   - `components/course/quiz/QuizReviewModal.tsx`: Skeleton kartu pembahasan soal (`loadingReview`) dan daftar riwayat percobaan (`loadingHistory`).
   - `components/profile/CertificatesTab.tsx`: Skeleton grid kartu sertifikat (`loadingList`) dan frame sertifikat `aspect-[1000/707]` (`loadingCert`).
2. Memperbarui SOT pada `docs/UI-GUIDELINE.md` (Section 4.5) dan aturan agen pada `AGENTS.md` (Poin 5) agar **Skeleton Loading** wajib diterapkan pada seluruh pemuatan data/konten di seluruh aplikasi.

---

## 5. Hasil Verifikasi & Pengujian
- `npx tsc --noEmit` lolos tanpa error TypeScript.
- Seluruh komponen pemuatan data di aplikasi kini konsisten menggunakan Skeleton Loading sesuai SOT.
