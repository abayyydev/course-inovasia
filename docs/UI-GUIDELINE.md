# UI/UX DESIGN GUIDELINE & DESIGN SYSTEM
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Document Version:** 1.0.0  
**Status:** Approved / Source of Truth (SOT)  
**Author:** Lead UI/UX Designer & Frontend Architect  
**Tech Implementation:** Tailwind CSS v4, PostCSS, Google Fonts (DM Sans & Manrope), CSS Variables

---

## 1. Design Philosophy & Visual Identity

Platform NgodingAI LMS mengusung estetika **"Modern Tech & Cyber-Educational"** — memadukan kecanggihan antarmuka *modern developer tools* (VS Code / Linear style) dengan kehangatan dan kejelasan platform edukasi interaktif.

### Pilar Desain Utama:
1. **Rich Aesthetics & Visual Depth:** Menghindari tampilan flat yang membosankan dengan memanfaatkan *mesh gradients*, kedalaman bayangan berlapis (*layered soft shadows*), dan aksen *glassmorphism*.
2. **Clarity & Cognitive Ease:** Tipografi yang tegas, hierarki visual yang kontras, serta tata letak tombol aksi yang konsisten membantu pelajar fokus pada substansi materi.
3. **Micro-Interactions:** Setiap interaksi pengguna (hover tombol, klik tab, status loading, transisi modal) disertai umpan balik visual yang halus (skala 95% saat ditekan, transisi 200ms).
4. **Resilient Dark & Light Modes:** Mendukung kenyamanan mata saat sesi belajar malam hari dengan kontras teks dan latar belakang yang memenuhi standar aksesibilitas WCAG 2.1 AA.

---

## 2. Color Palette & Token System

### 2.1 Core Brand Colors

