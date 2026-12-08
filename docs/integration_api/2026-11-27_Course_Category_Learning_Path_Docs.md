# Dokumentasi Integrasi API: Master Kategori Kursus (Course Category / Learning Path)

**Tanggal:** 27 November 2026  
**Modul:** Katalog Kelas & Learning Path (`app/(dashboard)/home/page.tsx`)  
**Status Integrasi:** Aktif & Terverifikasi  

---

## 1. Deskripsi Endpoint

Endpoint ini digunakan untuk mengambil daftar kategori kelas (*learning path categories*) yang dimiliki oleh owner platform Inovasia (`ownerId = 4409`). Daftar kategori ini digunakan sebagai filter horizontal scrollable pills di halaman Beranda/Katalog Eksplorasi Kelas (`app/(dashboard)/home/page.tsx`) serupa dengan antarmuka pada `https://academy.inovasia.co.id/learning-path`.

---

## 2. Spesifikasi Endpoint

### A. Master Kategori Kursus
- **Method:** `GET`
- **Endpoint Path:** `/table/course_category/:ownerId/:page`
  - Contoh: `https://dev.katib.cloud/table/course_category/4409/1`
  - Production: `https://prod.katib.cloud/table/course_category/4409/1`
- **Request Headers:**
  ```http
  Authorization: Bearer <valid_token>
  x-service-token: <valid_token>
  Accept: application/json
  ```
- **URL Parameters:**
  - `ownerId` (number, required): ID pemilik platform (`4409`).
  - `page` (number, required): Halaman paginasi (1, 2, dst).

### B. Sample Response JSON
```json
{
  "tableData": [
    {
      "category_id": 53,
      "owner_id": 4409,
      "category_name": "IoT Project Development"
    },
    {
      "category_id": 52,
      "owner_id": 4409,
      "category_name": "E-Commerce Marketing"
    },
    {
      "category_id": 51,
      "owner_id": 4409,
      "category_name": "Personal Branding"
    },
    {
      "category_id": 50,
      "owner_id": 4409,
      "category_name": "Affiliate Marketing"
    },
    {
      "category_id": 49,
      "owner_id": 4409,
      "category_name": "Marketing Automation"
    },
    {
      "category_id": 48,
      "owner_id": 4409,
      "category_name": "Email Marketing"
    },
    {
      "category_id": 47,
      "owner_id": 4409,
      "category_name": "TikTok Marketing"
    },
    {
      "category_id": 46,
      "owner_id": 4409,
      "category_name": "Meta Ads"
    },
    {
      "category_id": 45,
      "owner_id": 4409,
      "category_name": "SEM & Google Ads"
    },
    {
      "category_id": 44,
      "owner_id": 4409,
      "category_name": "SEO"
    }
  ],
  "totalRecords": 27,
  "totalPages": 3,
  "currentPage": 1
}
```

---

## 3. Keterangan Status & Field

| Field | Tipe Data | Deskripsi |
| :--- | :--- | :--- |
| `category_id` | `number` | ID unik kategori kursus |
| `owner_id` | `number` | ID owner/organisasi pemilik kategori |
| `category_name` | `string` | Nama kategori (misal: "IoT Project Development", "Web Development") |
| `totalRecords` | `number` | Total kategori yang tersedia pada platform |
| `totalPages` | `number` | Total halaman paginasi data |
| `currentPage` | `number` | Indeks halaman aktif |

---

## 4. Pola Integrasi Client-Side

1. **Skeleton Loading Global:** Saat kategori sedang dimuat (`loadingCategories === true`), sistem merender 6 pill placeholder dengan animasi `animate-pulse` sesuai standar UI Guideline SOT.
2. **Pemuatan Paralel Multi-Halaman:** Jika `totalPages > 1`, halaman selanjutnya (2 s/d N) diambil secara asinkron menggunakan `Promise.all` untuk menghindari roundtrip berantai.
3. **Penyortiran Cerdas (Smart Sorting):** Kategori yang memiliki kelas aktif (`courseCount > 0`) diurutkan di baris terdepan, sehingga peserta dapat langsung memilih kategori yang relevan tanpa harus menggeser terlalu jauh.
4. **Resilient Filtering:** Filter kelas mendukung pencocokan ganda berbasis `category_id` dan `category_name` agar kebal terhadap inkonsistensi tipe data backend.
