# DOKUMENTASI INTEGRASI: MODUL AUTENTIKASI & OTP
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Modul:** Autentikasi & Sesi Pengguna  
**File Terkait:**
- `app/(auth)/page.tsx`
- `hooks/useAuthLogic.ts`
- `components/layout/SessionGuard.tsx`
- `lib/config.ts`

---

## 1. Latar Belakang & Tujuan Integrasi
Menyediakan mekanisme login tanpa kata sandi (*passwordless*) yang efisien melalui verifikasi OTP WhatsApp. Integrasi ini menghubungkan frontend Next.js dengan Katib Cloud Engine untuk memverifikasi nomor ponsel dan menetapkan hak akses kursus (`allowed_courses`) secara langsung ke browser peserta.

---

## 2. Alur Integrasi Teknis

### 2.1 Normalisasi Nomor Telepon
Sebelum dikirim ke backend Katib, nomor WhatsApp dinormalisasi menggunakan fungsi helper di `useAuthLogic.ts`:
- Input `+62812...` atau `62812...` dikonversi menjadi format lokal `0812...`.
- Karakter non-digit dibersihkan (`\D`).

```typescript
const formatPhoneNumber = (raw: string) => {
  let clean = raw.replace(/\D/g, ''); 
  if (clean.startsWith('62')) {
    clean = '0' + clean.substring(2);
  } else if (!clean.startsWith('0')) {
    clean = '0' + clean;
  }
  return clean;
};
```

### 2.2 Request Pengiriman OTP
- **Endpoint:** `GET ${baseUrl}/customer_login/${ownerId}/${cleanPhone}`
- **Respons Sukses:** Status HTTP 200 atau 201 dengan `data.status === 'success'`.
- **UI Action:** Memindahkan state form dari `phone` ke `otp` 6-digit input.

### 2.3 Verifikasi OTP & Ekstraksi Hak Akses
- **Endpoint:** `POST ${baseUrl}/otp/customer_login`
- **Payload:**
  ```json
  {
    "phone": "081234567890",
    "otp": "123456"
  }
  ```
- **Penyimpanan Sesi:**
  - `localStorage.setItem('user_profile', JSON.stringify(userProfileToSave))`
  - `localStorage.setItem('allowed_courses', JSON.stringify(allowedCourses))`
  - Cookie `auth_session` dan `token` disimpan menggunakan library `js-cookie` dengan opsi `expires: 7, secure: true, sameSite: 'lax'`.
- **Redirect:** Pengguna diarahkan secara instan ke `/home`.

---

## 3. Status Pengujian & Verifikasi
- [x] Input nomor diawali `62`, `+62`, dan `0` terformat dengan benar.
- [x] Fitur paste 6 digit kode OTP langsung mendistribusikan angka ke 6 input box.
- [x] Sesi login bertahan selama 7 hari tanpa logout mendadak.
- [x] Hak akses `allowed_courses` tersimpan dalam format Array Number di LocalStorage.
