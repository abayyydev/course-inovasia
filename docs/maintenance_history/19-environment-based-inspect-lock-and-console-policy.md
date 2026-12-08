# 19. Environment-Based Inspect Lock and Console Policy

## 1. Kategori
- **Kategori**: Client Security, Developer Experience, & Configuration Hardening
- **Tanggal**: 2026-11-02
- **File Terdampak**:
  - `components/security/InspectLockGuard.tsx`
  - `app/layout.tsx`
  - `app/globals.css`
  - `next.config.ts`
  - `AGENTS.md`
  - `docs/integration_api/2026-10-27_Inspect_Lockdown_Console_Removal_Docs.md`
  - `docs/integration_history/19-environment-based-inspect-lock-and-console-policy.md`

---

## 2. Deskripsi Masalah Awal (Root Cause)
Sistem inspect lockdown sebelumnya memblokir DevTools (F12, inspect element), menu klik kanan, seleksi teks, serta membungkam output `console.*` secara universal tanpa membedakan apakah aplikasi berjalan di local, staging/dev (`course-inovasia.vercel.app`), maupun branch `master`.
Hal ini menyulitkan para pengembang untuk men-debug response error API, memvalidasi state antarmuka, dan memeriksa network traffic saat pengembangan.

---

## 3. Tindakan Perbaikan (Maintenance Actions)
1. **Pemisahan Penguncian Berdasarkan Environment**:
   - Di [`InspectLockGuard.tsx`](components/security/InspectLockGuard.tsx), ditambahkan pengecekan `isInspectLockActive()`. Jika berjalan di `localhost`, `127.0.0.1`, LAN, `course-inovasia.vercel.app`, `*.vercel.app`, atau branch `master`, komponen tidak memasang event listener pemblokir F12/contextmenu dan tidak menjalankan loop anti-debugger.
2. **Penyesuaian Pre-Hydration Script ([`app/layout.tsx`](app/layout.tsx))**:
   - Menambahkan pengecekan hostname dan branch pada script inline di `<head>`. Pada local/dev/master, script langsung melakukan `return` tanpa mematikan method `window.console` dan tanpa memblokir klik kanan.
3. **Scoping Styling Anti-Inspect ([`app/globals.css`](app/globals.css))**:
   - Mengubah rule seleksi teks `user-select: none` agar hanya berlaku bila class `.inspect-locked` aktif pada elemen `<html>` / `<body>`.
4. **Pembaruan Konfigurasi Compiler ([`next.config.ts`](next.config.ts))**:
   - Menyetel flag `compiler.removeConsole` secara dinamis: hanya aktif untuk production deployment di branch `main`. Branch `master`, local, dan staging dev tetap mempertahankan output `console.log`.
5. **Penetapan Aturan Baku di [`AGENTS.md`](AGENTS.md)**:
   - Menambahkan klausul 5 pada "Standar Arsitektur & Integrasi" yang mewajibkan inspect lock dan console.log tetap terbuka di local, dev, dan master, serta terkunci rapat di production `main`.

---

## 4. Hasil Verifikasi & Pengujian
- Validasi compile TypeScript (`npx tsc --noEmit`): Lulus tanpa error.
- Validasi Next.js production build (`npm run build`): Berhasil.
- Verifikasi logika `isInspectLockActive()`:
  - Pada `localhost`: Mengembalikan `false` (inspect & console aktif).
  - Pada `course-inovasia.vercel.app`: Mengembalikan `false` (inspect & console aktif).
  - Pada branch `master`: Mengembalikan `false` (inspect & console aktif).
  - Pada `course.inovasia.co.id` (branch `main`): Mengembalikan `true` (inspect terkunci rapat, console dibungkam).
