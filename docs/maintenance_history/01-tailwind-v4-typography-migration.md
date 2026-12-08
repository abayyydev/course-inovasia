# RIWAYAT MAINTENANCE: MIGRASI TAILWIND V4 & PLUGIN TYPOGRAPHY
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Kategori:** Styling, Linter, & Rich-Text Formatting  
**Tanggal:** September 2026  
**Commit Terkait:** `2437617`, `f5ea8d1`, `c41cf50`, `8441e4c`  
**File Terdampak:**
- `app/globals.css`
- `tailwind.config.ts`
- `components/course/tabs/DynamicOverviewTab.tsx`

---

## 1. Deskripsi Masalah & Root Cause
1. **Linter Warning Tailwind v4:** Terjadi peringatan linter CSS terkait syntax `@import "tailwindcss"` dan konfigurasi plugin pada upgrade Tailwind CSS versi 4.
2. **Unformatted HTML Content:** Teks silabus dan deskripsi materi yang diambil dari database (format HTML dari Rich Text Editor) tampil berantakan tanpa margin paragraf, tanpa penomoran list yang jelas, dan gaya tautan yang tidak terlihat.

---

## 2. Tindakan Perbaikan (Maintenance Actions)

### 2.1 Pemasangan Plugin `@tailwindcss/typography`
Menambahkan deklarasi plugin typography langsung pada berkas `app/globals.css`:
```css
@import "tailwindcss";
@plugin "@tailwindcss/typography"; /* Mengaktifkan class 'prose' agar teks HTML rapi */

@config "../tailwind.config.ts";
```

### 2.2 Penerapan Utility Class `prose`
Membungkus container deskripsi pada `DynamicOverviewTab.tsx` dengan varian `prose` yang mendukung Dark Mode:
```tsx
<div className="prose prose-slate dark:prose-invert max-w-none text-slate-600 dark:text-slate-300 leading-relaxed text-sm md:text-base">
  <div dangerouslySetInnerHTML={{ __html: courseData.tabs.overview.about }} />
</div>
```

### 2.3 Perbaikan Spacing List Item
Mengatur ulang margin vertikal pada list item HTML (`prose-li:my-1`) agar daftar silabus tidak terlalu renggang di perangkat mobile.

---

## 3. Hasil Verifikasi
- [x] Peringatan linter Tailwind v4 hilang sepenuhnya.
- [x] Teks berformat HTML dari instruktur tampil estetis, terstruktur, dan otomatis menyesuaikan warna tema (Light/Dark).
