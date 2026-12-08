# 19. Environment-Based Inspect Lock and Console Policy

## 1. Informasi Integrasi
- **Modul**: Client Security & Developer Experience (DevTools & Console Logging)
- **Tanggal**: 2026-11-02
- **File Terdampak**:
  - `components/security/InspectLockGuard.tsx`
  - `app/layout.tsx`
  - `app/globals.css`
  - `next.config.ts`
  - `AGENTS.md`
  - `docs/integration_api/2026-10-27_Inspect_Lockdown_Console_Removal_Docs.md`

---

## 2. Latar Belakang & Tujuan Integrasi
Sebelumnya, penguncian Inspect Element (DevTools, klik kanan, shortcut F12/Ctrl+Shift+I, dan anti-debugger loop) serta pembungkaman seluruh method `console.*` (`removeConsole` dan silencing script) dipasang secara statis di seluruh environment.
Hal ini menyulitkan proses debugging, pengetesan API, dan investigasi issue pada:
- Local development (`localhost`, `127.0.0.1`, LAN).
- Staging / Dev deployment (`https://course-inovasia.vercel.app/`).
- Branch pengembangan `master`.

**Tujuan Integrasi:**
Membuat sistem deteksi lingkungan dinamis (environment-aware) yang:
1. Membuka akses Inspect Element, klik kanan, DevTools, dan mempertahankan `console.log` pada versi **master, local, dan dev (`https://course-inovasia.vercel.app/`)**.
2. Mempertahankan proteksi ketat (lockdown total inspect, block right-click, loop anti-debugger, dan eliminasi `console.log`) pada **production (branch `main` / `https://course.inovasia.co.id`)**.
3. Menanamkan kebijakan ini ke dalam dokumen standar pengembangan `AGENTS.md`.

---

## 3. Alur Integrasi Teknis
1. **Deteksi Lingkungan Runtime (`components/security/InspectLockGuard.tsx`)**:
   - Dibuat fungsi helper `isInspectLockActive()`.
   - Mengevaluasi `window.location.hostname` (`localhost`, `127.0.0.1`, LAN IP, `course-inovasia.vercel.app`, `*.vercel.app`) dan environment variable `NEXT_PUBLIC_GIT_BRANCH`.
   - Mengembalikan `false` jika terdeteksi local, dev, atau branch `master`.
2. **Kondisional Pre-Hydration Lockdown (`app/layout.tsx`)**:
   - Script `<script>` pre-hydration di `<head>` memeriksa kondisi hostname dan branch sebelum mengeksekusi override method console dan event listener capture.
   - Jika mendeteksi local/dev/master, script langsung melakukan `return` tanpa menyentuh console atau event listener.
   - Menambahkan class `.inspect-locked` ke elemen `<html>` hanya ketika berjalan di environment production `main`.
3. **Scoping Seleksi CSS (`app/globals.css`)**:
   - Rule `user-select: none` dan dragging lockdown dibatasi hanya pada parent selector `html.inspect-locked body` dan `body.inspect-locked`.
4. **Kondisional Compiler Next.js (`next.config.ts`)**:
   - `compiler.removeConsole` hanya diaktifkan jika target build adalah branch `main` pada deployment production Vercel.
   - Branch `master`, dev preview, dan local dev mempertahankan seluruh `console.log`.

---

## 4. Status Pengujian & Verifikasi
- TypeScript checking (`npx tsc --noEmit`): 0 error.
- Production build validation (`npm run build`): Berhasil.
- Aturan baku ditambahkan ke `AGENTS.md` poin 5.
