# Riwayat Maintenance: 52 - Perbaikan Tanda Tangan Menciut & Normalisasi Otomatis Input Instruktur

## Informasi Modul & File Terdampak
- **Kategori**: User Interface, Visual Polish & Dynamic Image Processing
- **Tanggal**: 24 November 2026
- **File Terdampak**:
  - `lib/signature.ts`
  - `hooks/useTrimmedSignature.ts`
  - `components/profile/CertificatesTab.tsx`
  - `docs/integration_api/2026-09-10_Quiz_Notification_Ecert_Docs.md`
  - `docs/integration_history/52-dynamic-signature-auto-trim-and-precision-scaling.md`

---

## 1. Deskripsi Masalah Awal & Root Cause
- **Masalah:** Pengguna melaporkan bahwa tampilan tanda tangan instruktur pada sertifikat kelulusan digital menjadi sangat kecil dan posisinya mengambang terlalu jauh di atas nama instruktur (*Andita Urban*).
- **Root Cause:**
  1. Pada commit `5b22912`, class `scale-[1.6]` dan `translate-y-4` dihapus demi standardisasi CSS tanpa mempertimbangkan bahwa file sumber tanda tangan memiliki ruang kosong transparan sebesar 67% (tinta hanya menempati 33% luas kanvas).
  2. Kontainer `h-18` (bukan utilitas standar Tailwind) membatasi tinggi dan memaksa seluruh kotak 500x500 menyusut drastis, sehingga tinggi tinta hanya tersisa ~24 piksel.
  3. Properti `object-bottom` hanya menempelkan batas luar file gambar PNG, sehingga margin transparan 148px di bagian bawah file tetap menciptakan celah kosong yang mengapung di atas garis nama.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. **Pembuatan Dynamic Client-Side Trimmer (`lib/signature.ts`):**
   - Mengimplementasikan fungsi `trimSignatureImage` yang membaca pixel kanvas tanda tangan secara client-side dan memotong bersih seluruh padding transparan berlebih (auto tight-crop).
   - Menambahkan deteksi dan eliminasi latar putih solid untuk file hasil scan kertas biasa (JPEG), mengubahnya menjadi PNG transparan siap pakai.
   - Mengintegrasikan bypass proxy `/api/proxy-image` untuk URL eksternal agar kanvas tidak terblokir oleh kebijakan CORS.
2. **Penyediaan Custom Hook (`hooks/useTrimmedSignature.ts`):**
   - Menyediakan state hook reaktif dengan caching instan di memori browser.
3. **Penyelarasan Layout Sertifikat (`components/profile/CertificatesTab.tsx`):**
   - Menetapkan ukuran kontainer tanda tangan ke `relative h-20 w-52 flex items-end justify-center mb-1.5`.
   - Mengarahkan `src` gambar tanda tangan ke data URL hasil pemangkasan (`trimmedSignature || rawSignatureUrl`).
   - Menyediakan penanganan fallback otomatis ke asset lokal bertrimming presisi bila URL tanda tangan utama gagal dimuat.

---

## 3. Hasil Pengujian & Verifikasi
- [x] Tanda tangan instruktur tampil tegas, elegan, dan proporsional (ukuran visual seimbang dengan blok nama berukuran `w-56`).
- [x] Goresan tinta tanda tangan mendarat presisi dengan jarak konstan ~6px di atas garis pemisah nama instruktur tanpa menabrak teks.
- [x] Bekerja otomatis untuk seluruh variasi format gambar tanda tangan tanpa memerlukan crop manual dari sisi instruktur.
- [x] Unduhan sertifikat PDF A4 berfungsi normal dan menghasilkan dokumen yang tajam.
