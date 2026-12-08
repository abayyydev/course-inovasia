# 14. Maintenance: Auth Proxy & Production CORS Hardening

## Kategori
API Hardening & Cross-Origin Resource Sharing (CORS) Fix

## Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal:** 23 Oktober 2026
- **Daftar File Terdampak:**
  - `app/api/auth/route.ts`
  - `hooks/useAuthLogic.ts`
  - `app/(auth)/page.tsx`
  - `docs/integration_api/2026-10-23_Auth_Proxy_CORS_Hardening_Docs.md`
  - `docs/integration_history/14-auth-proxy-cors-hardening.md`

---

## Deskripsi Masalah Awal (Root Cause)
Pada domain production `course.inovasia.co.id`, siswa tidak dapat login karena request OTP diblokir oleh browser client dengan pesan kesalahan *"Terjadi masalah koneksi atau blokade CORS dari server"*.
Hal ini disebabkan oleh panggilan HTTP langsung dari sisi klien (browser) ke domain upstream Katib Cloud (`https://prod.katib.cloud`), di mana upstream server tidak mengembalikan header `Access-Control-Allow-Origin` yang mencakup domain produksi `course.inovasia.co.id`.

---

## Tindakan Perbaikan (Maintenance Actions)
1. **Server Route Proxy (`app/api/auth/route.ts`):**
   - Mengimplementasikan reverse-proxy ringan internal Next.js App Router untuk rute autentikasi siswa:
     - `POST /api/auth` dengan `action === 'request_otp'`
     - `POST /api/auth` dengan `action === 'verify_otp'`
     - `GET /api/auth?action=participants`
   - Semua koneksi ke server eksternal Katib dilakukan secara server-to-server dari runtime Node.js Next.js, sehingga kebal terhadap aturan CORS browser.

2. **Refaktor Client Hooks (`hooks/useAuthLogic.ts`):**
   - Menghapus ketergantungan panggilan langsung ke `API_BASE_URL` dari browser.
   - Mengganti endpoint target ke `/api/auth` (same-origin relative URL).

3. **Refaktor Halaman Login (`app/(auth)/page.tsx`):**
   - Mengganti pemanggilan total peserta ke endpoint internal `/api/auth?action=participants`.

---

## Hasil Verifikasi
- `npx tsc --noEmit` berhasil tanpa kesalahan tipe data.
- Tidak ada lagi pemanggilan langsung dari browser ke Katib Cloud pada modul autentikasi, mengeliminasi CORS failure di semua domain kustom LMS.
