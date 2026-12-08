# Riwayat Integrasi 46: Penyelarasan Layout Daftar Isi (TOC) Persis Instructor

## Modul & File Terdampak
- `app/globals.css`
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `docs/integration_api/2026-11-23_Article_TOC_and_Course_Continuation_Card_Docs.md`

---

## Latar Belakang & Tujuan
Pengguna melaporkan bahwa tampilan kartu Daftar Isi (`ida-toc-card`) di dalam artikel materi mengalami distorsi perataan (kontennya menjadi rata tengah), tidak selebar kontainer penuh, dan berbeda dari tampilan aslinya pada Article Builder di sisi Instruktur (`inovasia-digital-academy-admin`).

Tujuan integrasi ini:
1. Menyinkronkan seluruh styling kartu Daftar Isi (`.ida-toc-card`, `[data-type="toc-card"]`) 100% identik dengan implementasi pada Article Builder Instruktur.
2. Memperbaiki issue teks rata tengah dengan menetapkan `text-align: left !important;`, `width: 100% !important;`, dan `display: flex !important; justify-content: space-between !important;` pada setiap link baris daftar isi.
3. Menghapus pseudo-element buatan (`::before`) yang menimpa dot bullet bawaan builder.
4. Menyelaraskan animasi pendaratan heading dengan `@keyframes headingFlashEffect` dan kelas `.heading-landing-target` (scroll margin 100px).
5. Memfilter ekstraksi heading di `DynamicMaterialsTab.tsx` agar tidak memasukkan judul kartu internal sebagai heading bab materi.

---

## Alur Integrasi Teknis
1. **Pemeriksaan Repositori Sumber (`inovasia-digital-academy-admin`)**:
   - Memeriksa file `app/globals.css`, `components/builder/ArticleTocPanel.tsx`, dan `components/builder/TocCardExtension.tsx` untuk mengambil spesifikasi CSS dan markup HTML aktual yang di-generate builder.
2. **Perbaikan Global Styling (`app/globals.css`)**:
   - Menerapkan blok CSS TOC Card persis seperti admin:
     - `text-align: left !important` pada container dan child elements.
     - `display: flex !important; justify-content: space-between !important; width: 100% !important;` pada tautan `<a>`.
     - Penghapusan bullet disc Tailwind typography (`list-style: none !important; margin: 0; padding: 0`).
     - Efek animasi `headingFlashEffect` saat melompat ke `#id`.
3. **Penyempurnaan Logika Pembaca Materi (`DynamicMaterialsTab.tsx`)**:
   - Menambahkan pengecualian `closest('.ida-toc-card')` pada skrip perataan gambar agar tidak mempengaruhi kontainer TOC.
   - Menyaring `querySelectorAll('h1, h2, h3, h4, h5, h6')` agar mengabaikan heading internal di dalam `.ida-toc-card` dan `.ida-course-continuation-card`.
   - Mengaktifkan penambahan kelas `.heading-landing-target` saat anchor jump diklik.

---

## Status Pengujian & Verifikasi
- **Production Build Next.js (`npm run build`)**: Lulus 100% dengan exit code 0.
- **Visual Alignment**: Kartu TOC tampil rapi di sisi kiri dengan indentasi berjenjang (H1, H2, H3, H4) dan chevron panah kanan di sisi kanan penuh tanpa terpusat di tengah.
