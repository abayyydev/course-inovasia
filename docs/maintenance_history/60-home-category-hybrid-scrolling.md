# 60. Peningkatan Interaksi Scrolling Kategori Beranda dengan Pola Hybrid YouTube & Airbnb

**Kategori:** User Experience & Micro-Interaction  
**Tanggal:** 27 November 2026  
**File Terdampak:**  
- `app/(dashboard)/home/page.tsx`  

---

## 1. Deskripsi Masalah / Latar Belakang
Navigasi kategori kelas pada beranda sebelumnya menggunakan scroll horizontal sederhana (`overflow-x-auto`). Pada perangkat desktop atau laptop dengan mouse biasa, pengguna sering kali kesulitan menggeser daftar kategori yang panjang. Tampilan tepi juga terlihat terpotong kaku (*hard cut*) tanpa indikator visual sisa konten.

---

## 2. Tindakan Maintenance & Implementasi Kode
1. **Navigasi Panah Mengambang (Floating Chevron Buttons):**
   - Menambahkan tombol panah kiri (`chevron_left`) dan kanan (`chevron_right`) yang melayang secara elegan di atas gradien tepi.
   - Menggunakan fungsi `handleScrollCategories` dengan perpindahan jarak `280px` dan transisi `behavior: "smooth"`.
2. **Efek Gradien Tepi Adaptif (Edge Fade Masks):**
   - Menambahkan lapisan `bg-gradient-to-r` dan `bg-gradient-to-l` yang menyatu sempurna dengan latar belakang dashboard (`bg-slate-50 dark:bg-[#0a0a0a]`).
   - Visibilitas diatur secara dinamis melalui state `canScrollLeft` dan `canScrollRight`.
3. **Dukungan Geser Mouse (Desktop Drag-to-Scroll):**
   - Menangani event `onMouseDown`, `onMouseMove`, `onMouseUp`, dan `onMouseLeave` pada kontainer pill.
   - Membedakan gesture klik biasa dan gesture drag menggunakan `hasDraggedRef` agar pemilihan kategori tetap instan.
4. **Auto-Center Active Pill:**
   - Menambahkan attribute `data-active` pada masing-masing pill kategori.
   - Menggunakan hook `useEffect` untuk memanggil `scrollIntoView({ inline: "center", behavior: "smooth" })` saat kategori berganti.
5. **Pembersihan Scrollbar Bawaan Browser:**
   - Menyembunyikan track scrollbar kasar bawaan menggunakan `[&::-webkit-scrollbar]:hidden` dan styling `scrollbarWidth: "none"`.

---

## 3. Hasil Verifikasi & Pengujian
- Kompilasi TypeScript: `npx tsc --noEmit` sukses (Exit code 0).
- Verifikasi Fungsionalitas: Tombol panah kiri/kanan, gradien tepi, auto-center, dan drag mouse berfungsi dengan sangat mulus di desktop maupun mobile.
