# 58. Integrasi Deduplikasi Kategori & Standardisasi Ukuran Fiks Kartu Kelas Tanpa Elipsis

**Tanggal:** 27 November 2026  
**File Terdampak:**  
- `app/(dashboard)/home/page.tsx`  

---

## 1. Latar Belakang & Masalah
1. **Duplikasi Kategori:** Pada database backend Katib Cloud, tabel `course_category` memiliki entri ganda untuk nama kategori yang sama (misal: *E-Commerce Marketing*, *Meta Ads*, *SEO*, dll.). Akibatnya pill kategori pada antarmuka muncul ganda.
2. **Kerapian Ukuran Kartu (Card Sizing):** Judul kelas sebelumnya menggunakan `line-clamp-2` (memotong teks dengan elipsis `...`), dan tinggi kartu bervariasi antar baris tergantung panjang nama kelas. Pengguna meminta ukuran kartu dibuat fiks seragam dan nama kelas ditampilkan utuh tanpa pemotongan.

---

## 2. Alur Integrasi & Solusi Teknis

### A. Deduplikasi Kategori Backend
- Pada fungsi `fetchCategories`, dilakukan proses normalisasi dan deduplikasi berbasis `Set<string>` pada `cat.category_name.trim().toLowerCase()`.
- Menghilangkan 26 data duplikat dari backend, menyisakan kategori unik bersih tanpa duplikasi pada pill bar dan modal dialog filter.
- Memperbarui `courseCounts` agar menghitung kelas secara akurat baik melalui pencocokan `category_id` maupun `category_name`.

### B. Desain Kartu Fiks & Teks Utuh (UI/UX Pro Max)
- Menghilangkan properti `line-clamp-2` pada judul kelas (`<h3>`), sehingga judul dapat tampil utuh hingga 3–4 baris tanpa elipsis.
- Menetapkan wadah judul dengan ketinggian minimum `min-h-[4.25rem]` agar kartu dengan judul pendek tetap sejajar dengan kartu ber-judul panjang.
- Mengatur tinggi kartu secara seragam dan fiks pada grid (`h-[520px]`) dengan `flex flex-col flex-1 justify-between`.
- Mengunci bagian bawah (*Instructor info*, harga, tombol *"Lihat Detail"*, dan CTA *"Mulai Belajar/Ambil Kelas"*) di dasar kartu (`mt-auto`) sehingga seluruh tombol dan harga sejajar sempurna secara horizontal di seluruh kartu.
- Menyesuaikan skeleton loading placeholder menjadi `h-[520px]` untuk mencegah *Cumulative Layout Shift* (CLS).

---

## 3. Status Pengujian & Verifikasi
- TypeScript Check: `npx tsc --noEmit` sukses (Exit code 0).
- Verifikasi Visual: Tidak ada lagi pill kategori yang berulang, seluruh judul kelas tampil utuh, dan tinggi kartu presisi seragam di seluruh grid.
