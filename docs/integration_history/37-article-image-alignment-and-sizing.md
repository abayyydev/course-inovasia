# Riwayat Integrasi: 37 - Perataan Posisi (Alignment) & Ukuran Dinamis Gambar Materi Artikel

## 1. Informasi Modul & File Terdampak
- **Modul**: LMS Course Reader & Article Image Alignment
- **File Terdampak**:
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `app/globals.css`

---

## 2. Latar Belakang & Analisis Root Cause
Meskipun gambar pada *Article Builder* (Instructor Hub) telah disimpan dengan posisi rata kanan atau rata kiri, di halaman pembaca materi siswa (*Student LMS*) gambar tetap tampil di tengah.

**Akar Masalah Utama**:
1. Pada file stylesheet global `app/globals.css`, terdapat selektor:
   - `.article-canvas p:has(img)` yang disetel dengan `display: flex !important; align-items: center !important; justify-content: center !important; text-align: center !important;`.
   - `.article-canvas img` yang disetel dengan `margin-left: auto !important; margin-right: auto !important;`.
   Aturan `!important` ini mengabaikan seluruh atribut dan style perataan inline yang diatur oleh instruktur.
2. Alignment di Tiptap editor admin dapat berupa atribut `data-align="right"` pada elemen `<img>`, maupun style inline `<p style="text-align: right">` dari tombol format teks toolbar.

---

## 3. Alur Perubahan Teknis
1. **Pembaruan `app/globals.css`**:
   - Menghapus aturan `display: flex !important; align-items: center !important` pada paragraph pembungkus gambar.
   - Menyediakan aturan CSS spesifik untuk atribut `[data-align="left"]`, `[data-align="right"]`, dan `[data-align="center"]`.
2. **Peningkatan Deteksi & Eksekusi pada `DynamicMaterialsTab.tsx`**:
   - Memeriksa atribut `data-align` atau `align` pada tag `<img>`.
   - Memeriksa style `text-align` atau class `has-text-align-*` pada parent `<p>` jika atribut pada gambar tidak eksplisit.
   - Menyematkan `data-align` pada tag `<img>` dan mengatur margin dengan priority `important` via `img.style.setProperty`.
   - Menyelaraskan posisi caption alt-text (`text-left`, `text-center`, `text-right`) beserta batasan lebar `maxWidth`.

---

## 4. Status Pengujian & Verifikasi
- [x] Kompilasi TypeScript (`npx tsc --noEmit`) berhasil 100% tanpa error.
- [x] Gambar rata kanan kini menempel di sebelah kanan secara presisi, begitu pula gambar rata kiri dan tengah.
- [x] Tampilan mobile tetap responsif dan bebas overflow berkat `max-width: 100%`.
