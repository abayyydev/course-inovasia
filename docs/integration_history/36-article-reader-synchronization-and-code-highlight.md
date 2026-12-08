# Riwayat Integrasi: 36 - Sinkronisasi Article Reader & Syntax Highlight dengan Article Builder

## 1. Informasi Modul & File Terdampak
- **Modul**: LMS Course Reader & Material Article Presentation
- **File Terdampak**:
  - `components/course/tabs/DynamicMaterialsTab.tsx`

---

## 2. Latar Belakang & Tujuan
Sebelumnya, tampilan materi artikel pada LMS (*Article Reader*) di `components/course/tabs/DynamicMaterialsTab.tsx` memiliki styling typography dasar yang belum sepenuhnya menyamai antarmuka dan fitur interaktif kaya yang dihasilkan oleh *Article Builder* pada repositori `inovasia-digital-academy-admin`.

Tujuan dari integrasi ini adalah:
1. Menyelaraskan seluruh styling typography Tailwind: headings (H1–H6), blok kode, highlight token syntax, tabel, blockquote, inline code, dan task checklist.
2. Mengimplementasikan manipulasi DOM cerdas berbasis `useRef` dan `useEffect` untuk:
   - Mengubah atribut `alt` pada gambar artikel menjadi caption teks di bawah gambar (`.custom-caption`).
   - Menyediakan tombol 1-klik "Copy Code" di pojok kanan atas setiap blok kode `<pre>` dengan umpan balik visual instan.
3. Menjamin kebersihan parsing gambar Katib Cloud melalui helper proxy `formatArticleHtml`.

---

## 3. Alur Perubahan & Implementasi Teknis

### A. Referensi DOM dan Lifecycle React
- Menambahkan `useRef<HTMLDivElement>(null)` bernama `articleContentRef` pada container pembaca materi artikel (`activeChapter.type === "article"`).
- Menambahkan `useEffect` yang memantau dependensi `[activeChapter]`.

### B. Otomatisasi Caption Gambar
- Mengecek keberadaan atribut `alt` pada setiap gambar di dalam materi artikel.
- Menghapus margin bawah bawaan gambar (`img.style.marginBottom = "0"`).
- Menyisipkan elemen `<p class="custom-caption text-center text-xs md:text-sm text-slate-400 dark:text-slate-500 italic mt-2 mb-8 px-4">` langsung setelah elemen `<img>`.

### C. Tombol Salin Kode (1-Click Copy Code)
- Menemukan seluruh blok `<pre>`, mengeset `position: relative`, dan menambahkan class `"group/code"`.
- Menyematkan tombol copy berlatar `bg-slate-800/85 backdrop-blur-md` dengan ikon Material Symbol `content_copy` dan teks `Salin`.
- Menggunakan `navigator.clipboard.writeText` untuk menyalin hanya teks kode murni dari elemen `<code>`, tanpa mengikutsertakan teks tombol itu sendiri.
- Memberikan transisi status sukses: ikon `check`, label `Tersalin!`, dan warna hijau zamrud `text-emerald-400` selama 2 detik.

### D. Penyelarasan Styling Tipografi & Syntax Tokens
- Mengadopsi konfigurasi class lengkap dari Article Builder admin, meliputi token-token Highlight.js (`hljs-comment`, `hljs-keyword`, `hljs-string`, `hljs-number`, `hljs-function`, `hljs-title`, `hljs-params`, `hljs-built_in`, `hljs-attr`, `hljs-type`).
- Mengatur tata letak tabel terformat rapi (`border-collapse`, `border-slate-200 dark:border-slate-700`).
- Mendukung elemen checklist / task list TipTap (`ul[data-type='taskList']`).

---

## 4. Status Pengujian & Verifikasi
- [x] Kompilasi TypeScript (`npx tsc --noEmit`) berhasil 100% tanpa error atau warning type.
- [x] Helper `formatArticleHtml` tetap mempertahankan fungsi proxy URL gambar Katib Cloud.
- [x] Mekanisme pembersihan caption dan copy-button lama memastikan tidak ada duplikasi elemen saat berpindah materi.
