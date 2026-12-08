# Spesifikasi Dokumentasi: Penyelarasan Posisi & Ukuran Gambar Artikel

## 1. Ringkasan Modul & Tujuan
Dokumentasi ini merangkum standardisasi perataan posisi (*alignment*: Kiri, Tengah, Kanan) dan penyesuaian ukuran lebar custom (*width*) pada gambar materi artikel (`activeChapter.type === "article"`) di komponen `components/course/tabs/DynamicMaterialsTab.tsx` dan `app/globals.css` agar selaras 100% dengan pengaturan yang disimpan dari *Article Builder* (`inovasia-digital-academy-admin`).

---

## 2. Akar Masalah Gambar Selalu Berada di Tengah (Root Cause)
Sebelumnya gambar materi pada akun student selalu tampil di tengah meskipun di Article Builder sudah disetel rata kanan/kiri karena:
1. **Aturan Global CSS `app/globals.css`**:
   Class `.article-canvas p:has(img)` dan `.article-canvas figure` memiliki aturan:
   ```css
   text-align: center !important;
   display: flex !important;
   flex-direction: column !important;
   align-items: center !important;
   justify-content: center !important;
   ```
   Serta `.article-canvas img` memiliki:
   ```css
   margin-left: auto !important;
   margin-right: auto !important;
   ```
   Aturan `!important` tersebut secara mutlak memaksa seluruh elemen gambar menjadi item flex rata tengah, mengabaikan atribut `data-align="right"` atau style perataan apapun yang diatur secara inline atau melalui JavaScript.
2. **Format Alignment Tiptap**:
   Article builder dapat menyimpan perataan melalui atribut node `data-align="right"` pada elemen `<img>`, maupun melalui format paragraf Tiptap TextAlign (`<p style="text-align: right">` atau class `has-text-align-right`).

---

## 3. Implementasi Perbaikan

### A. Refactor CSS Global (`app/globals.css`)
Aturan `!important` pemaksa flex center dihapus dan digantikan oleh selektor spesifik:
```css
/* Perataan & Dimensi Gambar pada Canvas Artikel Materi */
.article-canvas img {
  max-width: 100%;
  height: auto;
  border-radius: 1rem;
}

.article-canvas img[data-align="left"] {
  display: block;
  margin-left: 0 !important;
  margin-right: auto !important;
}

.article-canvas img[data-align="right"] {
  display: block;
  margin-left: auto !important;
  margin-right: 0 !important;
}

.article-canvas img[data-align="center"] {
  display: block;
  margin-left: auto !important;
  margin-right: auto !important;
}

.article-canvas p:has(img[data-align="left"]) {
  text-align: left;
}

.article-canvas p:has(img[data-align="right"]) {
  text-align: right;
}

.article-canvas p:has(img[data-align="center"]) {
  text-align: center;
}
```

### B. Deteksi Multi-Format Alignment & Priority Inline Styles (`useEffect`)
Dalam `DynamicMaterialsTab.tsx`, logika `useEffect` diperluas agar mendeteksi perataan dari:
1. Atribut `data-align` atau `align` langsung pada `<img>`.
2. Atribut atau style perataan pada elemen pembungkus (misalnya `<p style="text-align: right">` atau `class="has-text-align-right"` dari toolbar Tiptap).
3. Mengaplikasikan `img.setAttribute("data-align", align)` agar terhubung dengan CSS global.
4. Menerapkan `img.style.setProperty("margin-left", ..., "important")` dan `img.style.setProperty("margin-right", ..., "important")`.
5. Menyesuaikan teks caption alt-text dengan `text-left`, `text-center`, atau `text-right` serta `maxWidth` gambar.

---

## 4. Keamanan Responsivitas
Gambar tetap mempertahankan `max-width: 100%` dan `height: auto` sehingga aman dari overflow di perangkat mobile/smartphone.
