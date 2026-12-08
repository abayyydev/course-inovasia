# Spesifikasi Integrasi: Lifecycle Sesi & Auto-Expire 6 Jam (Client-Server Proxy)

## 1. Overview
Dokumen ini mendokumentasikan spesifikasi pengelolaan sesi dan masa kedaluwarsa token otentikasi siswa pada **NgodingAI LMS**. Sesi siswa secara baku memiliki masa berlaku maksimal **6 jam** (21.600.000 ms / 0.25 hari) sejak verifikasi OTP berhasil.

---

## 2. Parameter & Konstanta Sesi Terpusat
- **Nama Cookie Sesi**: `auth_session`
- **Token Pendukung**: `token`, `api_token`
- **Durasi Sesi**: `6 jam` (`SESSION_DURATION_HOURS = 6`)
- **Cookie Expiry**: `expires: 0.25` (dihitung dalam satuan hari: 6 / 24)
- **Cookie Flags**: `path: '/'`, `secure: true`, `sameSite: 'lax'`
- **LocalStorage Key**: `session_expires_at` (Epoch milliseconds timestamp batas kedaluwarsa)

---

## 3. Alur Otentikasi & Penerbitan Sesi

### A. Verifikasi OTP Siswa
- **Method**: `POST`
- **Endpoint**: `/api/auth` (Internal Proxy ke Katib `/otp/customer_login`)
- **Request Body**:
  ```json
  {
    "action": "verify_otp",
    "phone": "081234567890",
    "otp": "123456"
  }
  ```
- **Response Sukses (200 OK)**:
  ```json
  {
    "status": "success",
    "data": {
      "customer_id": 4409,
      "nama": "Budi Santoso",
      "phone": "081234567890",
      "course_ids": [1, 2, 5]
    }
  }
  ```

### B. Prosedur Penyimpanan Sesi (Client-Side)
Saat respons berhasil diterima:
1. `localStorage.setItem('user_profile', JSON.stringify(userData))`
2. `localStorage.setItem('session_expires_at', String(Date.now() + 21600000))`
3. Simpan cookies dengan durasi `0.25` hari:
   - `auth_session` = `customerId`
   - `token` = `customerId`
   - `api_token` = `serviceToken`

---

## 4. Mekanisme Kedaluwarsa Sesi (6 Jam)

### A. Server Edge Proxy (`proxy.ts`)
- Mencegat seluruh rute terproteksi (`/home`, `/my-class`, `/profile`, `/course/*`).
- Jika cookie `auth_session` atau `token` tidak ada (telah terhapus otomatis oleh browser setelah 6 jam):
  - Mengembalikan `HTTP 307 Temporary Redirect` ke `/?reason=session_expired`.
  - Mengirim header `Cache-Control: no-store, no-cache, must-revalidate`.

### B. Client-side Realtime Watcher
- `hasActiveSession()` mengembalikan `false` jika `Date.now() > session_expires_at`.
- Listener `visibilitychange` dan interval 30 detik memicu `destroySessionAndCache()` dan navigasi `window.location.replace('/?reason=session_expired')`.

### C. Respons Tampilan Login (`/`)
- Menerima parameter `reason=session_expired`.
- Menampilkan banner peringatan keamanan:
  *"Sesi Anda Telah Berakhir. Sesi login otomatis berakhir setelah 6 jam demi keamanan akun Anda. Silakan masukkan nomor WhatsApp Anda untuk masuk kembali."*
