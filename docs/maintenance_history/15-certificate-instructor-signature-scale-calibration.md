# RIWAYAT MAINTENANCE: KALIBRASI SKALA DAN POSISI TANDA TANGAN SERTIFIKAT
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Kategori:** User Interface & Visual Layout Optimization  
**Tanggal:** 23 Oktober 2026  
**File Terdampak:**
- `components/profile/CertificatesTab.tsx`
- `docs/integration_api/2026-09-10_Quiz_Notification_Ecert_Docs.md`
- `docs/integration_history/15-certificate-instructor-signature-scale-calibration.md`

---

## 1. Deskripsi Masalah & Root Cause
- **Masalah:** Tanda tangan instruktur pada tampilan canvas sertifikat digital berukuran terlalu kecil dan tidak seimbang bila disandingkan dengan nama instruktur (*Andita Urban*) yang tebal (*bold*).
- **Root Cause:** Pada refactoring sebelumnya saat integrasi URL dinamis `instructor_sign`, skala elemen `<img>` diturunkan menjadi `scale-95 translate-y-1`. Karena berkas gambar tanda tangan memiliki margin transparan bawaan yang cukup besar di dalam resolusi aslinya, `scale-95` menyusutkan luas goresan tanda tangan hingga tampak sangat kecil.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. **Pembaruan Skala Elemen (`components/profile/CertificatesTab.tsx`):**
   - Mengubah utility class Tailwind pada elemen `<img>` tanda tangan instruktur dari:
     `scale-95 translate-y-1`
     menjadi:
     `scale-[1.6] translate-y-4`
2. **Keseimbangan Tipografi dan Layout:**
   - Memastikan goresan tanda tangan menempati area visual yang cukup luas di atas blok nama tanpa tumpang tindih secara agresif dengan teks instruktur.
3. **Penyelarasan Dokumentasi API & Riwayat:**
   - Menambahkan catatan spesifikasi layout tanda tangan pada `docs/integration_api/2026-09-10_Quiz_Notification_Ecert_Docs.md`.
   - Membuat riwayat integrasi pada `docs/integration_history/15-certificate-instructor-signature-scale-calibration.md`.

---

## 3. Hasil Verifikasi
- [x] Tanda tangan instruktur kini tampil dengan ukuran yang pas dan seimbang (1.6x visual scale).
- [x] Posisi vertikal tanda tangan pas melayang di atas nama tanpa menabrak teks nama maupun teks jabatan (*Instructor*).
- [x] Fungsi unduh PDF sertifikat merender tanda tangan dengan proporsi yang sama persis seperti pratinjau kanvas.
