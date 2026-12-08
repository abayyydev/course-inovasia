# Riwayat Maintenance: 51 - Standardisasi Posisi Tanda Tangan Digital E-Sertifikat

## Informasi Umum
- **Kategori**: User Experience & Layout Precision
- **Tanggal**: 24 November 2026
- **File Terdampak**: `components/profile/CertificatesTab.tsx`
- **Dokumen Acuan**: `docs/reports/LAPORAN_PENYESUAIAN_TTD_SERTIFIKAT.md`
- **Status**: Selesai & Terverifikasi

---

## 1. Root Cause
Penggunaan `object-contain` bawaan memusatkan gambar tanda tangan di tengah vertikal container `h-24`. Karena gambar memiliki padding transparan atau variasi rasio, tanda tangan terdorong ke atas, yang sebelumnya dikompensasi secara tidak stabil dengan `scale-[1.6]` dan `translate-y-4`.

---

## 2. Tindakan Perbaikan
- Menghapus transform scale dan translate arbitrer.
- Mengubah flexbox container menjadi `items-end` dengan tinggi `h-18`.
- Menggunakan `object-bottom` pada elemen `img`.
- Menambahkan garis penanda tipis (`border-t border-slate-400/40`) di atas nama instruktur.

---

## 3. Hasil Verifikasi
- Tampilan sertifikat terbebas dari margin tanda tangan yang fluktuatif.
- Build Next.js lolos tanpa error.
