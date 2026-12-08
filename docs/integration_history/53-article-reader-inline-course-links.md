# Riwayat Integrasi: 53 - Dukungan Hyperlink Teks Inline (`.ida-course-link`) & Query Parameter `?chapter`

## Informasi Modul & File Terdampak
- **Modul**: Modul Article Reader & Navigasi Kurikulum
- **File Terdampak**:
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `app/globals.css`
- **Tanggal Integrasi**: 25 November 2026
- **Status**: Terverifikasi & Terintegrasi

---

## 1. Latar Belakang & Tujuan
Output WYSIWYG dari Article Builder (Admin Portal) kini diseragamkan menjadi hyperlink teks inline (`<a href="..." class="ida-course-link ...">`) untuk 4 jenis target navigasi:
1. Link ke Materi (`/article-builder?course={courseSlug}&chapter={materialId}`).
2. Link ke Section (`/course/{courseSlug}#section-{sectionId}`).
3. Link ke Kelas Lanjutan (`/course/{courseSlug}`).
4. Link Anchor Heading (`#{headingId}`).

---

## 2. Alur Integrasi Teknis
1. **Smart Click Interceptor (`DynamicMaterialsTab.tsx`)**:
   - **Materi di kelas yang sama**: Mencegah reload, membuka accordion section terkait, mengubah `activeChapterId`, dan smooth scroll ke atas reader.
   - **Materi di kelas berbeda**: Mengarahkan via Next.js `router.push` ke `/course/${targetCourse}?chapter=${targetChapterId}`.
   - **Section di kelas yang sama**: Membuka accordion section terkait dan smooth scroll ke `#section-{sectionId}`.
   - **Section di kelas berbeda**: Mengarahkan via `router.push` ke `/course/${targetCourseSlug}#section-${sectionId}`.
2. **Dukungan Initial Query `?chapter={id}` & `#section-{id}`**:
   - Pada `fetchCurriculum()`, komponen membaca `window.location.search` (`?chapter=`) dan `window.location.hash` (`#section-`) untuk otomatis membuka section dan mengaktifkan materi target saat halaman pertama kali dimuat.
3. **Styling `.ida-course-link` (`app/globals.css`)**:
   - Menambahkan warna kontras cyan (`#0891b2` di light mode, `#22d3ee` di dark mode) dengan hover transition yang jelas tanpa mengganggu styling `.ida-toc-card` dan `.ida-course-continuation-card`.

---

## 3. Hasil Pengujian & Verifikasi
- `npx tsc --noEmit` lulus dengan 0 error.
- `npm run build` lulus 100%.
