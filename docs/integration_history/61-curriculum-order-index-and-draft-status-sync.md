# Riwayat Integrasi: 61 - Sinkronisasi Kurikulum Siswa, Order Index, & Defense-in-Depth Draft Status

**Tanggal:** 27 November 2026  
**Penulis:** AI Assistant & Frontend Engineering Team  
**Branch:** `master` / `main`  
**File Terdampak:**
- `types/index.ts`
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `app/(dashboard)/my-class/page.tsx`
- `app/(dashboard)/home/page.tsx`
- `docs/integration_api/2026-11-27_Curriculum_Order_Index_and_Draft_Status_Docs.md`

---

## 1. Latar Belakang & Tujuan
Admin LMS telah memperkenalkan pembaruan sistem manajemen kurikulum:
1. Materi dapat dipindahkan lintas section secara dinamis (drag-and-drop / selector dropdown).
2. Status publikasi dinamis (`published` dan `draft`) pada tingkat Section maupun Materi.
3. Di sisi backend API (`GET /detail/course_curriculum/:course_id/:customer_id`), filter publikasi telah diterapkan, namun frontend portal belajar siswa (`ngodingai-lms`) memerlukan pengamanan berlapis (*defense-in-depth*), pengurutan sekuensial yang konsisten (`order_index`), serta navigasi linier lintas bab yang mulus.

---

## 2. Alur Integrasi Teknis

### A. Penambahan Tipe Data TypeScript (`types/index.ts`)
Menambahkan antarmuka standar untuk kurikulum:
- `CourseCurriculumMaterial`
- `CourseCurriculumSection`
- `CourseCurriculumProgressSummary`
- `CourseCurriculumDetail`
- `CourseCurriculumResponse`

### B. Pengurutan Berdasarkan `order_index` & Filtering Draft Terpusat (`lib/curriculum.ts`)
- Membuat helper terpusat `filterAndSortCurriculum` di `lib/curriculum.ts`.
- Mengurutkan section dengan `(a.order_index ?? Number(a.section_id)) - (b.order_index ?? Number(b.section_id))`.
- Mengurutkan materi dalam tiap section dengan `(a.order_index ?? Number(a.material_id)) - (b.order_index ?? Number(b.material_id))`.
- **Proteksi Mutlak Section Draft**: Jika sebuah section berstatus `draft`, section tersebut langsung dibuang pada langkah awal (`isSectionPublished`). Seluruh materi di dalamnya otomatis tidak pernah sampai ke antarmuka siswa sekalipun berstatus `published`.
- Menyusun `flatChapters` secara reaktif melalui `useMemo` sehingga pemindahan materi lintas section segera terefleksi pada urutan navigasi (Chapter 1, Chapter 2, dst.).

### C. Navigasi Lintas Section & Progres Belajar
- Navigasi Next/Prev beroperasi pada materi published saja.
- Menghilangkan kemungkinan siswa terarah ke materi draft atau URL 404.
- Total materi pada kalkulasi progres hanya menghitung materi & kuis yang published, menjamin status 100% dan sertifikat dapat diraih tanpa hambatan materi draft.

### D. Sinkronisasi di Dashboard (`/my-class` & `/home`)
- Menyelaraskan perhitungan `sequenceItems` di halaman "Kelas Saya" (`app/(dashboard)/my-class/page.tsx`) agar persentase penyelesaian dan label kartu ("Selesai", "Lanjutkan", "Kerjakan Quiz") selaras dengan kurikulum ter-publish.
- Menyelaraskan penghitungan `totalSections` dan `totalVideos` pada modal ringkasan katalog di `app/(dashboard)/home/page.tsx`.

---

## 3. Status Pengujian & Verifikasi
- TypeScript Type Checking: `npx tsc --noEmit` lolos 0 error.
- Next.js Production Build: `npm run build` berhasil tuntas.
