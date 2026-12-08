# 40 — Implementasi Hit `/add/sales_ads` untuk Pendaftaran Kursus Berbayar

## 📌 Informasi Maintenance
- **Kategori**: API Integration & User Checkout Experience
- **Tanggal Pembaruan**: 2026-11-18
- **File Terdampak**:
  - [`app/(dashboard)/home/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/home/page.tsx)
  - [`types/index.ts`](file:///C:/laragon/www/ngodingai-lms/types/index.ts)
  - [`docs/integration_api/2026-11-18_Paid_Course_Sales_Ads_Specs.md`](file:///C:/laragon/www/ngodingai-lms/docs/integration_api/2026-11-18_Paid_Course_Sales_Ads_Specs.md)
  - [`docs/integration_history/40-paid-course-sales-ads-registration.md`](file:///C:/laragon/www/ngodingai-lms/docs/integration_history/40-paid-course-sales-ads-registration.md)

---

## 🔍 Root Cause / Masalah Awal
Sebelumnya, pada katalog kelas LMS, kursus berbayar yang memiliki `product_id` hanya mengarahkan klik kartu dan tombol ke URL eksternal statis (`academy-inovasia.vercel.app`). Akibatnya:
1. Siswa yang telah login di LMS harus mengisi form identitas secara manual dari awal di halaman eksternal.
2. Belum terintegrasi langsung dengan backend sales order Katib (`/add/sales_ads`).
3. Siswa yang telah memiliki hak akses kelas berbayar (`isEnrolled`) tidak selalu mendapatkan tombol **"Mulai Belajar"** secara langsung dari antarmuka kartu.

---

## 🔧 Tindakan Maintenance (Actions & Implementasi)

1. **Pengambilan Identitas Otomatis dari Sesi Login**:
   - Memanfaatkan state `user` dari `useProfileLogic()` dan cache `localStorage.getItem("user_profile")`.
   - Mengambil nama lengkap, nomor WhatsApp aktif, alamat email, serta domisili/kota tanpa memerlukan input form berulang.
2. **Pemanggilan Endpoint `/add/sales_ads`**:
   - Mengadopsi arsitektur checkout `ngodingai-online` (`checkout.js` & `api.js`).
   - Menyusun payload standar:
     ```json
     {
       "owner_id": 4409,
       "user_id": 4409,
       "pixel_id": "1092093306872713",
       "sales_type_id": 6,
       "customer_name": "...",
       "customer_phone": "08...",
       "customer_email": "...",
       "domicile": "...",
       "account_id": 0,
       "sales_detail": [{ "product_id": ..., "quantity": 1 }],
       "notes": "Pendaftaran LMS: ...",
       "meta": ""
     }
     ```
3. **Penanganan Alur Pembayaran & Pending Invoices**:
   - Jika pendaftaran sukses (`success: true`), sistem mengekstrak `sales_id` dan membuka petunjuk pembayaran transfer BCA (`https://inovasia.co.id/vibecoding/paytransfer.html?inv=...`) di tab baru.
   - Jika terdapat invoice belum selesai sebelumnya (`INV-...`), sistem mengidentifikasi nomor invoice dan menyajikan opsi lanjutan pembayaran langsung atau WhatsApp admin.
4. **Pembaruan Antarmuka & Tombol Kelas**:
   - Jika siswa sudah terdaftar (`isEnrolled === true`): tombol kartu adalah **"Mulai Belajar"** (`/course/${course.course_id}`).
   - Jika kelas gratis (`isFree === true`): tombol kartu adalah **"Ambil Kelas Gratis"** (`POST /add/course_customer`).
   - Jika kelas berbayar belum terdaftar (`isPaid === true && !isEnrolled`): tombol kartu adalah **"Daftar Kelas"** dengan state loading "Memproses Pendaftaran...".

---

## 📊 Hasil Pengujian & Verifikasi
- Pengujian kompilasi Next.js 16 (`npm run build`) berjalan lancar dengan status exit code 0 tanpa error TypeScript.
- Kontrak data `SalesAdsPayload` dan `SalesAdsResponse` terdefinisi ketat di `types/index.ts`.
