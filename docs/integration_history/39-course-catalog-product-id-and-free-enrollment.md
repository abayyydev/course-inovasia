# Riwayat Integrasi: 39 - Aturan Tombol Katalog Kursus Berdasarkan Product ID & Direct Enrollment Kelas Gratis

## 1. Informasi Modul & File Terintegrasi
- **Modul**: Course Catalog, Free Course Direct Enrollment, Monetization Flow
- **File Terdampak**:
  - `app/(dashboard)/home/page.tsx` (Perombakan interface `Course`, penambahan handler `handleEnrollFreeCourse`, dan diferensiasi tombol aksi berdasarkan `product_id`)

---

## 2. Latar Belakang & Analisis Kebutuhan
Backend API NgodingAI LMS memperbarui struktur data katalog kelas dengan menyertakan atribut `product_id`:
- Kelas dengan `product_id: null`: Merupakan kelas gratis yang dapat langsung diikuti oleh siswa tanpa transaksi pembelian.
- Kelas dengan `product_id: <integer>`: Merupakan kelas berbayar yang mewajibkan siswa melakukan pembelian produk terlebih dahulu.

Sebelumnya, seluruh kelas yang belum terdaftar menampilkan tombol dinonaktifkan (*disabled*) bertuliskan *"Pilih Kelas"*. Pengguna menginginkan agar siswa dapat langsung mendaftarkan diri secara mandiri (*direct enroll*) pada kelas-kelas gratis ke endpoint backend `${BASE_URL}/add/course_customer`.

---

## 3. Alur Perubahan & Implementasi Teknis

### A. Evaluasi Status Kelas di Katalog
- `isEnrolled`: Siswa telah terdaftar dalam kelas (`allowedCourseIds.includes(course.course_id)`).
- `isPaid`: Kelas memiliki `product_id` valid (`course.product_id !== null && Number(course.product_id) > 0`).
- `isFree`: Kelas tidak memiliki `product_id` (`!isPaid`).

### B. Aturan Tampilan & Tombol Aksi
1. **Siswa Sudah Terdaftar (`isEnrolled === true`)**:
   - Badge Thumbnail: *"Terdaftar"* (warna emerald).
   - Tombol Aksi: **"Mulai Belajar"** -> Tautan langsung ke `/course/${course.course_id}`.
2. **Siswa Belum Terdaftar & Kelas Gratis (`!isEnrolled && isFree`)**:
   - Badge Thumbnail: *"Kelas Gratis"* (warna emerald).
   - Label Harga: **GRATIS** (text emerald-500 font-extrabold).
   - Tombol Aksi: **"Ambil Kelas Gratis"** (warna emerald dengan ikon `add_circle`).
   - Aksi: Mengirim request `POST /add/course_customer` dengan body `{ "customer_id": customerId, "course_id": courseId }`.
   - Feedback: Menampilkan spinner saat loading, toast notifikasi sukses, dan pembaruan instan state `allowedCourseIds` sehingga tombol bertransformasi langsung menjadi *"Mulai Belajar"*.
3. **Siswa Belum Terdaftar & Kelas Berbayar (`!isEnrolled && isPaid`)**:
   - Badge Thumbnail: Diskon persentase jika tersedia (`${discount_percent}% OFF`).
   - Label Harga: Harga normal dicoret + harga diskon `formatRupiah(course.total_price)`.
   - Tombol Aksi: **"Beli Kelas"** (warna gelap solid dengan ikon `shopping_cart`), mengarahkan ke tab baru landing page pembelian (`https://academy-inovasia.vercel.app/`).

---

## 4. Status Pengujian & Verifikasi
- TypeScript Type Check: Lolos tanpa error.
- Direct Enrollment API: Terhubung ke endpoint `/add/course_customer`.
- Reaktivitas UI: State `allowedCourseIds` tersinkronisasi instan ke LocalStorage dan event `ngodingai_profile_updated`.
