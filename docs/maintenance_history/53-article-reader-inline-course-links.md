# Riwayat Maintenance: 53 - Penyelarasan Navigasi Hyperlink Inline & Initial Chapter Query

## Informasi Umum
- **Kategori**: User Experience & Routing Synchronization
- **Tanggal**: 25 November 2026
- **File Terdampak**:
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `app/globals.css`
- **Status**: Selesai & Terverifikasi

---

## 1. Root Cause / Kebutuhan
- Article Builder menstandarkan tautan menjadi inline hyperlink (`a.ida-course-link`).
- Perlu penanganan navigasi lintas kelas (`/course/{otherSlug}?chapter={id}`) via Next.js router serta inisialisasi state materi aktif dari query parameter `?chapter={id}` saat halaman dibuka langsung.

---

## 2. Tindakan Perbaikan
- Mengintegrasikan `useRouter` pada `handleArticleClick` untuk navigasi seamless antar kelas.
- Menambahkan pembacaan parameter `?chapter=` dan `#section-` di `fetchCurriculum()` saat kurikulum selesai dimuat.
- Menambahkan aturan CSS `.prose a.ida-course-link` di `app/globals.css` untuk light & dark mode.

---

## 3. Hasil Verifikasi
- `npx tsc --noEmit` sukses (0 error).
- `npm run build` sukses (100% pass).
