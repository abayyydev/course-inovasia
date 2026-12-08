# Riwayat Maintenance #16: Post-Logout Back Navigation Guard & Session Protection

## 1. Kategori
Security Hardening, Session Lifecycle Management, Next.js 16 Proxy Integration & Anti-BFCache Architecture.

## 2. Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal**: 2026-11-02
- **Daftar File Terdampak**:
  - `proxy.ts` *(Baru)*
  - `lib/auth.ts` *(Baru)*
  - `components/layout/SessionGuard.tsx`
  - `app/(dashboard)/layout.tsx`
  - `hooks/useProfileLogic.ts`
  - `hooks/useAuthLogic.ts`
  - `app/(auth)/page.tsx`
  - `components/course/CourseAccessGuard.tsx`

## 3. Deskripsi Masalah Awal & Root Cause
- **Masalah**: Setelah proses logout diselesaikan, menekan tombol **Back** pada peramban memungkinkan pengguna kembali ke dashboard dan melihat komponen UI sebelumnya.
- **Root Cause**:
  1. Ketiadaan middleware/proxy Next.js yang memvalidasi cookie otentikasi di sisi server sebelum dokumen dikirim ke peramban.
  2. Penggunaan `router.push('/')` menambahkan halaman login ke dalam history stack alih-alih menggantikan riwayat URL (`replace`), sehingga tombol Back browser masih mengarah ke halaman dashboard.
  3. Peramban modern memanfaatkan *Back-Forward Cache (BFCache)* untuk memulihkan snapshot memori DOM halaman sebelumnya tanpa mengirim request baru ke server jika tidak ada header `Cache-Control: no-store` atau listener `pageshow`.
  4. Komponen `SessionGuard.tsx` dan `useProfileLogic.ts` tidak menghapus cookie dengan parameter `{ path: '/' }` serta menyisakan `api_token` dan data cache di storage.

## 4. Tindakan Perbaikan (Maintenance Actions)
1. **Implementasi `lib/auth.ts`**:
   - Menghadirkan fungsi `destroySessionAndCache()` yang menghapus `auth_session`, `token`, `api_token` dengan `{ path: '/' }`, mengosongkan `user_profile`, `allowed_courses`, cache `course_progress_*`, dan mengeksekusi `sessionStorage.clear()`.
   - Menghadirkan fungsi `hasActiveSession()` untuk verifikasi integritas sesi di client.
2. **Implementasi `proxy.ts`**:
   - Mendaftarkan rute terlindungi (`/home`, `/my-class`, `/profile`, `/course/*`).
   - Menerapkan redirect ke `/` jika token sesi tidak ditemukan pada request cookie.
   - Menyematkan header anti-caching (`Cache-Control: no-store, no-cache, must-revalidate`, `Pragma: no-cache`, `Expires: 0`) pada rute sensitif.
   - Menerapkan redirect balik ke `/home` jika user yang sudah login mengakses `/`.
3. **Refactoring Navigasi Logout di `SessionGuard.tsx` & `useProfileLogic.ts`**:
   - Mengganti `router.push('/')` dan `router.push('/login')` dengan `destroySessionAndCache()` diikuti `window.location.replace('/')`.
4. **Proteksi BFCache di `app/(dashboard)/layout.tsx`**:
   - Memasang pemantauan `pageshow` event dengan pengecekan `event.persisted` untuk mendeteksi pemulihan dari BFCache dan seketika menendang pengguna ke `/` jika sesi telah hilang.
5. **Hardening Verifikasi Sesi di `CourseAccessGuard.tsx` & `app/(auth)/page.tsx`**:
   - Menambahkan pengujian sesi aktif sebelum mengevaluasi akses course dan melakukan auto-redirect ke dashboard pada halaman autentikasi.

## 5. Hasil Verifikasi & Pengujian
1. `npx tsc --noEmit`: 0 error.
2. `npm run build`: Berhasil tanpa kendala, `ƒ Proxy (Middleware)` terdeteksi secara native oleh Next.js 16.4.3 Turbopack.
3. Alur logout kini secara tuntas membuang seluruh sesi dan riwayat browser sehingga tombol **Back** tidak lagi dapat membuka kembali dashboard.
