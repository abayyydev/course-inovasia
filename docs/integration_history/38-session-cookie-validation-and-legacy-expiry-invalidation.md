# Riwayat Integrasi: 38 - Validasi Timestamp Sesi di Server Edge & Invalidation Sesi Legacy

## 1. Informasi Modul & File Terintegrasi
- **Modul**: Authentication, Edge Proxy Protection, Session Lifetime Enforcement
- **File Terdampak**:
  - `lib/auth.ts` (Penyimpanan `session_expires_at` pada Cookies & LocalStorage, serta pembatalan sesi tanpa timestamp)
  - `proxy.ts` (Pengecekan server-side `session_expires_at` cookie di Edge Proxy Vercel, pembersihan cookie terpusat, dan pengamanan rute publik `/`)
  - `app/(auth)/page.tsx` (Pembersihan tuntas `destroySessionAndCache` saat mendarat karena `session_expired`)

---

## 2. Analisis Root Cause Mengapa Sesi Belum Auto-Logout di Domain Vercel
Pada deploy sebelumnya di `https://course-inovasia.vercel.app/`:
1. **Server Proxy Hanya Bergantung pada Keberadaan Cookie**: `proxy.ts` sebelumnya hanya mengecek `request.cookies.get('auth_session')` tanpa membaca timestamp expiry. Pengguna yang sudah login memiliki cookie lama (dengan masa berlaku 7 hari) sehingga `proxy.ts` selalu meloloskan request.
2. **Auto-Redirect Halaman `/` ke `/home`**: Saat pengguna membuka domain utama (`https://course-inovasia.vercel.app/`), server proxy mendeteksi cookie lama dan langsung me-redirect ke `/home` sebelum client sempat mengecek expiry.
3. **Pemberian Perpanjangan Sesi Otomatis**: Pada fungsi `isSessionExpired()`, jika `session_expires_at` tidak ditemukan (kondisi sesi lama), sistem sebelumnya keliru memanggil `setSessionExpiry()` yang justru memperpanjang sesi 6 jam ke depan setiap kali halaman dibuka.

---

## 3. Tindakan & Implementasi Solusi
1. **Dual Storage Timestamp Expiry (`lib/auth.ts`)**:
   - `setSessionExpiry()` kini menulis timestamp batas 6 jam ke **LocalStorage** DAN **Cookie (`session_expires_at`)** dengan durasi 6 jam (`0.25` hari).
   - `isSessionExpired()` kini mengembalikan `true` (kedaluwarsa) jika timestamp tidak ditemukan, mewajibkan seluruh sesi lama untuk login ulang dengan aturan baru.
2. **Server-Side Expiry Enforcement (`proxy.ts`)**:
   - `proxy.ts` di Vercel Edge Runtime kini membaca cookie `session_expires_at`.
   - Jika timestamp tidak ada atau `Date.now() > sessionExpiresAt`:
     - Rute terproteksi langsung ditolak dan dialihkan ke `/?reason=session_expired`.
     - Seluruh cookies otentikasi (`auth_session`, `token`, `api_token`, `session_expires_at`) dihapus seketika di response headers.
     - Rute login `/` tidak lagi melempar ke `/home` jika sesi telah kedaluwarsa.
3. **Pembersihan Bersih di Halaman Login (`app/(auth)/page.tsx`)**:
   - Menghapus sisa profil di `localStorage` saat mendeteksi `reason=session_expired`.

---

## 4. Status Pengujian & Verifikasi
- Next.js Production Build: Lolos 100% tanpa error.
- Sesi tanpa timestamp expiry: Langsung terdeteksi kedaluwarsa dan diarahkan ke login.
- Sesi baru dengan batas 6 jam: Terverifikasi di level Server Edge dan Client-side.
