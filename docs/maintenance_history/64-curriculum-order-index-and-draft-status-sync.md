# Riwayat Maintenance: 64 - Sinkronisasi Kurikulum Siswa, Order Index, & Defense-in-Depth Draft Status

**Kategori:** API Hardening & State Management  
**Tanggal:** 27 November 2026  
**File Terdampak:**
- `types/index.ts`
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `app/(dashboard)/my-class/page.tsx`
- `app/(dashboard)/home/page.tsx`

---

## 1. Deskripsi Masalah & Root Cause
1. **Perubahan Urutan & Pemindahan Materi Lintas Section:**
   - Instruktur di Admin LMS dapat memindahkan materi antar-section dan mengubah nomor urut melalui `order_index`.
   - Sebelumnya, frontend belum mengurutkan section dan materi secara eksplisit berdasarkan `order_index`, sehingga urutan materi berisiko tidak konsisten jika backend mengembalikan urutan insert ID database.
2. **Potensi Render Item Draft:**
   - Jika response API masih memuat data section/materi draft (misal dari cache perantara atau fallback response), siswa berpotensi melihat bab yang belum siap dipelajari atau navigasi Next mengarah ke bab draft.
3. **Distorsi Perhitungan Progres:**
   - Materi berstatus draft yang ikut terhitung sebagai penyebut total materi dapat menghalangi siswa mencapai status 100% selesai dan menghambat penerbitan sertifikat kelulusan.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. **Pengurutan Kurikulum Dinamis:**
   - Mengurutkan section dengan `(a.order_index ?? Number(a.section_id)) - (b.order_index ?? Number(b.section_id))`.
   - Mengurutkan materi tiap section dengan `(a.order_index ?? Number(a.material_id)) - (b.order_index ?? Number(b.material_id))`.
2. **Defense-in-Depth Filter Status & Isolasi Section Draft (`lib/curriculum.ts`):**
   - Menambahkan helper terpusat `filterAndSortCurriculum`, `isSectionPublished`, dan `isMaterialPublished` pada `lib/curriculum.ts`.
   - Menegakkan aturan mutlak: Jika Section berstatus `draft` (atau `inactive`/`0`), seluruh section beserta SEMUA materi di dalamnya WAJIB disembunyikan sepenuhnya dari siswa, meskipun materi di dalamnya berstatus `published`.
   - Menyaring materi bertatus `draft` (baik via `status === 'draft'` maupun `publish_status === 'draft'`).
   - Mempertahankan Section berstatus `published` meskipun seluruh materi di dalamnya berstatus `draft` (menampilkan header section dengan keterangan *"Materi sedang dipersiapkan."*).
3. **Reaktivitas `flatChapters` & Transisi Antar-Section:**
   - `flatChapters` selalu diperbarui secara reaktif dari `modules` ter-sortir.
   - Fungsi navigasi "Selanjutnya" (`handleNextNavigation`) memanggil `findSectionByChapter` untuk memastikan section tujuan otomatis di-*expand* saat siswa berpindah antar-section.
4. **Pembersihan Perhitungan Progres Belajar:**
   - Penyebut progres belajar terpadu (`totalChapters`) dan `completedChaptersCount` murni mengalkulasi item published.
5. **Kesesuaian Tipe Data:**
   - Menambahkan interface `CourseCurriculumSection`, `CourseCurriculumMaterial`, `CourseCurriculumProgressSummary`, `CourseCurriculumDetail`, dan `CourseCurriculumResponse` di `types/index.ts`.

---

## 3. Hasil Verifikasi
- Pengujian compile TypeScript (`npx tsc --noEmit`): Lulus tanpa error tipe.
- Pengujian Next.js build (`npm run build`): Lulus sukses.
