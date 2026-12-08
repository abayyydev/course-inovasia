# Riwayat Maintenance 45: Article Reader Navigation, TOC Card, & Continuation Support

## Kategori
User Experience, Reader Typography, Navigation & Global Styles

## Tanggal Pembaruan & Daftar File Terdampak
**Tanggal:** 23 November 2026  
**File Terdampak:**
- `app/globals.css`
- `components/course/tabs/DynamicMaterialsTab.tsx`

---

## Deskripsi Masalah Awal (Root Cause)
1. **Heading Jump Tertutup Navbar**:
   Sebelumnya, ketika tautan anchor `#slug` diklik, browser menggulir langsung ke posisi elemen tanpa memperhitungkan tinggi fixed navbar LMS (`5rem`), sehingga teks heading tertutup sebagian di balik navbar.
2. **Ketiadaan Animasi Feedback**:
   Tidak ada indikator visual ketika siswa tiba di heading target setelah melompat, sehingga sulit mengenali posisi fokus bacaan.
3. **Format Khusus Article Builder**:
   Kartu daftar isi (`ida-toc-card`) dan kartu kelas lanjutan (`ida-course-continuation-card`) yang dihasilkan instruktur dari builder admin belum memiliki perlakuan styling khusus yang serasi dengan desain tema modern NgodingAI LMS.
4. **Artikel Panjang Sulit Dinavigasi**:
   Pada artikel materi berukuran panjang dengan banyak sub-bab, siswa harus melakukan scroll bolak-balik untuk menemukan topik pembahasan tertentu.

---

## Tindakan Perbaikan (Maintenance Actions)
1. **Penetapan Scroll Margins & Smooth Scroll**:
   Mengatur `scroll-behavior: smooth` dan `scroll-margin-top: 5.5rem` pada seluruh elemen ber-`[id]`.
2. **Pulse Effect Animation**:
   Menyematkan animasi highlight `:target` dengan keyframe `headingPulseEffect` yang memberikan transisi warna cyan halus selama 2.5 detik.
3. **Styling Kartu Konten Khusus**:
   Menyusun rule CSS untuk `.ida-toc-card` (border bar, background blur, ikon dan link hover) dan `.ida-course-continuation-card` (banner gradien dan tombol CTA modern).
4. **Implementasi Floating TOC & Scrollspy**:
   Menambahkan ekstraksi heading otomatis (lengkap dengan fallback slugifier), Scrollspy listener aktif, floating trigger button, serta Slide-Over Drawer TOC pada `DynamicMaterialsTab.tsx`.

---

## Hasil Verifikasi & Pengujian
- `npm run build`: Kompilasi sukses tanpa error (exit code 0).
- Navigasi anchor melompat tepat di bawah navbar dan animasi highlight menyala mulus.
- Drawer TOC melacak posisi scroll siswa secara real-time dan merespons klik dengan smooth scroll.
