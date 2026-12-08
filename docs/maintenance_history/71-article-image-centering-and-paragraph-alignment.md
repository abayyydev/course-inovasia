# Riwayat Maintenance: 71 - Perbaikan Alignment Artikel Tiptap (Isolasi Centering Hanya pada Gambar & Caption)

**Kategori:** User Experience & Article Renderer  
**Tanggal:** 6 Desember 2026  
**File Terdampak:**
- `app/globals.css`
- `components/course/tabs/DynamicMaterialsTab.tsx`

---

## 1. Deskripsi Masalah & Root Cause
1. Rule CSS `.article-canvas p:has(img[data-align="center"]) { text-align: center; }` pada `app/globals.css` dan `parent.style.setProperty("text-align", align, "important")` di `DynamicMaterialsTab.tsx` memaksa seluruh paragraf `<p>` yang mengandung `<img>` (termasuk teks biasa di dalamnya pada format `inline: true` lama) ikut menjadi rata tengah.
2. Paragraf `<p style="text-align: center">` dari Tiptap yang membungkus `<img>` + teks biasa membuat teks non-caption terlihat terpusat.

---

## 2. Tindakan Perbaikan
1. Menghapus seluruh rule `.article-canvas p:has(img[data-align="..."])` di `app/globals.css`; centering hanya diterapkan langsung pada elemen `img` (`display: block; margin-left/right: auto`) dan `.custom-caption` (`display: block`).
2. Menghapus manipulasi `parent.style.setProperty("text-align", align, "important")` di `DynamicMaterialsTab.tsx`.
3. Menambahkan normalisasi DOM sebelum pemrosesan gambar di `DynamicMaterialsTab.tsx`: jika ada `<p>` (di luar kartu `.ida-*`) yang mencampur `<img>` dan teks non-caption, elemen `<img>` dipisahkan agar berdiri sendiri (mewarisi alignment dari parent lama) dan teks non-caption dibungkus dalam `<p style="text-align: left">`. Paragraf teks biasa tanpa `<img>` yang sengaja di-center tidak tersentuh.

---

## 3. Hasil Verifikasi
- `npx tsc --noEmit`: Lolos tanpa error.
- `npm run build`: Lolos sukses.
