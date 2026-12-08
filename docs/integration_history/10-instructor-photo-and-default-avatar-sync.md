# Riwayat Integrasi #10: Penyelarasan Foto Instruktur dan Avatar Default

## Informasi Dokumen
- **Modul:** Course Detail Overview (`DynamicOverviewTab`), Catalog Home (`home/page.tsx`), & My Courses (`my-class/page.tsx`)
- **Tanggal:** 2026-10-23
- **File Terdampak / Terintegrasi:**
  - `components/course/tabs/DynamicOverviewTab.tsx`
  - `app/(dashboard)/home/page.tsx`
  - `app/(dashboard)/my-class/page.tsx`
  - `docs/integration_api/2026-10-23_Instructor_Photo_Sync_Docs.md`

---

## 1. Latar Belakang & Analisis Masalah
Pengguna melaporkan foto instruktur tidak muncul pada kartu *Overview* dan kartu *My Courses*. Melalui pengujian jaringan langsung terhadap endpoint `https://dev.katib.cloud/photo/user/1792687639884.webp`, ditemukan bahwa:
1. Katib Cloud memproteksi endpoint aset foto pengguna dan menuntut header `Authorization: Bearer <token>`. Panggilan langsung dari tag `<img>` browser menghasilkan **401 Unauthorized** (dan ECONNRESET).
2. Akibatnya event `onError` pada komponen `<Image>` langsung terpicu dan memaksa tampilan jatuh ke avatar inisial.
3. Pada halaman *My Courses* (`my-class/page.tsx`), elemen instruktur sebelumnya masih menggunakan icon teks statis `person` tanpa tag `<Image>`.

---

## 2. Tindakan Solusi Teknis
1. **Routing Melalui BFF Proxy Image:**
   Semua tautan foto instruktur (`photo` maupun `author_photo`) yang mengarah ke domain `.katib.cloud` kini secara otomatis dirutekan melalui internal Next.js proxy:
   `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`.
2. **Penerapan pada Kartu Kelas Saya (`my-class/page.tsx`):**
   - Menambahkan properti `author_photo` dan `photo` pada interface `CatalogCourse`.
   - Mengganti icon `person` dengan tag `<Image>` yang memanggil `getInstructorAvatar` berbasis proxy.
3. **Penyempurnaan pada Kartu Kursus Beranda (`home/page.tsx`):**
   - Mengarahkan `course.author_photo` / `course.photo` melalui proxy image.

---

## 3. Status Pengujian & Verifikasi
- Pengujian langsung permintaan gambar melalui proxy menghasilkan HTTP 200 dengan binary stream `image/webp`.
- Pengujian TypeScript (`npx tsc --noEmit`) lulus 100% tanpa galat.
