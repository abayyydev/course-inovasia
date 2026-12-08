# Riwayat Integrasi 45: Dukungan TOC, Heading Anchor, dan Banner Kelas Lanjutan

## Modul & File Terdampak
- `app/globals.css`
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `docs/integration_api/2026-11-23_Article_TOC_and_Course_Continuation_Card_Docs.md`

---

## Latar Belakang & Tujuan
Dari sisi Admin / Article Builder (Instruktur), telah dirilis fitur penulisan materi baru:
1. Heading artikel (`<h1>` - `<h6>`) otomatis memiliki atribut `id` slug.
2. Instruktur dapat menyisipkan kartu navigasi Daftar Isi (`ida-toc-card`).
3. Instruktur dapat menyisipkan kartu banner kelas lanjutan (`ida-course-continuation-card`).

Integrasi ini bertujuan mengoptimalkan pengalaman belajar siswa pada NgodingAI LMS dengan:
- Dukungan global CSS `scroll-behavior: smooth` dan offset `scroll-margin-top: 5.5rem` agar lompatan heading tidak tertutup navbar.
- Efek highlight animasi pulse cyan saat siswa mendarat di heading target anchor (`:target`).
- Styling modern, responsif, dan dark mode friendly untuk container `.ida-toc-card` dan `.ida-course-continuation-card`.
- Penambahan Floating Table of Contents (TOC) Widget lengkap dengan Scrollspy yang secara dinamis melacak heading aktif saat siswa membaca artikel.

---

## Alur Integrasi Teknis
1. **Global Styles (`app/globals.css`)**:
   - Menambahkan aturan `html { scroll-behavior: smooth; }`.
   - Menambahkan aturan `[id] { scroll-margin-top: 5.5rem; }`.
   - Menambahkan `@keyframes headingPulseEffect` dan selektor `:target`.
   - Menambahkan styling lengkap untuk `.ida-toc-card` dan `.ida-course-continuation-card`.
2. **Article Reader Logic & UI (`DynamicMaterialsTab.tsx`)**:
   - Mengekstrak elemen heading dari container artikel secara otomatis (dengan fallback auto-slug jika materi lama).
   - Memasang click handler smooth scrolling pada tautan jump-link `#` di dalam konten artikel.
   - Mengimplementasikan Scrollspy scroll listener untuk mendeteksi posisi aktif heading di viewport.
   - Menambahkan tombol kontrol "Daftar Isi" di header artikel dan tombol floating di pojok kanan bawah.
   - Menyediakan Slide-Over Drawer TOC interaktif yang memudahkan navigasi melompat ke bagian materi manapun.

---

## Status Pengujian & Verifikasi
- **Production Build Next.js (`npm run build`)**: Lulus 100% dengan exit code 0.
- **Scroll & Jump Behavior**: Navigasi anchor melompat mulus dengan offset pas dan efek pulse highlight aktif.
