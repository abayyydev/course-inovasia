# Riwayat Integrasi: 51 - Standardisasi dan Optimasi Posisi Tanda Tangan Digital pada E-Sertifikat

## Informasi Modul & File Terdampak
- **Modul**: Modul E-Sertifikat (Certificate Viewer & Exporter)
- **Komponen**: `components/profile/CertificatesTab.tsx`
- **Referensi Desain**: `docs/reports/LAPORAN_PENYESUAIAN_TTD_SERTIFIKAT.md`
- **Tanggal**: 24 November 2026
- **Status**: Terverifikasi & Terintegrasi

---

## 1. Latar Belakang & Tujuan
Tanda tangan (*signature*) instruktur pada template E-Sertifikat sebelumnya mengalami inkonsistensi visual di mana posisi tanda tangan tampak melayang terlalu jauh atau menabrak teks nama instruktur akibat penggunaan arbitrer `scale-[1.6]` dan `translate-y-4` dengan `object-contain` vertikal tengah.

Integrasi ini menerapkan pola *Baseline Anchoring (`object-bottom` & `items-end`)* sehingga gambar tanda tangan selalu berlabuh rapat dan presisi di atas garis nama instruktur pada template sertifikat.

---

## 2. Alur Integrasi Teknis
1. **Container Alignment**:
   Mengubah container tanda tangan dari `relative h-24 w-48 mb-1` menjadi `relative h-18 w-48 flex items-end justify-center mb-2`.
2. **Pembersihan CSS Hack**:
   Menghapus `scale-[1.6]` dan `translate-y-4` yang sebelumnya menyebabkan distorsi.
3. **Anchor Posisi Tanda Tangan**:
   Menggunakan `max-h-full max-w-full object-contain object-bottom drop-shadow-[0_2px_4px_rgba(255,255,255,0.25)] brightness-0 invert`.
4. **Baseline Divider**:
   Menambahkan batas penanda `border-t border-slate-400/40 pt-1.5` pada nama instruktur untuk memisahkan area tanda tangan dan teks secara proporsional.

---

## 3. Hasil Pengujian
- Posisi tanda tangan konsisten berjarak 8-10px di atas garis pemisah nama.
- Tidak ada teks yang tertabrak saat ukuran atau aspek rasio tanda tangan bervariasi.
- Kompatibel penuh saat diekspor menjadi PDF/gambar resolusi tinggi.
