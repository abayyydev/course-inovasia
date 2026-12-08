# 57. Integrasi Pola Scrolling Kategori Hybrid (YouTube & Airbnb Style) pada Beranda

**Tanggal:** 27 November 2026  
**File Terdampak:**  
- `app/(dashboard)/home/page.tsx`  

---

## 1. Latar Belakang & Tujuan
Meningkatkan kenyamanan navigasi (*ergonomics*) dan kualitas visual (*UI/UX Pro Max*) pada baris kategori kelas (*learning path categories*) di halaman Beranda (`app/(dashboard)/home/page.tsx`). Sebelumnya baris kategori menggunakan overflow horizontal standar yang menyulitkan pengguna mouse desktop dan memiliki potongan teks kaku di tepian layar.

---

## 2. Alur Integrasi Teknis

### A. Floating Navigation Chevrons
- Menyediakan tombol panah melayang kiri dan kanan berukuran 32px (`size-8 rounded-full shadow-md backdrop-blur`) dengan transisi `hover:scale-110 active:scale-95`.
- Tombol hanya muncul secara dinamis jika terdapat sisa konten yang dapat digeser di sisi terkait (`canScrollLeft` dan `canScrollRight`).
- Sekali klik menggeser kontainer secara halus sejauh `280px` (`scrollBy({ left: +/- 280, behavior: 'smooth' })`).

### B. Adaptive Edge Gradient Masks
- Memberikan lapisan gradien transisi lembut dari warna latar dashboard (`from-slate-50 dark:from-[#0a0a0a] to-transparent`) selebar 64px (`w-16`).
- Lapisan gradien beradaptasi dengan transisi opacity 300ms sesuai posisi scroll.

### C. Mouse Drag-to-Scroll (Desktop Interaction)
- Mengaktifkan interaksi klik dan geser mouse (`onMouseDown`, `onMouseMove`, `onMouseUp`) dengan kursor `cursor-grab` dan `cursor-grabbing`.
- Menggunakan threshold toleransi 5px (`hasDraggedRef`) agar aksi klik normal untuk memilih kategori tidak terganggu saat pengguna hanya ingin memilih pill.

### D. Auto-Center Active Pill
- Saat pengguna memilih kategori baru, pill otomatis dipusatkan ke tengah viewport horizontal menggunakan `scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })`.

---

## 3. Status Pengujian & Verifikasi
- TypeScript Type Checking: `npx tsc --noEmit` lolos tanpa error.
- Interaksi Visual: Panah melayang, efek feathering tepi, dan drag mouse berjalan mulus pada mode terang dan gelap.
