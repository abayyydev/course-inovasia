# Riwayat Maintenance 46: Perbaikan Perataan Daftar Isi (TOC) & Restorasi Styling Instructor

## Kategori
User Interface, Styling Synchronization & Reader Layout Fix

## Tanggal Pembaruan & Daftar File Terdampak
**Tanggal:** 23 November 2026  
**File Terdampak:**
- `app/globals.css`
- `components/course/tabs/DynamicMaterialsTab.tsx`

---

## Deskripsi Masalah Awal (Root Cause)
1. **Aturan `display: inline-flex` Menimpa Layout Baris TOC**:
   Sebelumnya, `app/globals.css` menambahkan aturan `.ida-toc-card a { display: inline-flex; ... }`. Hal ini menimpa styling bawaan HTML builder yang menggunakan `display: flex; justify-content: space-between; width: 100%;`, sehingga link menyusut seukuran teks dan terdorong ke posisi rata tengah (center alignment).
2. **Pseudo-Element Bullet Konflik**:
   Penambahan `.ida-toc-card a::before { content: "•"; }` memicu duplikasi peluru di samping bullet bulat `<span>` warna-warni yang sudah disediakan oleh generator kartu builder.
3. **Penyisipan Judul Internal Kartu ke Ekstraksi Heading**:
   Query selector di `DynamicMaterialsTab.tsx` mengambil semua tag `<h4>`, termasuk judul kartu "Daftar Isi Materi (TOC)", sehingga judul kartu itu sendiri muncul di panel daftar isi melayang.

---

## Tindakan Perbaikan (Maintenance Actions)
1. **Restorasi CSS 100% Persis Instructor**:
   - Menghapus aturan custom `inline-flex` dan `::before` buatan pada `.ida-toc-card a`.
   - Mengadopsi CSS resmi dari `inovasia-digital-academy-admin/app/globals.css` dengan `text-align: left !important;`, `width: 100% !important;`, dan `display: flex !important; justify-content: space-between !important;`.
   - Menyelaraskan animasi pendaratan heading dengan `headingFlashEffect` (2s cubic-bezier).
2. **Pengecualian Heading Kartu Internal**:
   Memfilter elemen heading materi agar mengabaikan heading yang berada di dalam `.ida-toc-card` dan `.ida-course-continuation-card`.
3. **Proteksi Perataan Gambar**:
   Memastikan script perataan gambar tidak pernah menyentuh elemen `p` atau container yang membungkus kartu TOC.

---

## Hasil Verifikasi & Pengujian
- `npm run build`: Kompilasi Turbopack + TypeScript berhasil 100% dengan exit code 0.
- Kartu TOC tampil persis seperti di Article Builder: rapi, membentang penuh 100%, berjenjang kiri, dengan efek hover dan transisi yang presisi.
