# RIWAYAT MAINTENANCE: REFACTORING MOBILE UX & POSISI TOMBOL BELAJAR
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Kategori:** User Experience, Responsive Design, & Ergonomi Mobile  
**Tanggal:** September 2026  
**Commit Terkait:** `ed3472c`, `fe62fff`, `d44a575`, `ca1539f`, `29f9670`  
**File Terdampak:**
- `components/course/CoursePlayerDynamic.tsx`
- `components/course/tabs/DynamicOverviewTab.tsx`
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `components/assignments/AssignmentTable.tsx`

---

## 1. Deskripsi Masalah & Root Cause
1. **Tombol "Mulai Belajar" Sulit Ditemukan di Mobile:** Pada versi awal, tombol utama untuk memulai materi terletak di bagian paling bawah halaman ringkasan kelas (*below the fold*). Siswa di smartphone harus menggulir sangat jauh melewati silabus panjang hanya untuk menekan tombol aksi pertama.
2. **Tabel Penugasan Terpotong:** Kolom aksi pada tabel pengumpulan tugas terpotong di layar berukuran di bawah 640px karena tidak adanya pembungkus scroll horizontal.
3. **Navigasi Tab Terpotong:** Tab pemilihan modul materi di mobile terpotong tanpa indikator bahwa tab tersebut dapat digeser horizontal.

---

## 2. Tindakan Perbaikan (Maintenance Actions)

### 2.1 Reposisi Tombol Aksi Utama ke Bagian Atas Canvas
Memindahkan tombol CTA "Mulai Belajar" ke bagian atas layar (`top canvas / header card`) sehingga langsung terlihat (*above the fold*) begitu siswa membuka ruang kelas:
- Di desktop: Tampil berdampingan dengan statistik kursus.
- Di mobile: Tampil tepat di bawah judul kelas dengan lebar penuh (`w-full`) dan padding yang ramah sentuhan jempol (`py-3.5`).

### 2.2 Gradient Scroll & Indikator Tab Mobile
Menambahkan efek bayangan transparan gradien (*subtle gradient scroll mask*) pada kontainer tab materi dan video:
```html
<div className="relative">
  <div className="overflow-x-auto no-scrollbar flex items-center gap-2 pb-2">
    {/* Tab items */}
  </div>
  {/* Gradient mask to signal more content */}
  <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white dark:from-[#13131f] pointer-events-none md:hidden" />
</div>
```

### 2.3 Pembungkusan Tabel Responsif (`overflow-x-auto`)
Menyelubungi tabel tugas `AssignmentTable.tsx` dengan container berspesifikasi `overflow-x-auto` dan menetapkan `min-w-[650px]` pada elemen `<table>` sehingga data tidak berantakan dan tetap mudah dioperasikan di layar kecil.

---

## 3. Hasil Verifikasi
- [x] Siswa mobile dapat langsung mengklik "Mulai Belajar" dalam < 1 detik setelah halaman termuat.
- [x] Navigasi antar tab terasa mulus (*swipeable*) tanpa layout shift.
- [x] Seluruh tombol aksi pada tabel penugasan (edit, hapus, link repo) dapat diakses dengan mudah di smartphone.
