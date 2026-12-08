# Dokumentasi Integrasi: Course Catalog Vertical Action Stack & Detail Overview Modal

## 1. Ringkasan
Dokumen ini merinci penyesuaian navigasi, aksi, dan modal overview pada kartu katalog kelas di halaman Home (`/home`). Fitur ini menyusun tombol aksi secara vertikal (atas-bawah) dengan lebar penuh (`w-full`) sehingga teks label tidak mengalami pemotongan/elipsis. 

Urutan tombol kartu katalog:
1. **Atas**: Tombol sekunder **"Lihat Detail Kelas"** yang membuka dialog modal popup ikhtisar materi.
2. **Bawah**: Tombol primer **CTA Utama** ("Mulai Belajar", "Ambil Kelas Gratis", atau "Daftar Kelas").

Ketika pengguna mengklik tombol "Lihat Detail Kelas" (maupun thumbnail/judul kelas), sistem tidak langsung mengarahkan ke pemutar materi kelas melainkan memunculkan dialog **Modal Popup Overview** yang memuat informasi lengkap kelas.

## 2. Endpoint Terkait

### A. Detail Metadata & Deskripsi Kelas
- **Method**: `GET`
- **Endpoint**: `/detail/course/:id`
- **Request Headers**:
  - `Accept`: `application/json`
  - `Authorization`: `Bearer <token>`
- **Response Format**:
```json
{
  "code": 200,
  "message": "Detail course retrieved successfully",
  "data": {
    "course_id": 12,
    "title": "Mastering Fullstack AI Development",
    "deskripsi": "Deskripsi lengkap materi, kurikulum, dan capaian...",
    "tools": ["Next.js", "Python", "FastAPI", "Tailwind CSS"],
    "target_audience": ["Frontend Developer", "AI Engineer"],
    "author_name": "Inovasia Team",
    "author_photo": "author.png",
    "price": 250000,
    "total_price": 250000
  }
}
```

### B. Pratinjau Silabus/Kurikulum Kelas
- **Method**: `GET`
- **Endpoint**: `/detail/course_curriculum/:id`
- **Request Headers**:
  - `Accept`: `application/json`
  - `Authorization`: `Bearer <token>`
- **Kegunaan**: Menghitung jumlah total bab (`totalSections`) dan total butir materi/video (`totalVideos`) untuk ditampilkan pada badge statistik modal.

### C. Pendaftaran Kelas Gratis & Berbayar
- **Kelas Gratis**: `POST /add/course_customer`
- **Kelas Berbayar**: `POST /add/sales_ads` (Sales Ads Order BCA / Gateway)

---

## 3. Komponen Antarmuka & UX

### A. Layout Tombol Kartu Katalog (Atas - Bawah)
```html
<div class="flex flex-col gap-2.5">
  <!-- 1. Secondary Action: Lihat Detail Kelas (Atas, w-full, membuka modal) -->
  <button type="button" class="w-full border border-slate-200 ...">
    <span class="material-symbols-outlined">visibility</span>
    <span>Lihat Detail Kelas</span>
  </button>

  <!-- 2. Primary Action CTA (Bawah, w-full, teks utuh tanpa elipsis) -->
  <button/a class="w-full bg-... py-2.5 px-4 rounded-xl ...">
    <!-- Mulai Belajar / Ambil Kelas Gratis / Daftar Kelas -->
  </button/a>
</div>
```

### B. Dialog Modal Overview
- **Aksesibilitas & Kontrol**: Mendukung tombol keyboard `Escape`, penguncian scroll latar belakang (`body overflow: hidden`), dan klik di luar kontainer (*backdrop dismiss*).
- **Struktur Konten**:
  - Header: Kategori, level kesulitan, badge status terdaftar, dan tombol close.
  - Media & Harga: Banner thumbnail responsif, harga asli tercoret & harga final / badge GRATIS.
  - Profil Instruktur: Avatar, nama pengajar, dan peran instruktur.
  - Statistik Ringkasan: Total bab/modul dan total video/artikel.
  - Deskripsi/Overview: Render teks kaya (*rich text* / formatted HTML) dengan state loading skeleton.
  - Tools & Target Audiens: Tag pil teknologi dan daftar audiens yang relevan.
  - Sticky Footer: Tombol Tutup dan tombol CTA aksi langsung di dalam modal.
