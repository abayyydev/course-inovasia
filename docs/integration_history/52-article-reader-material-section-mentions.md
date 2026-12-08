# Riwayat Integrasi: 52 - Dukungan Kartu Cuplikan Materi, Section Jump, & Smart Click Interceptor

## Informasi Modul & File Terdampak
- **Modul**: Modul Article Reader & Course Curriculum Navigation
- **File Terdampak**:
  - `app/globals.css`
  - `components/course/tabs/DynamicMaterialsTab.tsx`
- **Tanggal Integrasi**: 25 November 2026
- **Status**: Terverifikasi & Terintegrasi

---

## 1. Latar Belakang & Tujuan
Article Builder (Admin Portal) kini mendukung penyisipan elemen interaktif baru di dalam artikel:
1. **Kartu Cuplikan Materi** (`.ida-material-mention-card`, `[data-type="material-link"]`) dengan tautan `/article-builder?course={courseSlug}&chapter={materialId}`.
2. **Kartu Cuplikan Section** (`.ida-section-mention-card`, `[data-type="section-link"]`) dengan tautan `/course/{courseSlug}#section-{sectionId}`.
3. **Hyperlink Teks Lintas Materi & Section**.

Integrasi ini menyesuaikan styling dan mekanisme navigasi di sisi frontend LMS agar tetap konsisten, responsif, dan berpindah materi/section secara mulus tanpa full page reload.

---

## 2. Alur Integrasi Teknis
1. **Styling CSS (`app/globals.css`)**:
   - Menambahkan aturan styling `not-prose`-safe untuk `.ida-material-mention-card`, `.ida-section-mention-card`, `[data-type="material-link"]`, dan `[data-type="section-link"]`.
   - Menggunakan container kontras (`#0f172a`), border aksen cyan (`rgba(6, 182, 212, 0.4)`), ikon aksen (`#00e5ff`), serta tombol CTA cyan kontras (`#00bcd4`, teks `#020617`) tanpa underline dan responsif di mobile.
2. **Pengecualian TOC & Scrollspy (`components/course/tabs/DynamicMaterialsTab.tsx`)**:
   - Memfilter elemen heading (`h1..h6`) di dalam `.ida-material-mention-card`, `.ida-section-mention-card`, `[data-type='material-link']`, dan `[data-type='section-link']` agar tidak masuk ke daftar Floating TOC.
3. **Smart Click Interceptor (`handleArticleClick`)**:
   - **Materi di kelas yang sama**: Mencegah reload, membuka accordion section terkait, mengubah `activeChapterId`, dan smooth scroll ke atas konten.
   - **Section di kelas yang sama (`#section-{id}`)**: Membuka accordion section terkait dan smooth scroll ke elemen `#section-{id}`.
   - **Kelas lain**: Membiarkan navigasi menuju `/course/{otherSlug}` (atau me-redirect jika link masih berformat `/article-builder?course={otherSlug}`).

---

## 3. Hasil Pengujian & Verifikasi
- `npx tsc --noEmit` lulus tanpa error.
- `npm run build` lulus 100% tanpa warning/error kompilasi.
