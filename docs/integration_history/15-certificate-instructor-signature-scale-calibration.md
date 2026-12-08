# DOKUMENTASI INTEGRASI: KALIBRASI SKALA TANDA TANGAN SERTIFIKAT DIGITAL
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Modul:** E-Certificate Visual Rendering & Instructor Signature Layout  
**File Terkait:**
- `components/profile/CertificatesTab.tsx`
- `docs/integration_api/2026-09-10_Quiz_Notification_Ecert_Docs.md`

---

## 1. Latar Belakang & Tujuan
Tanda tangan instruktur pada kanvas sertifikat kelulusan digital sebelumnya tampil terlalu kecil (tenggelam) dibandingkan nama instruktur di bawahnya. Hal ini terjadi karena file gambar tanda tangan (`instructor_sign` dari backend maupun asset fallback) memiliki padding transparan yang lebar di sekeliling goresan aslinya, serta pengaturan skala sebelumnya menggunakan `scale-95`. Integrasi ini mengalibrasi kembali proporsi visual tanda tangan agar tampil jelas, proporsional, dan elegan saat dilihat di browser maupun diekspor ke PDF resolusi tinggi.

---

## 2. Alur Integrasi & Kalibrasi Visual
- **Komponen Target:** `components/profile/CertificatesTab.tsx`
- **Elemen:** Tag `<img>` tanda tangan instruktur di dalam container `relative h-24 w-48 mb-1`.
- **Penyesuaian Skala & Posisi:**
  - Skala diubah dari `scale-95` menjadi `scale-[1.6]` untuk memperbesar goresan tanda tangan sebesar 160% dari batas kontainer, mengimbangi ruang kosong transparan gambar.
  - Nilai pergeseran vertikal disesuaikan menjadi `translate-y-4` agar tanda tangan duduk tepat di atas garis nama instruktur tanpa menutupi teks.
  - Filter `brightness-0 invert drop-shadow-[0_2px_4px_rgba(255,255,255,0.3)]` tetap dipertahankan untuk memastikan kontras optimal di atas latar belakang biru tua sertifikat.

---

## 3. Status Pengujian & Verifikasi
- [x] Tanda tangan instruktur tampil proporsional terhadap nama instruktur.
- [x] Goresan tanda tangan tidak menabrak teks nama maupun terpotong oleh batas container.
- [x] Render canvas dan unduhan dokumen PDF A4 tetap tajam dan proporsional.
