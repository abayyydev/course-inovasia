# Riwayat Maintenance: 36 - Pembaruan Tampilan Article Reader & Fitur Interaktif Blok Kode

## 1. Kategori Maintenance
**User Interface / UX Enhancement / Component Feature Synchronization**

---

## 2. Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal**: 11 November 2026
- **Daftar File Terdampak**:
  - `components/course/tabs/DynamicMaterialsTab.tsx`

---

## 3. Deskripsi Masalah Awal / Root Cause
1. Tampilan pembaca artikel materi kursus sebelumnya belum mengadopsi class tipografi modern yang lengkap dari Article Builder admin, sehingga token syntax highlight (seperti keyword, string, number, function) pada blok kode tidak terwarnai dengan baik.
2. Gambar dalam materi artikel belum menampilkan caption teks dari atribut `alt`.
3. Blok kode `<pre>` belum memiliki tombol salin cepat (1-click copy code), sehingga siswa harus menyeleksi kode secara manual yang berisiko terpotong pada layar mobile atau tablet.

---

## 4. Tindakan Perbaikan (Maintenance Actions)
1. **Penerapan `articleContentRef` dan Manipulasi DOM Otomatis**:
   - Menghubungkan container artikel dengan ref `articleContentRef`.
   - Mengimplementasikan `useEffect` berdependensi `[activeChapter]` untuk menginjeksi caption gambar dan tombol copy kode tanpa meninggalkan duplikasi elemen saat terjadi perubahan materi.
2. **Implementasi Fitur 1-Click Copy Code**:
   - Menambahkan tombol interaktif copy code dengan backdrop blur gelap di sudut kanan atas elemen `<pre>`.
   - Menangani pengambilan teks murni dari tag `<code>` agar tombol itu sendiri tidak ikut tersalin.
   - Menyediakan visual feedback 2 detik dengan ikon `check` dan label `Tersalin!` berwarna `text-emerald-400`.
3. **Penyempurnaan Tailwind Typography & Highlight.js Tokens**:
   - Memasukkan selector spesifik untuk seluruh elemen heading H1–H6, blockquote dengan aksen Cyan, checklist TipTap (`taskList`), tabel, inline code, dan token Highlight.js (`hljs-*`).
4. **Verifikasi Proxy Katib Cloud**:
   - Memastikan fungsi `formatArticleHtml` tetap mem-proxy gambar Katib Cloud secara konsisten.

---

## 5. Hasil Verifikasi & Pengujian
- Perintah `npx tsc --noEmit` lolos kompilasi dengan kode exit 0 tanpa error TypeScript.
- Struktur DOM artikel materi kini sepenuhnya identik dengan output Article Builder `inovasia-digital-academy-admin`.
- Interaksi tombol copy dan pemunculan caption gambar berjalan mulus dan responsif di berbagai resolusi layar.
