# 62. Standardisasi Tampilan Label Persentase Diskon Kartu Kelas Berbasis discount_percent

**Kategori:** User Interface & Data Mapping  
**Tanggal:** 27 November 2026  
**File Terdampak:**  
- `app/(dashboard)/home/page.tsx`  

---

## 1. Deskripsi Permintaan
Mengonsumsikan key `discount_percent` dari API secara langsung pada label persentase diskon (*% OFF*) di setiap kartu kelas pada halaman Beranda (`app/(dashboard)/home/page.tsx`) dan modal popup detail kelas.

---

## 2. Tindakan Implementasi
1. **Penyelarasan Tipe Data:**
   - Memastikan interface `Course` memiliki atribut `discount_percent: number | string;`.
2. **Kalkulasi & Pembulatan Rapi:**
   - Menghitung nilai numerik `Number(course.discount_percent)`.
   - Menerapkan format rapi: integer langsung ditampilkan, dan desimal dibulatkan dengan `Math.round(val)` agar badge tidak terlalu panjang atau memicu layout shift.
3. **Penyajian Ganda (Dual Placement):**
   - **Thumbnail Overlay Badge:** Posisi pojok kanan atas thumbnail (`top-3 right-3`).
   - **Price Strip Badge:** Ditampilkan bersebelahan dengan harga normal yang dicoret (`line-through`) pada informasi harga di kartu dan modal overview.
4. **Resiliensi Data:**
   - Menjamin badge tidak muncul pada kelas gratis atau kelas tanpa diskon (`discount_percent <= 0`).

---

## 3. Hasil Verifikasi
- Kompilasi TypeScript: `npx tsc --noEmit` sukses (Exit code 0).
- Verifikasi Tampilan: Kelas dengan diskon (misal: Convert Project Next.js ke Android APK `70% OFF`, Smart RFID `46% OFF`, NgodingAI Web App `57% OFF`) tampil jelas dan konsisten.
