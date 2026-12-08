# Riwayat Integrasi #16: Post-Logout Back Navigation Guard & Session Protection

## 1. File Terdampak & Terintegrasi
- `proxy.ts` (Next.js 16 Edge/Server middleware proxy baru)
- `lib/auth.ts` (Modul utilitas terpusat: `destroySessionAndCache` & `hasActiveSession`)
- `components/layout/SessionGuard.tsx` (Pembersihan sesi total & navigasi `window.location.replace`)
- `app/(dashboard)/layout.tsx` (Client-side guard & listener `pageshow` BFCache)
- `hooks/useProfileLogic.ts` (Integrasi `destroySessionAndCache` & penanganan session expired)
- `hooks/useAuthLogic.ts` (Penyelarasan cookie `api_token` saat verifikasi OTP berhasil)
- `app/(auth)/page.tsx` (Auto-redirect ke `/home` jika sesi pengguna masih aktif)
- `components/course/CourseAccessGuard.tsx` (Proteksi halaman kelas terhadap sesi yang telah berakhir)

## 2. Latar Belakang & Masalah
Sebelumnya, setelah pengguna melakukan logout di NgodingAI LMS, pengguna masih bisa menekan tombol **Back** pada peramban dan kembali melihat halaman dashboard. Hal ini terjadi karena:
1. Tidak adanya server-side route guard (Next.js 16 `proxy.ts`).
2. `SessionGuard.tsx` sebelumnya menggunakan `router.push('/')` yang tetap mempertahankan halaman dashboard dalam riwayat peramban (*history stack*).
3. `app/(dashboard)/layout.tsx` tidak melakukan pengecekan sesi saat halaman di-mount atau saat dipulihkan dari Back-Forward Cache (BFCache).
4. Pembersihan cookie otentikasi belum komprehensif tanpa opsi `{ path: '/' }` serta mengabaikan `api_token`.

## 3. Alur Integrasi Teknis
1. **Server Proxy (`proxy.ts`)**:
   - Mendeteksi rute terproteksi (`/home`, `/my-class`, `/profile`, `/course/*`).
   - Memvalidasi ketersediaan cookie `auth_session` atau `token`.
   - Mengalihkan request tanpa sesi ke `/` disertai header `Cache-Control: no-store`.
   - Mengalihkan pengguna yang sudah login saat membuka `/` langsung ke `/home`.
2. **Central Auth Utility (`lib/auth.ts`)**:
   - Menyediakan `destroySessionAndCache()` untuk membersihkan cookies, localStorage (profil, courses, progress), dan sessionStorage secara tuntas.
   - Menyediakan `hasActiveSession()` untuk verifikasi status sesi sinkron di client.
3. **BFCache & History Protection**:
   - Mengganti seluruh pemanggilan navigasi logout menjadi `window.location.replace('/')`.
   - Menambahkan listener `pageshow` di `app/(dashboard)/layout.tsx` yang secara otomatis memverifikasi sesi jika halaman dipulihkan via tombol browser Back.

## 4. Status Pengujian & Verifikasi
- TypeScript Type Check (`npx tsc --noEmit`): **Lolos tanpa error (0 errors)**.
- Next.js Production Build (`npm run build`): **Lolos sukses**. Next.js 16 mengidentifikasi dan mengompilasi `ƒ Proxy (Middleware)` dengan benar.
