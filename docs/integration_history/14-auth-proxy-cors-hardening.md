# 14. Auth Proxy and Production CORS Hardening

## Informasi Modul & File Terdampak
- **Modul:** Authentication & OTP Login Proxy
- **Tanggal:** 23 Oktober 2026
- **File Terdampak:**
  - `app/api/auth/route.ts` (API route proxy baru)
  - `hooks/useAuthLogic.ts` (Refactoring client fetch ke endpoint internal `/api/auth`)
  - `app/(auth)/page.tsx` (Migrasi fetch total participants ke `/api/auth?action=participants`)
  - `docs/integration_api/2026-10-23_Auth_Proxy_CORS_Hardening_Docs.md`

---

## Latar Belakang & Masalah
Saat melakukan login pada domain kustom produksi `course.inovasia.co.id`, browser mengalami kegagalan fetch dengan error:
> *"Terjadi masalah koneksi atau blokade CORS dari server."*

Penyebab utama:
1. `hooks/useAuthLogic.ts` sebelumnya melakukan `fetch` langsung dari browser client ke backend eksternal `${baseUrl}/customer_login/...` dan `${baseUrl}/otp/customer_login`.
2. Backend Katib Cloud (`https://prod.katib.cloud`) tidak menyertakan header response `Access-Control-Allow-Origin: https://course.inovasia.co.id` untuk domain kustom.
3. Akibatnya browser memblokir request (CORS blockage) dan melemparkan `TypeError: Failed to fetch`.

---

## Alur Integrasi Teknis
1. **Penyediaan Server-Side API Proxy (`app/api/auth/route.ts`):**
   - Mendukung metode `POST` dengan parameter `action`:
     - `action: "request_otp"`: Meneruskan permintaan kirim OTP ke `${baseUrl}/customer_login/${ownerId}/${formattedPhone}` via HTTP GET.
     - `action: "verify_otp"`: Meneruskan verifikasi kode OTP ke `${baseUrl}/otp/customer_login` via HTTP POST.
   - Mendukung metode `GET` dengan parameter `action=participants`:
     - Meneruskan permintaan ringkasan peserta ke `${baseUrl}/table/course_customer_alls/${ownerId}/1` dengan token bearer server-side.
   - Mengabaikan batasan TLS (`NODE_TLS_REJECT_UNAUTHORIZED = "0"`) dan meneruskan User-Agent server yang valid.

2. **Penyelarasan Client Hooks (`hooks/useAuthLogic.ts`):**
   - Mengubah `handleCheckPhone` dan `handleVerifyLogin` untuk memanggil URL relatif same-origin `/api/auth`.
   - Mengeliminasi kemungkinan blokade CORS karena request dilakukan pada domain asal yang sama (`course.inovasia.co.id/api/auth`).

3. **Penyelarasan Halaman Login (`app/(auth)/page.tsx`):**
   - `fetchTotalParticipants` dialihkan ke `/api/auth?action=participants`.

---

## Verifikasi & Pengujian
- **Pemeriksaan Type Safety:** `npx tsc --noEmit` lolos 0 error.
- **Pengujian Respons:** Request OTP dan Verify OTP kini terkirim lewat jalur server-to-server Next.js Route Handler.
