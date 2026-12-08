# Riwayat Integrasi: 35 - Redesain Quiz Card & Tombol Pembahasan Soft Nuansa LMS

## 1. Informasi Modul & File Terdampak
- **Modul**: LMS Course Chapter & Student Quiz Experience
- **File Terdampak**:
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `components/course/quiz/StudentQuizModal.tsx`

---

## 2. Latar Belakang & Tujuan
Sebelumnya, komponen *Quiz Card* dan elemen terkait evaluasi kuis pada materi kursus menggunakan palet warna ungu pekat (`purple-600`, `purple-500`, gradient ungu), dan tombol pengerjaan evaluasi "Lihat Pembahasan & Riwayat" menggunakan warna gelap pekat (`bg-slate-900`) atau warna plain.

Pengguna meminta penyelarasan warna antarmuka:
1. Menghilangkan elemen warna ungu pada kartu kuis (*Quiz Card*), penanda bab (*sidebar & header*), serta tombol pengerjaan kuis.
2. Mendesain ulang tombol **"Lihat Pembahasan & Riwayat"** dan **"Lihat Pembahasan"** dengan warna *soft* yang menyatu dengan identitas visual LMS (Cyan `#00BCD4` soft, subtle border, dan ikon edukatif `history_edu`).

---

## 3. Alur Perubahan & Implementasi Visual

### A. Quiz Card & Sesi Evaluasi Materi
- Mengubah background gradient dari nuansa purple ke nuansa cyan lembut LMS:
  `bg-linear-to-br from-cyan-50/40 via-white to-slate-50/60 dark:from-cyan-950/20 dark:via-[#131620] dark:to-slate-900/40 border-cyan-100/80 dark:border-cyan-900/40`.
- Badge icon sesi kuis:
  `size-11 rounded-2xl bg-cyan-100/70 dark:bg-cyan-900/40 text-[#00BCD4] dark:text-cyan-300 border border-cyan-200/50 dark:border-cyan-800/40`.
- Subtitle sesi evaluasi:
  `text-[#00BCD4] dark:text-cyan-400 font-extrabold uppercase tracking-wider`.
- Tombol aksi utama "Mulai Kerjakan Kuis" / "Ulangi Kuis":
  `bg-[#00BCD4] hover:bg-[#00acc1] text-white shadow-lg shadow-cyan-500/25`.
- Sidebar navigation & konten header:
  Menghilangkan seluruh aksen ungu dan menyelaraskan dengan aksen cyan LMS.

### B. Tombol "Lihat Pembahasan & Riwayat" Soft Theme
- Mengganti styling tombol pada `DynamicMaterialsTab.tsx` dan `StudentQuizModal.tsx`:
  - Background: `bg-cyan-50/80 hover:bg-cyan-100/90 dark:bg-cyan-950/40 dark:hover:bg-cyan-900/60`
  - Text: `text-cyan-900 dark:text-cyan-200`
  - Border: `border border-cyan-200/80 dark:border-cyan-800/70`
  - Ikon: `<span className="material-symbols-outlined text-lg text-[#00BCD4]">history_edu</span>`
  - Shadow: `shadow-xs`

---

## 4. Status Pengujian & Verifikasi
- [x] Pencarian kata kunci warna ungu (`purple`) pada seluruh file terkait menghasilkan nol temuan.
- [x] Kontras teks dan keterbacaan tombol pembahasan telah memenuhi standar aksesibilitas WCAG.
- [x] Tampilan kartu kuis menyatu secara harmonis dengan tema LMS Inovasia.
