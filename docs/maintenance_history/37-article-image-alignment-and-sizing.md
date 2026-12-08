# Riwayat Maintenance: 37 - Penyelarasan Perataan Posisi & Ukuran Gambar Artikel

## 1. Kategori Maintenance
**User Interface / UX Bugfix / Content Presentation Alignment**

---

## 2. Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal**: 11 November 2026
- **Daftar File Terdampak**:
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `app/globals.css`

---

## 3. Deskripsi Masalah Awal / Root Cause
1. Ditemukan aturan stylesheet global pada `app/globals.css` (`.article-canvas p:has(img)` dan `.article-canvas figure`) yang menggunakan deklarasi `display: flex !important; align-items: center !important; text-align: center !important;`, serta `.article-canvas img` yang menggunakan `margin-left: auto !important; margin-right: auto !important;`.
   Hal ini menyebabkan semua gambar di pembaca artikel materi siswa terkunci di posisi tengah (*forced center*), menimpa konfigurasi rata kanan maupun rata kiri yang disimpan dari Article Builder.
2. Pembaca materi belum mendeteksi perataan yang diterapkan melalui format paragraf Tiptap (`<p style="text-align: right">` / class `has-text-align-right`).

---

## 4. Tindakan Perbaikan (Maintenance Actions)
1. **Refactoring Global Stylesheet (`app/globals.css`)**:
   - Menghapus aturan `display: flex !important` dan `align-items: center !important` pada container `.article-canvas p:has(img)`.
   - Menghapus aturan `margin-left: auto !important; margin-right: auto !important;` pada selector umum `.article-canvas img`.
   - Menggantikannya dengan selektor atribut spesifik `.article-canvas img[data-align="left|center|right"]` dan `.article-canvas p:has(img[data-align="..."])`.
2. **Penyempurnaan Deteksi Alignment Dinamis (`DynamicMaterialsTab.tsx`)**:
   - Menambahkan deteksi dari atribut `data-align`, atribut `align`, maupun style `text-align` pada parent `<p>`.
   - Menginjeksi atribut `data-align` pada elemen `<img>` agar terhubung langsung dengan aturan CSS.
   - Mengaplikasikan margin dinamis dengan priority `important` via JavaScript DOM API (`setProperty`).
   - Menyelaraskan teks caption alt-text dengan orientasi gambar dan lebarnya.

---

## 5. Hasil Verifikasi & Pengujian
- Kompilasi `npx tsc --noEmit` lolos sukses dengan 0 error.
- Gambar materi dengan pengaturan rata kanan (*align right*) kini tampil rata kanan dengan sempurna pada antarmuka pembaca artikel siswa.
