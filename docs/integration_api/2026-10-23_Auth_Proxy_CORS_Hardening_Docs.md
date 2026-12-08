# Spesifikasi Integrasi API: Auth Proxy & CORS Hardening

**Tanggal Dokumen:** 23 Oktober 2026  
**Status:** Aktif / Terimplementasi  
**Tujuan:** Menyediakan endpoint server-side proxy untuk autentikasi login siswa (Request OTP, Verify OTP, dan Ringkasan Peserta) guna mengeliminasi blokade CORS pada domain kustom/produksi seperti `course.inovasia.co.id`.

---

## 1. Request OTP (Kirim Kode Verifikasi)

- **Method:** `POST`
- **Internal Endpoint (Next.js):** `/api/auth`
- **Upstream Target:** `${API_BASE_URL}/customer_login/${OWNER_ID}/${phone}`
- **Headers:**
  - `Accept: application/json`
  - `Content-Type: application/json`

### Request Body
```json
{
  "action": "request_otp",
  "phone": "08123456789"
}
```

### Upstream Mapping
- Nomor telepon otomatis dinormalisasi menjadi format lokal `08...`.
- Server meneruskan request via HTTP `GET` langsung ke backend Katib Cloud tanpa eksposur CORS ke browser client.

### Sample Response JSON
```json
{
  "status": "success",
  "message": "Kode OTP berhasil dikirim ke nomor WhatsApp Anda.",
  "data": {
    "status": "success"
  }
}
```

---

## 2. Verify OTP (Verifikasi & Login Sesi)

- **Method:** `POST`
- **Internal Endpoint (Next.js):** `/api/auth`
- **Upstream Target:** `${API_BASE_URL}/otp/customer_login`
- **Headers:**
  - `Accept: application/json`
  - `Content-Type: application/json`

### Request Body
```json
{
  "action": "verify_otp",
  "phone": "08123456789",
  "otp": "123456"
}
```

### Upstream Mapping
- Server meneruskan payload `{ phone, otp }` via HTTP `POST` ke backend Katib Cloud.

### Sample Response JSON
```json
{
  "status": "success",
  "message": "Login berhasil",
  "customer_id": 12345,
  "data": {
    "customer_id": 12345,
    "name": "Budi Santoso",
    "phone": "08123456789",
    "email": "budi@example.com",
    "course_ids": [101, 102]
  }
}
```

---

## 3. Participants Count (Ringkasan Total Peserta Terdaftar)

- **Method:** `GET`
- **Internal Endpoint (Next.js):** `/api/auth?action=participants`
- **Upstream Target:** `${API_BASE_URL}/table/course_customer_alls/${OWNER_ID}/1`
- **Headers:**
  - `Accept: application/json`

### Upstream Mapping
- Server meneruskan request dan menyisipkan `Authorization: Bearer ${NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN}` secara aman di server side tanpa mengekspos token privat ke browser client.

### Sample Response JSON
```json
{
  "summaryData": {
    "total_student": 1500
  }
}
```
