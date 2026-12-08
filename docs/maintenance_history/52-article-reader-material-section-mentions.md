# Riwayat Maintenance: 52 - Styling Kartu Mention & Smart Navigation pada Article Reader

## Informasi Umum
- **Kategori**: User Experience & Navigation Refactor
- **Tanggal**: 25 November 2026
- **File Terdampak**:
  - `app/globals.css`
  - `components/course/tabs/DynamicMaterialsTab.tsx`
- **Status**: Selesai & Terverifikasi

---

## 1. Root Cause / Kebutuhan
- Kartu `.ida-material-mention-card` dan `.ida-section-mention-card` dari Article Builder membutuhkan isolasi CSS terhadap Tailwind `prose` agar tampilan tetap kontras dan rapi.
- Klik tautan lintas materi/section sebelumnya memicu reload browser atau mengarah ke `/article-builder` yang tidak tersedia di portal siswa.
- Heading internal pada kartu mention berpotensi mencemari daftar TOC Scrollspy.

---

## 2. Tindakan Perbaikan
- Menambahkan CSS khusus untuk `.ida-material-mention-card` dan `.ida-section-mention-card` (serta selector `data-type` terkait) di `app/globals.css`.
- Mengganti loop listener manual pada `a[href^="#"]` dengan satu delegated click handler `handleArticleClick` pada container artikel.
- Menambahkan atribut `id={`section-${mod.id}`}` pada item accordion section agar dapat dituju langsung oleh jump-link `#section-{sectionId}`.
- Mengecualikan heading di dalam kartu mention dari ekstraksi TOC.

---

## 3. Hasil Verifikasi
- `npx tsc --noEmit` sukses (0 error).
- `npm run build` sukses (100% pass).
