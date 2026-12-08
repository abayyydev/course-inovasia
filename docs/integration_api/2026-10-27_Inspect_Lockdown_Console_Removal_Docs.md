# Spesifikasi Keamanan Klien: Inspect Lockdown & Eliminasi Console Log Berdasarkan Environment

Dokumen ini mendokumentasikan standarisasi keamanan front-end pada NgodingAI LMS terkait proteksi inspeksi (DevTools Lockdown) dan output `console.log` yang disesuaikan secara dinamis berdasarkan branch dan environment deployment.

---

## 1. Ringkasan Modul Keamanan
- **Tanggal Rilis Awal**: 27 Oktober 2026
- **Tanggal Pembaruan Kebijakan**: 02 November 2026
- **Status**: Production Ready / Active
- **Cakupan**: 
  - Seluruh halaman klien (`app/layout.tsx`, `components/security/InspectLockGuard.tsx`).
  - Style perlindungan seleksi elemen (`app/globals.css`).
  - Next.js Compiler & Source Map Security (`next.config.ts`).
  - Aturan baku di `AGENTS.md`.

---

## 2. Matriks Kebijakan Lingkungan (Environment Matrix)

| Fitur Keamanan | Branch `master` / Local (`localhost`) / Dev (`course-inovasia.vercel.app`) | Branch `main` / Production (`course.inovasia.co.id`) |
| :--- | :--- | :--- |
| **Inspect DevTools (F12, Ctrl+Shift+I)** | **DIIZINKAN** (Tidak dikunci) | **DIBLOKIR TOTAL** |
| **Klik Kanan (Context Menu)** | **DIIZINKAN** | **DIBLOKIR TOTAL** |
| **Output `console.log` / `warn` / `error`** | **DITAMPILKAN** (Bermanfaat untuk debugging) | **DIBUNGKAM & DI-STRIP** (`removeConsole`) |
| **Anti-Debugger Loop (`debugger`)** | **NONAKTIF** | **AKTIF PENUH** (Interval 500ms) |
| **Deteksi Resize DevTools** | **NONAKTIF** | **AKTIF PENUH** |
| **Seleksi Teks (`user-select`)** | **NORMAL** | **NONAKTIF** (`user-select: none`) kecuali input form |

---

## 3. Arsitektur Pertahanan Berlapis (Defense in Depth)

### Layer 1: Next.js Compiler & Build Hardening (`next.config.ts`)
- **Kondisional `compiler.removeConsole`**:
  - Pada branch `master`, local development (`NODE_ENV === "development"`), dan dev preview (`course-inovasia.vercel.app`): `removeConsole` disetel `undefined` sehingga developer dapat melihat output `console.log` di console browser.
  - Pada branch `main` saat production build: `removeConsole: true` aktif secara otomatis untuk membersihkan log dari bundle JavaScript.
- **`productionBrowserSourceMaps = false`**: Mencegah rekonstruksi kode sumber asli di browser production.
- **`poweredByHeader = false`**: Menghapus header `X-Powered-By: Next.js`.

### Layer 2: Pre-Hydration Protection Script (`app/layout.tsx`)
- Dieksekusi secara instan di dalam tag `<head>` sebelum script eksternal atau bundle Next.js dieksekusi:
  - Memeriksa hostname klien: jika mendeteksi `localhost`, LAN IP, `course-inovasia.vercel.app`, atau branch `master`, script langsung menghentikan eksekusi (`return`).
  - Pada environment production (`course.inovasia.co.id` / `main`):
    - Menambahkan class `.inspect-locked` ke elemen `<html>`.
    - Mematikan 20 method `window.console` (`log`, `warn`, `error`, `info`, `table`, `dir`, dll) menggunakan `Object.defineProperty`.
    - Mengunci event `contextmenu` (klik kanan) pada fase capture.
    - Memblokir tombol pintas DevTools (F12, Ctrl/Cmd + Shift + I/J/C/K/E/P, Ctrl/Cmd + U, Ctrl/Cmd + S).

### Layer 3: Runtime Security Guard (`components/security/InspectLockGuard.tsx`)
- Komponen klien React yang mengawasi manipulasi runtime via fungsi `isInspectLockActive()`:
  - Mengabaikan penguncian jika berjalan pada local/dev/master.
  - Pada branch `main` / production:
    - **Anti-Debug Loop**: Menjalankan routine `Function("debugger")()` periodik setiap 500ms.
    - **DevTools Resizing Detection**: Mendeteksi perubahan ukuran jendela (`outerWidth - innerWidth > 160px` atau `outerHeight - innerHeight > 160px`).
    - **Drag & Drop Block**: Mencegah dragging gambar dan konten halaman.

### Layer 4: Antarmuka & Seleksi Teks (`app/globals.css`)
- Menerapkan `user-select: none` HANYA ketika class `html.inspect-locked` atau `body.inspect-locked` aktif (Production `main`).
- Pada local/dev/master, seleksi teks berjalan normal tanpa gangguan.
- Tetap menjaga aksesibilitas elemen input formulir (`input`, `textarea`, `[contenteditable="true"]`) dengan `user-select: text !important`.
