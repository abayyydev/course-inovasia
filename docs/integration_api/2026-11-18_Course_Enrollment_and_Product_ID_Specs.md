# Spesifikasi Integrasi: Indikator Product ID & Direct Enrollment Kelas Gratis

## 1. Overview
Dokumen ini mendokumentasikan spesifikasi logika pembedaan kelas gratis dan kelas berbayar di katalog kursus NgodingAI LMS berdasarkan ketersediaan atribut `product_id`, serta alur pendaftaran mandiri (*direct enrollment*) siswa untuk kelas gratis.

---

## 2. Struktur Data Katalog Kursus
Pada endpoint katalog seluruh kelas (`GET /table/all_course/:owner_id/:page`):
- **Kelas Gratis**:
  `product_id: null`
  Kelas tidak terhubung dengan tabel produk berbayar. Siswa yang belum terdaftar dapat langsung melakukan *enroll* tanpa proses transaksi pembayaran.
- **Kelas Berbayar**:
  `product_id: 244104` (nilai integer)
  Kelas terhubung dengan produk berbayar. Tombol mengarahkan siswa ke alur pendaftaran berbayar/landing page (`https://academy-inovasia.vercel.app/`).

---

## 3. Spesifikasi Endpoint Direct Enrollment Kelas Gratis

### Request
- **Method**: `POST`
- **Endpoint**: `/add/course_customer`
- **Headers**:
  ```http
  Content-Type: application/json
  Accept: application/json
  Authorization: Bearer <CUSTOMER_TOKEN>
  ```
- **Request Body**:
  ```json
  {
    "customer_id": 32848,
    "course_id": 16
  }
  ```

### Response
- **Status Code**: `201 Created` / `200 OK`
- **Response Body**:
  ```json
  {
    "data": {
      "success": true,
      "id": 1052,
      "message": "Course successfully added to customer."
    }
  }
  ```

---

## 4. Alur Sinkronisasi State Client-Side
Ketika respons sukses diterima:
1. Menambahkan `course_id` ke state `allowedCourseIds` secara reaktif.
2. Menyimpan daftar `allowed_courses` ke `localStorage`.
3. Memperbarui `course_ids` pada objek `user_profile` di `localStorage`.
4. Memicu custom event `ngodingai_profile_updated`.
5. Tampilan tombol pada kartu kelas langsung bertransformasi menjadi **"Mulai Belajar"** tanpa perlu me-refresh halaman (*zero-reload UX*).
