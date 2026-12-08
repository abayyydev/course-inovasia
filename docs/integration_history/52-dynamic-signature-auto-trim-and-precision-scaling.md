# Riwayat Integrasi: 52 - Dynamic Auto-Trim Bounding Box & Normalisasi Presisi Tanda Tangan E-Sertifikat

## Informasi Modul & File Terdampak
- **Modul**: Modul E-Sertifikat (Certificate Viewer & Exporter)
- **Komponen & Utilities**:
  - `lib/signature.ts` (Modul Auto-Trim Bounding Box & Background Extractor)
  - `hooks/useTrimmedSignature.ts` (Custom Hook Reaktif Pemangkas Tanda Tangan)
  - `components/profile/CertificatesTab.tsx` (Penerapan Container Presisi & Baseline Anchoring)
  - `docs/integration_api/2026-09-10_Quiz_Notification_Ecert_Docs.md`
- **Tanggal**: 24 November 2026
- **Status**: Terverifikasi & Terintegrasi

---

## 1. Latar Belakang & Masalah
Sebelumnya, tanda tangan instruktur pada kanvas sertifikat tampil sangat kecil (menciut hingga ~24px) dan mengambang jauh di atas garis pemisah nama akibat penghapusan class skala kompensasi pada commit `5b22912`. Hal ini disebabkan oleh:
1. File gambar tanda tangan instruktur (misal: kanvas 500x500 px) memiliki ruang transparan kosong bawaan sebesar 67% (tinta hanya menempati 33% tinggi gambar).
2. Perintah CSS `object-bottom` hanya menempelkan tepi terluar kanvas file gambar ke dasar kontainer, bukan coretan tinta fisiknya, sehingga tinta tetap mengambang tinggi.
3. Kebutuhan mutlak: **Bagaimanapun inputan dari instructor** (gambar rasio 1:1, margin kosong ekstra lebar, scan kertas putih solid, tanda tangan memanjang, atau cropped ketat), ukuran tanda tangan harus **selalu otomatis terkalibrasi presisi, proporsional, dan menempel rapi di atas garis nama instruktur**.

---

## 2. Alur Integrasi Teknis

### A. Dynamic Client-Side Trimmer (`lib/signature.ts`)
1. **Pemeriksaan CORS & Proxy Bypass:** Mendeteksi apakah URL berasal dari domain remote (misal: Katib Cloud) dan merutekannya via `/api/proxy-image` agar kanvas terbebas dari issue CORS taint.
2. **Pemindaian Pixel Bounding Box:**
   - Untuk PNG transparan: Mendeteksi nilai kanal alpha (`alpha > 20`) untuk menentukan batas minimal `(minX, minY, maxX, maxY)` goresan tinta.
   - Untuk scan kertas solid (JPEG): Mendeteksi luminance goresan tinta (`lum < 220`), mengubah latar putih menjadi transparan murni, dan menetapkan bounding box tinta.
3. **Pemangkasan & Caching:** Menggambar ulang area aktif ke dalam kanvas baru berdimensi pas (ditambah padding estetis 4px), lalu menyimpannya dalam `signatureCache` memori sebagai `data:image/png;base64,...`.

### B. Custom React Hook (`hooks/useTrimmedSignature.ts`)
Menyediakan interface reaktif untuk memproses `rawUrl` secara non-blocking di latar belakang dan mengembalikan `trimmedUrl` yang siap pakai.

### C. Container & Baseline Anchoring (`components/profile/CertificatesTab.tsx`)
- Container tanda tangan disesuaikan ke `relative h-20 w-52 flex items-end justify-center mb-1.5`.
- Menggunakan `object-contain object-bottom` dengan `drop-shadow` dan `brightness-0 invert`.
- Garis pemisah nama instruktur menggunakan `w-56 border-t border-slate-400/40 pt-1.5`.
- Fallback otomatis bila URL eksternal gagal memuat (`onError`) ke tanda tangan default yang juga telah di-trim secara dinamis.

---

## 3. Status Pengujian & Verifikasi
- [x] Input tanda tangan dengan margin kosong 67% otomatis dipangkas menjadi rasio 2.5:1 dan membesar proporsional (+300% dari kondisi menciut).
- [x] Jarak antara bagian bawah goresan tinta tanda tangan dan garis pemisah nama instruktur terkunci presisi di 6px – 10px.
- [x] Ekspor PDF beresolusi tinggi via `toPng` (html-to-image) berjalan mulus tanpa kendala CORS taint berkat format Data URL.
- [x] Kompatibel dengan semua jenis orientasi tanda tangan (horizontal, square, maupun vertical).
