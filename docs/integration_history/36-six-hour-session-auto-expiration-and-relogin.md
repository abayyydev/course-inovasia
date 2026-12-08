# Riwayat Integrasi: 36 - Sesi Otomatis Berakhir Setelah 6 Jam & Wajib Login Kembali

## 1. Informasi Modul & File Terintegrasi
- **Modul**: Authentication, Session Management, Security & Route Protection
- **File Terdampak**:
  - `lib/auth.ts` (Definisi durasi sesi 6 jam terpusat: `SESSION_DURATION_HOURS`, `SESSION_DURATION_DAYS`, `isSessionExpired()`, `setSessionExpiry()`, `hasActiveSession()`, `destroySessionAndCache()`)
  - `hooks/useAuthLogic.ts` (Penyetelan masa kedaluwarsa cookie `auth_session`, `token`, `api_token` menjadi 6 jam / 0.25 hari dan penyimpanan timestamp kedaluwarsa)
  - `proxy.ts` (Next.js server edge proxy redirect ke `/?reason=session_expired` jika cookie telah kedaluwarsa)
  - `app/(dashboard)/layout.tsx` (Client-side lifecycle validator, visibility/focus listener, dan interval periodic checker 30 detik)
  - `components/course/CourseAccessGuard.tsx` (Route guard modul kelas dengan auto-redirect ke session expired)
  - `app/(auth)/page.tsx` (Penanganan query param `reason=session_expired` & penyajian banner notifikasi informatif)

---

## 2. Latar Belakang & Tujuan
Sebelumnya, sistem otentikasi NgodingAI LMS menetapkan durasi kedaluwarsa cookie hingga 7 hari (`expires: 7`) dan `localStorage` (`user_profile`) tidak memiliki batas waktu kedaluwarsa. Hal ini memungkinkan sesi pengguna tetap aktif dalam rentang waktu yang terlalu lama tanpa mewajibkan login ulang.

Kebutuhan sistem keamanan akun menghendaki agar:
1. Sesi pengguna otomatis berakhir setelah **6 jam** sejak login berhasil.
2. Seluruh cookie otentikasi dan cache identitas pengguna otomatis dibersihkan saat batas 6 jam terlewati.
3. Pengguna wajib melakukan login ulang, disertai informasi visual yang ramah di halaman masuk.

---

## 3. Alur Arsitektur & Integrasi Teknis

### A. Konstanta Sesi Terpusat (`lib/auth.ts`)
- `SESSION_DURATION_HOURS = 6`
- `SESSION_DURATION_DAYS = 6 / 24` (0.25 hari untuk konfigurasi `js-cookie`)
- `SESSION_DURATION_MS = 6 * 60 * 60 * 1000` (21.600.000 ms)
- `SESSION_EXPIRES_AT_KEY = 'session_expires_at'`

### B. Penyimpanan Sesi & Cookie (`hooks/useAuthLogic.ts`)
- Ketika verifikasi OTP berhasil:
  1. `setSessionExpiry()` mencatat `Date.now() + SESSION_DURATION_MS` ke `localStorage`.
  2. Seluruh cookie otentikasi (`auth_session`, `token`, `api_token`) diset dengan durasi `expires: SESSION_DURATION_DAYS` (6 jam).
  3. Setelah 6 jam, browser secara alami menghapus ketiga cookie ini.

### C. Validasi Multi-Layer (Server & Client)
1. **Server Proxy (`proxy.ts`)**:
   - Jika request ke rute terproteksi (`/home`, `/my-class`, `/profile`, `/course/*`) tidak menyertakan cookie (karena telah dihapus oleh browser setelah 6 jam), server mengalihkan pengguna ke `/?reason=session_expired` dengan header anti-cache ketat (`no-store`).
2. **Client Session Validator (`lib/auth.ts`)**:
   - Fungsi `hasActiveSession()` memvalidasi keberadaan token, profil, dan memastikan `!isSessionExpired()`. Jika `Date.now() > session_expires_at`, sesi dinyatakan tidak aktif.
3. **Real-time Expiry Watcher (`app/(dashboard)/layout.tsx` & `CourseAccessGuard.tsx`)**:
   - Menjalankan pemeriksaan saat halaman dimuat, saat jendela difokuskan kembali (`focus`, `visibilitychange`), dan setiap interval 30 detik.
   - Jika sesi kedaluwarsa saat tab sedang terbuka, sistem otomatis memanggil `destroySessionAndCache()` dan mengalihkan halaman ke `/?reason=session_expired`.

### D. User Experience Notifikasi (`app/(auth)/page.tsx`)
- Mendeteksi query `reason=session_expired`.
- Menampilkan alert amber ramah: *"Sesi Anda Telah Berakhir. Sesi login otomatis berakhir setelah 6 jam demi keamanan akun Anda. Silakan masukkan nomor WhatsApp Anda untuk masuk kembali."*

---

## 4. Status Pengujian & Verifikasi
- TypeScript Type Check: Lolos tanpa error.
- Validasi waktu kedaluwarsa: Rumus 6 jam teruji tepat (21.600.000 ms / 0.25 hari).
- Pembersihan total: `destroySessionAndCache()` menyapu cookie root path `/`, `localStorage`, dan `sessionStorage`.
