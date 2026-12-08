# Spesifikasi Integrasi API: Pendaftaran Kursus Berbayar (Sales Ads)

Dokumen ini memuat spesifikasi teknis endpoint pendaftaran kelas kursus berbayar (`/add/sales_ads`) yang diintegrasikan pada katalog kursus NgodingAI LMS dengan acuan arsitektur checkout `ngodingai-online`.

---

## 📌 Metadata Endpoint

- **Method**: `POST`
- **Endpoint**: `/add/sales_ads`
- **Base URL**:
  - Development / Staging: `https://dev.katib.cloud` (via `NEXT_PUBLIC_API_BASE_URL`)
  - Production: `https://ddimprod.katib.cloud`
- **Authentication**: `Bearer <token>` (menggunakan token profil pengguna aktif atau fallback `process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN`)
- **Headers**:
  ```http
  Authorization: Bearer DpacnJf3uEQeM7HN
  Content-Type: application/json
  ```

---

## 📦 Request Body (JSON)

Data identitas peserta (`customer_name`, `customer_phone`, `customer_email`, `domicile`) diambil langsung secara otomatis dari sesi login pengguna (`user_profile` / `useProfileLogic`).

```json
{
  "owner_id": 4409,
  "user_id": 4409,
  "pixel_id": "1092093306872713",
  "sales_type_id": 6,
  "customer_name": "Andita Urban",
  "customer_phone": "081234567890",
  "customer_email": "student@inovasia.co.id",
  "domicile": "Jakarta Selatan",
  "account_id": 0,
  "sales_detail": [
    {
      "product_id": 244104,
      "quantity": 1
    }
  ],
  "notes": "Pendaftaran LMS: NgodingAI : Membangun Web Aplikasi Dalam Waktu Singkat (Course ID: 1)",
  "meta": ""
}
```

### Penjelasan Field Request:
| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `owner_id` | `number` | Ya | ID Owner ekosistem Katib/Inovasia (`4409`). |
| `user_id` | `number` | Ya | ID Pengelola / Admin Sales (`4409`). |
| `pixel_id` | `string` | Ya | Meta Tracking Pixel (`"1092093306872713"`). |
| `sales_type_id` | `number` | Ya | Identifier tipe transaksi penjualan (`6`). |
| `customer_name` | `string` | Ya | Nama lengkap siswa dari session login (`user.nama` + `user.nama_belakang` atau `user.name`). |
| `customer_phone` | `string` | Ya | Nomor WhatsApp siswa yang dinormalisasi angka (`08...`). |
| `customer_email` | `string` | Ya | Email terdaftar siswa dari session login. |
| `domicile` | `string` | Ya | Kota / alamat domisili siswa dari session (`kota` / `alamat` / `provinsi`). |
| `account_id` | `number` | Ya | Rekening tujuan pembayaran default (`0`). |
| `sales_detail` | `array` | Ya | Daftar item yang dibeli, memuat objek `{ product_id, quantity }`. |
| `notes` | `string` | Ya | Catatan referensi judul kursus dan course_id LMS. |
| `meta` | `string` | Ya | Payload tracking tambahan (default: string kosong `""`). |

---

## 📤 Sample Responses

### 1. Pendaftaran Berhasil (`success: true`)
```json
{
  "success": true,
  "message": "Pendaftaran berhasil dibuat dengan no invoice INV-84920",
  "data": {
    "sales_id": 84920
  }
}
```
*Tindakan LMS*: Membuka tab instruksi transfer BCA (`https://inovasia.co.id/vibecoding/paytransfer.html?inv=84920&price=...`) dan menampilkan notifikasi sukses.

### 2. Pendaftaran Sebelumnya Belum Selesai (`success: false` - Pending Invoice)
```json
{
  "success": false,
  "message": "Pendaftaran sebelumnya belum di selesaikan dengan nomor INV-84920. Silakan hubungi admin atau selesaikan pembayaran.",
  "wa_contact": "https://wa.me/6287760759450?text=Halo%20Admin%20Inovasia..."
}
```
*Tindakan LMS*: Mengekstrak invoice `INV-84920`, otomatis membuka petunjuk transfer BCA atau chat konfirmasi WhatsApp, dan memberikan peringatan toast informatif.

### 3. Validasi Gagal / Error Lainnya
```json
{
  "success": false,
  "message": "Nomor WhatsApp tidak valid atau belum terdaftar."
}
```
*Tindakan LMS*: Menampilkan toast pesan kesalahan ramah pengguna agar siswa dapat memperbarui data profilnya.

---

## 🔄 Status Tombol pada Katalog Kelas
1. **Kelas Sudah Terdaftar (`isEnrolled === true`)**:
   - Tombol: **"Mulai Belajar"** -> direct route ke `/course/${course.course_id}`.
2. **Kelas Gratis (`!course.product_id` / `isFree === true`)**:
   - Tombol: **"Ambil Kelas Gratis"** -> direct enroll ke `POST /add/course_customer`.
3. **Kelas Berbayar (`course.product_id` ada dan `!isEnrolled`)**:
   - Tombol: **"Daftar Kelas"** -> eksekusi `POST /add/sales_ads` dengan data session login pengguna.
