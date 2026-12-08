# Riwayat Integrasi: 37 - Penguatan Session Auto-Expiry 6 Jam & Realtime Watcher Halaman Kelas

## 1. Informasi Modul & File Terintegrasi
- **Modul**: Authentication Lifecycle & Course Page Security Guard
- **File Terdampak**:
  - `lib/auth.ts` (Handling fallback sesi legacy otomatis mengaktifkan expiry 6 jam)
  - `components/course/CourseAccessGuard.tsx` (Penambahan interval periodic check 30 detik, visibilitychange, dan focus listener)

---

## 2. Latar Belakang & Analisis
Sebelumnya, auto-logout 6 jam telah aktif pada dashboard rute (`/home`, `/my-class`, `/profile`), namun pada modul kelas (`/course/[id]`), pengecekan sesi hanya dieksekusi sekali saat mount. Jika seorang siswa membuka kelas dan membiarkan materi terbuka selama > 6 jam tanpa me-refresh, sesi tidak ter-logout seketika. Selain itu, sesi pengguna lama yang belum memiliki kunci `session_expires_at` perlu otomatis diinisialisasi agar langsung terlindungi.

---

## 3. Tindakan & Implementasi
1. **Fallback Auto-Initialize Legacy Session (`lib/auth.ts`)**:
   - Jika pengguna memiliki cookie token dan profil tetapi belum memiliki `session_expires_at`, sistem secara otomatis memanggil `setSessionExpiry()` agar durasi 6 jam langsung aktif terhitung sejak saat itu.
2. **Real-time Course Access Guard (`CourseAccessGuard.tsx`)**:
   - Menambahkan timer berkala 30 detik untuk mengecek status `hasActiveSession()`.
   - Menambahkan pendengar aktivitas `visibilitychange` dan `focus`.
   - Menjamin bahwa siswa yang sedang berada di dalam modul pembelajaran kelas akan otomatis di-logout dan diarahkan ke `/?reason=session_expired` jika 6 jam terlewati.

---

## 4. Status Pengujian & Verifikasi
- TypeScript Type Check: Lolos (0 error).
- Next.js Production Build: Lolos sukses 100%.
