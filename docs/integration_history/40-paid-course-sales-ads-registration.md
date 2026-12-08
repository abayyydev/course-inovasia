# 40 — Integrasi Pendaftaran Kelas Berbayar via Endpoint `/add/sales_ads`

## 📋 File yang Terdampak / Terintegrasi
- [`app/(dashboard)/home/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/home/page.tsx)
- [`types/index.ts`](file:///C:/laragon/www/ngodingai-lms/types/index.ts)
- [`docs/integration_api/2026-11-18_Paid_Course_Sales_Ads_Specs.md`](file:///C:/laragon/www/ngodingai-lms/docs/integration_api/2026-11-18_Paid_Course_Sales_Ads_Specs.md)

---

## 🎯 Latar Belakang & Tujuan
Pada katalog kelas LMS, sebelumnya kelas yang berbayar (memiliki `product_id`) diarahkan secara eksternal ke landing page umum. Untuk memberikan pengalaman seamless bagi siswa yang sudah terdaftar di sistem, tombol pendaftaran kelas berbayar kini langsung mengeksekusi integrasi endpoint `/add/sales_ads` persis seperti arsitektur checkout pada proyek `ngodingai-online`, memanfaatkan data session login pengguna (nama lengkap, nomor HP, email, dan alamat/domisili) tanpa meminta pengguna mengisi form ulang. Jika kelas sudah terdaftar, tombol langsung menampilkan aksi **"Mulai Belajar"**.

---

## 🛠️ Alur Integrasi Teknis

1. **Pengecekan Status Hak Akses (`isEnrolled`)**:
   - Jika `course.course_id` terdapat pada `allowedCourseIds` (disinkronkan dari Katib backend `/list/course_customer/:id`), tombol langsung menjadi **"Mulai Belajar"** dengan tautan `/course/${course.course_id}`.
2. **Ekstraksi Data Sesi Pengguna**:
   - Sumber: `useProfileLogic()` dan fallback `localStorage.getItem("user_profile")`.
   - Data yang diambil:
     - `customer_name`: Penggabungan `nama` + `nama_belakang` atau `name`.
     - `customer_phone`: Normalisasi digit nomor WhatsApp (`08...`).
     - `customer_email`: Email pengguna aktif.
     - `domicile`: Kota/alamat/provinsi pengguna.
3. **Payload Transaksi Sales Ads**:
   - Method: `POST`
   - URL: `${BASE_URL}/add/sales_ads`
   - Payload:
     - `owner_id`: `4409`
     - `user_id`: `4409`
     - `pixel_id`: `"1092093306872713"`
     - `sales_type_id`: `6`
     - `sales_detail`: `[{ product_id: course.product_id, quantity: 1 }]`
     - `notes`: `Pendaftaran LMS: <course_title> (Course ID: <id>)`
4. **Penanganan Respons**:
   - **Sukses**: Membuka instruksi transfer BCA (`https://inovasia.co.id/vibecoding/paytransfer.html?inv=<sales_id>&price=<price>`) di tab baru dan menampilkan toast sukses.
   - **Pending Invoice Sebelumnya**: Mendeteksi pola nomor invoice `INV-...` dari pesan API atau `wa_contact`, lalu otomatis membuka panduan pembayaran transfer atau link WhatsApp admin.
   - **State Loading**: Terisolasi per kartu kursus via `registeringPaidCourseId === course.course_id`.

---

## 🧪 Verifikasi & Pengujian
- **Static Type Check**: Menambahkan interface `SalesAdsPayload`, `SalesAdsResponse`, dan `SalesAdsDetailItem` di `types/index.ts`.
- **Next.js Production Build**: Perintah `npm run build` dijalankan dan lulus 100% tanpa error TypeScript (0 build errors).
