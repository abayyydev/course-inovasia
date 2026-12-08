# 59. Integrasi Konsumsi Key discount_percent pada Label Diskon Kartu Kelas Beranda

**Tanggal:** 27 November 2026  
**File Terdampak:**  
- `app/(dashboard)/home/page.tsx`  

---

## 1. Latar Belakang & Tujuan
Menyelaraskan konsumsi data diskon pada setiap kartu kelas di halaman Beranda (`app/(dashboard)/home/page.tsx`) agar secara langsung dan presisi mengonsumsi key `discount_percent` yang dikembalikan oleh backend Katib Cloud (endpoint `/table/all_course/:ownerId/:page`).

---

## 2. Alur Integrasi Teknis

### A. Pengambilan & Pemetaan Key `discount_percent`
- Memperbarui interface `Course` untuk mendukung `discount_percent: number | string;`.
- Mengonversi nilai secara aman menggunakan `Number(course.discount_percent)` untuk mengantisipasi tipe data numerik maupun string float dari server (misal: `55`, `45.8`, `57.16`).

### B. Standardisasi Visual Badge Diskon
- Nilai persentase diformat secara cerdas: jika bernilai bulat (misal: 70) ditampilkan apa adanya (`70% OFF`), dan jika berupa bilangan desimal (misal: 45.8 atau 57.16) dibulatkan secara proporsional menggunakan `Math.round(val)` (`46% OFF` / `57% OFF`).
- **Badge Thumbnail:** Tampil di pojok kanan atas thumbnail kartu (`absolute top-3 right-3 bg-red-500 text-white font-extrabold`).
- **Badge Harga:** Ditambahkan micro-badge diskon di samping harga coret (`line-through`) pada area footer kartu dan modal detail overview kelas.

---

## 3. Status Pengujian & Verifikasi
- TypeScript Type Checking: `npx tsc --noEmit` lolos tanpa kesalahan (Exit code 0).
- Verifikasi Data: Menampilkan diskon dengan akurat pada kelas berbayar (seperti 70% OFF, 55% OFF, 57% OFF, 46% OFF) dan tidak muncul pada kelas gratis.
