# 63. Penghapusan Label Persentase Diskon pada Thumbnail Kartu Kelas

**Kategori:** User Interface Clean-up  
**Tanggal:** 27 November 2026  
**File Terdampak:**  
- `app/(dashboard)/home/page.tsx`  

---

## 1. Deskripsi Permintaan
Pengguna meminta penghapusan label persentase diskon (*% OFF*) yang menempel di atas thumbnail gambar kartu kelas pada halaman Beranda.

---

## 2. Tindakan Pemeliharaan
1. **Pembersihan Overlay Thumbnail:**
   - Menghapus badge persentase diskon merah di pojok kanan atas kontainer thumbnail pada kartu katalog kelas beranda.
   - Menghapus badge persentase diskon serupa pada thumbnail modal dialog overview detail kelas.
2. **Konsistensi Visual:**
   - Memastikan label persentase diskon tetap tersaji rapi dan proporsional di samping harga coret pada bagian bawah kartu.

---

## 3. Hasil Verifikasi
- Kompilasi TypeScript: `npx tsc --noEmit` sukses (Exit code 0).
- Verifikasi Visual: Gambar thumbnail bersih dari elemen teks yang menutupi gambar.
