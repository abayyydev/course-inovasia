# Riwayat Maintenance: 36 - Implementasi Auto-Expire Sesi 6 Jam & Re-Login Protection

## 1. Kategori Maintenance
**Security Hardening / Session Management / Authentication Lifecycle**

---

## 2. Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal**: 13 November 2026
- **Daftar File Terdampak**:
  - `lib/auth.ts`
  - `hooks/useAuthLogic.ts`
  - `proxy.ts`
  - `app/(dashboard)/layout.tsx`
  - `components/course/CourseAccessGuard.tsx`
  - `app/(auth)/page.tsx`

---

## 3. Deskripsi Masalah / Root Cause
- Sesi otentikasi sebelumnya disetel aktif hingga 7 hari (`expires: 7` pada Cookies) dan `localStorage` menyimpan profil tanpa batas waktu.
- Kondisi ini menimbulkan celah keamanan jika perangkat siswa ditinggalkan atau digunakan di perangkat bersama (shared/public computer), karena sesi belajar tidak memiliki batas waktu operasional yang wajar.
- Tidak ada mekanisme real-time auto-logout jika tab dibiarkan terbuka melewati batas sesi.

---

## 4. Tindakan Perbaikan (Maintenance Actions)
1. **Penerapan Batas 6 Jam Terpusat**:
   - Menambahkan konstanta `SESSION_DURATION_HOURS = 6` dan `SESSION_DURATION_DAYS = 6 / 24` di `lib/auth.ts`.
   - Mengubah durasi semua cookie otentikasi (`auth_session`, `token`, `api_token`) pada `useAuthLogic.ts` dari 7 hari menjadi 6 jam (0.25 hari).
2. **Penyimpanan & Validasi Timestamp Expiry**:
   - Menambahkan fungsi `setSessionExpiry()` untuk mencatat `Date.now() + 6 jam` pada `localStorage.setItem('session_expires_at', ...)`.
   - Menambahkan fungsi `isSessionExpired()` dan menyisipkannya ke dalam `hasActiveSession()`.
   - Menyertakan penghapusan `session_expires_at` pada fungsi pembersihan `destroySessionAndCache()`.
3. **Penyisipan Real-Time Expiry Listener**:
   - Menambahkan periodic watcher (tiap 30 detik) dan event listener `visibilitychange` + `focus` di `app/(dashboard)/layout.tsx`.
   - Menyelaraskan rute pengalihan saat sesi kedaluwarsa menjadi `/?reason=session_expired`.
4. **Peningkatan UX Halaman Login**:
   - Menambahkan banner pemberitahuan pada `app/(auth)/page.tsx` jika diarahkan karena sesi 6 jam berakhir, sehingga siswa memahami mengapa sistem meminta login ulang.

---

## 5. Hasil Verifikasi & Pengujian
- Cookie otentikasi secara otomatis kedaluwarsa setelah 6 jam di peramban.
- Validasi client-side langsung memicu penghapusan sesi jika `Date.now() > session_expires_at`.
- Build Next.js 16 berhasil dikompilasi tanpa galat.