| Token Name | Hex Code | Tampilan / Deskripsi | Peruntukan Utama |
| :--- | :--- | :--- | :--- |
| `primary` | `#4040d4` | ![#4040d4](https://placehold.co/15x15/4040d4/4040d4.png) Royal Tech Blue | Tombol aksi utama, tautan aktif, aksen brand. |
| `primary-dark` | `#3030b0` | ![#3030b0](https://placehold.co/15x15/3030b0/3030b0.png) Deep Indigo | Hover state tombol utama, active state sidebar. |
| `teal-accent` | `#00BCD4` | ![#00BCD4](https://placehold.co/15x15/00BCD4/00BCD4.png) Electric Cyan | Tombol aksi upselling ("Daftar Kelas"), progress bar, badge khusus. |
| `background-light` | `#f8f9fc` | ![#f8f9fc](https://placehold.co/15x15/f8f9fc/f8f9fc.png) Soft Ice Blue | Latar belakang halaman di tema terang (Light Mode). |
| `background-dark` | `#13131f` | ![#13131f](https://placehold.co/15x15/13131f/13131f.png) Deep Space Blue | Latar belakang halaman di tema gelap (Dark Mode). |
| `surface-dark` | `#1c1c2e` | ![#1c1c2e](https://placehold.co/15x15/1c1c2e/1c1c2e.png) Midnight Navy | Kartu konten, modal, container di tema gelap. |

### 2.2 Functional & Feedback Colors

| Tipe Status | Hex Code | Peruntukan |
| :--- | :--- | :--- |
| **Success** | `#10b981` (Emerald 500) | Toast notifikasi sukses, status "Tuntas", centang materi. |
| **Warning** | `#f59e0b` (Amber 500) | Peringatan tenggat waktu tugas, badge "Menengah". |
| **Error / Danger** | `#ef4444` (Red 500) | Toast gagal, modal konfirmasi hapus tugas, form invalid. |
| **Info** | `#3b82f6` (Blue 500) | Toast informasi edukatif, badge level "Pemula". |

### 2.3 Special Effects & Gradient Tokens

```css
/* Glassmorphism Panel */
.glass-panel {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(12px);
}
.dark .glass-panel {
  background: rgba(28, 28, 46, 0.95);
}

/* Cyber Mesh Gradient Background */
.mesh-gradient {
  background-color: #f6f6f8;
  background-image: 
    radial-gradient(at 0% 0%, hsla(253,16%,7%,1) 0, transparent 50%), 
    radial-gradient(at 50% 0%, hsla(242,65%,44%,1) 0, transparent 50%), 
    radial-gradient(at 100% 0%, hsla(338,22%,25%,1) 0, transparent 50%);
}
.dark .mesh-gradient {
  background-color: #13131f;
  background-image: 
    radial-gradient(at 10% 30%, hsla(242, 65%, 44%, 0.25) 0px, transparent 50%),
    radial-gradient(at 90% 10%, hsla(260, 60%, 60%, 0.15) 0px, transparent 50%);
}

/* Custom Shadows */
box-shadow-soft: 0 20px 40px -10px rgba(64, 64, 212, 0.15);
box-shadow-glow: 0 0 40px -10px rgba(64, 64, 212, 0.3);
```

---

## 3. Typography System

Menggunakan kombinasi harmonis antara **DM Sans** (Humanist Sans-serif untuk Heading & Brand) dan **Manrope / Inter** (Ultra-readable Sans-serif untuk UI Elements & Body Text).

| Elemen Tipografi | Font Family | Size | Weight | Line Height | Penggunaan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display / H1** | DM Sans | `32px` (2rem) - `40px` (2.5rem) | 800 (ExtraBold) | 1.15 | Judul kelas, hero section login |
| **Heading 2 / H2** | DM Sans | `24px` (1.5rem) - `28px` (1.75rem) | 700 (Bold) | 1.25 | Judul kartu, header section, modal title |
| **Heading 3 / H3** | DM Sans | `18px` (1.125rem) - `20px` (1.25rem)| 600 (SemiBold) | 1.3 | Judul tab, nama instruktur, label card |
| **Body Regular** | Manrope | `14px` (0.875rem) - `16px` (1rem) | 400 (Regular) | 1.6 | Paragraf materi, deskripsi kelas |
| **Body Bold / Medium**| Manrope | `14px` (0.875rem) | 500 / 600 | 1.5 | Label form input, isi tabel, status badge |
| **Caption / Footnote**| Manrope | `12px` (0.75rem) | 500 (Medium) | 1.4 | Tanggal, metadata, watermark sertifikat |

### Rich-Text Content (`prose` Styling)
Untuk teks silabus, deskripsi materi, dan artikel instruktur yang mengandung tag HTML, wajib dibungkus dengan kelas:
```html
<div className="prose prose-slate dark:prose-invert max-w-none prose-headings:font-bold prose-a:text-[#00BCD4] prose-li:my-1">
  {/* Konten HTML dari database/API */}
</div>
```

---

## 4. UI Components & Interaction Standards

### 4.1 Tombol (Button System)
- **Primary Action (`bg-[#4040d4]`):**
  - Padding: `px-6 py-3`
  - Border Radius: `rounded-xl` (12px)
  - Hover: `hover:bg-[#3030b0] hover:shadow-lg transition-all duration-200`
  - Active: `active:scale-95`
- **Upselling Action (`bg-[#00BCD4]`):**
  - Padding: `px-8 py-3.5`
  - Visual: Disertai ikon keranjang/petir, efek shadow glow `shadow-cyan-500/20`
- **Danger Action (`bg-red-500`):**
  - Digunakan untuk konfirmasi hapus tugas.
- **Secondary / Ghost:**
  - Border: `border border-slate-200 dark:border-slate-700`
  - Background: `bg-white dark:bg-slate-800`

### 4.2 Form Input & Bidang Entri
- **Input Text & Dropdown:**
  - Border radius `rounded-xl`, padding `px-4 py-3`, teks `text-sm`.
  - Border default: `border-slate-200 dark:border-slate-700`.
  - Focus state: `focus:ring-2 focus:ring-[#4040d4] focus:border-transparent outline-none`.
- **Kotak OTP Terpisah (6 Digit):**
  - Ukuran: `w-12 h-14 md:w-14 md:h-16`.
  - Tipografi: `text-2xl font-bold text-center`.
  - Efek: Border menyala saat aktif, perpindahan otomatis ke digit berikutnya.

### 4.3 Modal & Dialog
- **Backdrop:** `bg-black/60 backdrop-blur-sm z-50 fixed inset-0 flex items-center justify-center p-4`.
- **Card Container:** `bg-white dark:bg-[#1c1c2e] rounded-2xl max-w-lg w-full border border-slate-100 dark:border-slate-800 shadow-2xl p-6`.
- **Animasi:** `animate-in fade-in zoom-in-95 duration-200`.

### 4.4 Sistem Notifikasi (Toast Notification)
Dikelola melalui `ToastProvider` global dengan penempatan sudut kanan atas (`top-5 right-5 z-50`):
- **Success:** Icon checkmark hijau, background lembut berborder, durasi 3.5 detik.
- **Error:** Icon silang merah dengan deskripsi masalah yang jelas.
- **Loading:** Spinner berputar berkecepatan 1s, tidak auto-dismiss hingga proses selesai.

### 4.5 Standar Skeleton Loading Global (Tabel, Halaman, Tab, Kartu & Modal)
- Seluruh state pemuatan data/konten (**tabel data `<table>`, halaman penuh, tab konten, grid kartu, daftar notifikasi, maupun isi modal**) **WAJIB** menggunakan **Skeleton Loading** (`animate-pulse` dengan placeholder blok `bg-slate-200 dark:bg-slate-800` dan `bg-slate-100 dark:bg-slate-800/70`), dan **DILARANG** menggunakan spinner lingkaran terpusat.
- Untuk komponen tabel (`<table>`), wajib merender **3–5 baris skeleton** yang meniru struktur kolom aktual tabel.
- Untuk halaman, tab, kartu, dan modal, bentuk skeleton wajib mencerminkan proporsi layout aktual (header, sidebar, grid kartu, blok teks, atau opsi soal) untuk mencegah *layout shift* (CLS) serta mendukung Light & Dark Mode.
- **Pengecualian**: Micro-spinner (`animate-spin`) hanya diperbolehkan sebagai indikator aksi di dalam tombol (*submit/processing*), ikon tombol *refresh*, atau notifikasi *Toast* loading.

---

## 5. Responsive Design & Layout Guidelines

| Breakpoint | Target Layar | Penyesuaian Tata Letak |
| :--- | :--- | :--- |
| **Mobile (`< 640px`)** | Smartphone Portrait | Sidebar bertransformasi menjadi bottom navigation / hamburger drawer. Tombol aksi ditempatkan melayang (*floating bottom* / *sticky top*) agar mudah dijangkau satu tangan. |
| **Tablet (`640px - 1024px`)** | iPad / Android Tablet | Grid katalog kursus 2 kolom, tabel penugasan dapat digeser secara horizontal (*horizontal scroll wrapper*). |
| **Desktop (`> 1024px`)** | Laptop & Monitor Luas | Sidebar statis di sebelah kiri (lebar `w-64`), konten utama mengisi ruang sisa, grid katalog 3-4 kolom. |

---

## 6. Aksesibilitas (a11y) & UX Heuristics
1. **Visual Feedback:** Setiap form input wajib menyertakan label deskriptif atau pesan error kontekstual di bawah bidang input.
2. **Keyboard Navigation:** Dukungan penuh tombol `Tab`, `Enter`, dan `Escape` untuk menutup modal.
3. **Touch Targets:** Seluruh elemen interaktif pada versi mobile memiliki area sentuh minimal `44x44px`.
