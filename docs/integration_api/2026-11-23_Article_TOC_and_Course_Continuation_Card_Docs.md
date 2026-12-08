# Dokumentasi Integrasi API & Styling — Table of Contents (TOC) & Kartu Kelas Lanjutan Materi Artikel

**Tanggal:** 23 November 2026  
**Modul:** Article Reader, Smooth Scrolling, Table of Contents (TOC), Course Continuation Card, Scrollspy  
**Target:** Menyelaraskan tampilan pembaca artikel LMS dengan fitur terbaru dari Article Builder (Instruktur): slug heading id, kartu navigasi daftar isi (`ida-toc-card`), banner kelas lanjutan (`ida-course-continuation-card`), serta floating sidebar TOC dengan Scrollspy yang 100% rata kiri dan identik dengan instructor preview.

---

## 1. Spesifikasi Elemen HTML dari Article Builder

### A. Heading Berbasis Slug ID & Target Flash Animation
Seluruh heading (`<h1>` - `<h6>`) yang dihasilkan instruktur memuat atribut `id` berbasis slug:
```html
<h2 id="alur-arsitektur-dan-routing">Alur Arsitektur dan Routing</h2>
```
- **Fallback Client-Side LMS**: Jika materi lama belum memiliki atribut `id`, komponen `DynamicMaterialsTab` secara otomatis mengekstrak teks heading dan men-generate slug ID unik (`heading.id = slugify(text)`) saat komponen di-mount.
- **Scroll Margin Offset**: `scroll-margin-top: 100px !important;` (atau `5.5rem`) mencegah heading tertutup oleh navbar saat navigasi melompat.
- **Heading Flash Effect**: Saat siswa mendarat pada target anchor (`:target` atau class `.heading-landing-target`), elemen heading mendapatkan efek animasi flash (`headingFlashEffect`) identik dengan Article Builder:
```css
@keyframes headingFlashEffect {
  0% {
    background-color: rgba(0, 188, 212, 0.35);
    box-shadow: 0 0 0 8px rgba(0, 188, 212, 0.35);
    border-radius: 12px;
  }
  60% {
    background-color: rgba(0, 188, 212, 0.12);
    box-shadow: 0 0 0 4px rgba(0, 188, 212, 0.15);
    border-radius: 12px;
  }
  100% {
    background-color: transparent;
    box-shadow: none;
  }
}
```

---

### B. Kartu Daftar Isi Materi (`ida-toc-card`)
Container kartu navigasi daftar isi yang disisipkan instruktur langsung di dalam naskah artikel:
```html
<div data-type="toc-card" class="ida-toc-card not-prose my-8 p-5 sm:p-6 rounded-3xl bg-linear-to-br from-cyan-50/90 via-white to-slate-50 dark:from-slate-900/90 dark:via-[#16202e] dark:to-slate-900/90 border-2 border-cyan-500/30 dark:border-cyan-500/20 shadow-xl shadow-cyan-500/5" style="list-style: none !important;">
  <div class="flex items-center justify-between pb-3 mb-3 border-b border-cyan-100 dark:border-slate-800">
    <div class="flex items-center gap-2 text-cyan-600 dark:text-[#00BCD4] font-extrabold text-sm select-none">
      <svg class="w-5 h-5 text-[#00BCD4] shrink-0" ...></svg>
      <span>Daftar Isi Materi (TOC)</span>
    </div>
    <span class="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300">
      3 Bagian
    </span>
  </div>
  <ul class="p-0 m-0 space-y-1 list-none">
    <li class="my-1 list-none font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm mt-1.5">
      <a href="#pengantar" class="hover:text-[#00BCD4] transition-all flex items-center justify-between w-full py-1.5 px-2 rounded-xl hover:bg-cyan-500/10 no-underline text-inherit group cursor-pointer">
        <div class="flex items-center gap-2 min-w-0">
          <span class="size-2 rounded-full shrink-0" style="background-color: #00BCD4;"></span>
          <span class="underline underline-offset-4 decoration-cyan-500/30 group-hover:decoration-[#00BCD4] group-hover:text-[#00BCD4] truncate">Pengantar</span>
        </div>
        <svg class="w-3.5 h-3.5 text-slate-400 group-hover:text-[#00BCD4] shrink-0 ml-2" ...></svg>
      </a>
    </li>
  </ul>
</div>
```
- **Tampilan Visual & Anti-Rata Tengah**:
  - `text-align: left !important;` diberlakukan pada container, list, item, dan seluruh children agar tidak terdistorsi oleh selektor perataan tengah.
  - Setiap tautan `<a>` mempertahankan lebar `width: 100% !important; display: flex !important; justify-content: space-between !important;` agar teks judul bab berada rapi di sisi kiri dan ikon chevron panah miring tetap berada di sisi kanan kartu.
  - Bullet disc bawaan dihapus dan tidak ada pseudo-element `::before` buatan yang menimpa dot bullet asli builder.

---

### C. Kartu Kelas Lanjutan (`ida-course-continuation-card`)
Container banner promosi dan kelanjutan kelas berikutnya:
```html
<div data-type="course-continuation" data-course-id="12" data-course-slug="mastering-nextjs" class="ida-course-continuation-card not-prose my-8 p-6 sm:p-7 rounded-3xl bg-slate-900 border-2 border-cyan-500/40 text-white shadow-2xl flex flex-col md:flex-row items-center gap-6">
  ...
</div>
```
- Menjaga layout flex horizontal di desktop dan vertikal di mobile dengan tombol CTA cyan berkontras tinggi (`#020617` text pada background cyan gradient).

---

## 2. Fitur Floating Sidebar TOC (Scrollspy)

Komponen [`DynamicMaterialsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/DynamicMaterialsTab.tsx):
- Mengekstrak heading konten artikel dan mengecualikan heading internal kartu (`.ida-toc-card` dan `.ida-course-continuation-card`).
- Menyediakan floating action button, top header control, dan Slide-Over Drawer dengan Scrollspy aktif.
- Memicu transisi kelas `.heading-landing-target` saat melompat.
