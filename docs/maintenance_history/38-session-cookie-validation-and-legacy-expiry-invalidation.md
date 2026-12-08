# Riwayat Maintenance: 38 - Resolusi Session Auto-Expire di Lingkungan Domain Vercel

## 1. Kategori Maintenance
**Security Bugfix / Edge Runtime Middleware Hardening**

---

## 2. Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal**: 17 November 2026
- **Daftar File Terdampak**:
  - `lib/auth.ts`
  - `proxy.ts`
  - `app/(auth)/page.tsx`

---

## 3. Deskripsi Masalah / Root Cause
- Di domain produksi `https://course-inovasia.vercel.app/`, pengguna yang sudah login sebelumnya masih tetap bisa mengakses dashboard tanpa diminta login ulang meski waktu 6 jam telah lewat.
- Hal ini terjadi karena cookie lama berdurasi 7 hari masih ada di peramban pengguna, dan `proxy.ts` hanya memvalidasi ada tidaknya cookie tanpa membaca timestamp batas waktu. Selain itu, akses ke root domain `/` otomatis dialihkan ke `/home` oleh server proxy sebelum client sempat memvalidasi umur sesi.

---

## 4. Tindakan Perbaikan (Maintenance Actions)
1. **Penerbitan Cookie `session_expires_at`**:
   - Menambahkan penyimpanan timestamp kedaluwarsa ke cookie agar terbaca secara native oleh Edge Runtime Server Proxy.
2. **Validasi Waktu Nyata di `proxy.ts`**:
   - Membandingkan `Date.now() > sessionExpiresAt` di sisi server sebelum merespons request rute terproteksi.
   - Menghentikan bypass auto-redirect `/` ke `/home` jika sesi terdeteksi kedaluwarsa.
   - Menambahkan perintah penghapusan cookie pada header respons redirect.
3. **Penyempurnaan `isSessionExpired()`**:
   - Menghilangkan perpanjangan otomatis saat timestamp kosong, dan langsung menandainya sebagai kedaluwarsa (`true`) agar pengguna lama ter-reset ke aturan 6 jam yang baru.

---

## 5. Hasil Verifikasi & Pengujian
- Server proxy Vercel menolak akses dan mengarahkan ke halaman login dengan query `reason=session_expired` jika waktu saat ini melebihi timestamp kedaluwarsa atau jika cookie sesi tidak memiliki timestamp 6 jam.
- Pengguna yang masuk ke login setelah sesi habis disambut dengan banner penjelasan yang ramah.
