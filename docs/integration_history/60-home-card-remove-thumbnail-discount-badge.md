# 60. Penghapusan Badge Label Diskon pada Thumbnail Kartu Kelas Beranda

**Tanggal:** 27 November 2026  
**File Terdampak:**  
- `app/(dashboard)/home/page.tsx`  

---

## 1. Latar Belakang & Tujuan
Menghapus badge overlay persentase diskon (*% OFF*) yang sebelumnya berada di pojok kanan atas thumbnail kartu kelas pada halaman Beranda (`app/(dashboard)/home/page.tsx`) dan modal detail overview kelas. Hal ini bertujuan agar thumbnail visual kelas terlihat lebih bersih, tidak terhalang oleh label overlay, mengingat informasi persentase diskon kini telah disajikan secara rapi berdampingan dengan harga normal coret pada area harga kartu.

---

## 2. Alur Perubahan
- Menghapus elemen `<div className="absolute top-3 right-3 bg-red-500 ...">` dari thumbnail kartu kelas.
- Menghapus badge serupa dari thumbnail pada modal pop-up overview kelas.
- Mempertahankan label diskon persentase (`discount_percent`) pada section harga (*price strip*) di samping harga coret (`line-through`).

---

## 3. Status Pengujian & Verifikasi
- TypeScript Type Checking: `npx tsc --noEmit` sukses (Exit code 0).
- Verifikasi Tampilan: Thumbnail kartu bersih dari badge overlay merah, dan persentase diskon tetap informatif di area harga.
