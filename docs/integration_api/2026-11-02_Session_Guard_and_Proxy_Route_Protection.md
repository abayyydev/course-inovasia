# Spesifikasi Integrasi: Session Guard, Proxy Route Protection & Anti-BFCache

- **Tanggal Rilis**: 2026-11-02
- **Modul**: Otentikasi, Route Protection & Session Lifecycle
- **Next.js Engine**: Next.js 16.4.3 (Turbopack Edge/Node Proxy)

---

## 1. Ikhtisar Arsitektur

Fitur ini menghadirkan proteksi dua lapis (*two-layer security guard*) untuk mencegah celah keamanan di mana pengguna yang sudah logout masih dapat mengakses kembali halaman dashboard melalui tombol **Back** peramban (*browser history/BFCache*):

1. **Server-Side Edge Proxy (`proxy.ts`)**: Mencegat seluruh permintaan rute terproteksi sebelum dokumen HTML/RSC dirender oleh server Next.js.
2. **Client-Side Session & BFCache Guard (`hasActiveSession` & `pageshow` listener)**: Menjamin deteksi instan saat browser memulihkan halaman dari memori snapshot (BFCache) dan memicu pembersihan sesi tuntas.

---

## 2. Definisi Rute & Kebijakan Akses

| Rute Path | Akses | Tanpa Sesi | Dengan Sesi |
|---|---|---|---|
| `/` | Publik (Auth Page) | Render Formulir Login OTP | Otomatis Redirect -> `/home` |
| `/home` | Terproteksi (Dashboard) | Redirect -> `/` (No-Store) | Izinkan Render |
| `/my-class` | Terproteksi (Daftar Kelas) | Redirect -> `/` (No-Store) | Izinkan Render |
| `/profile` | Terproteksi (Profil Siswa) | Redirect -> `/` (No-Store) | Izinkan Render |
| `/course/:id` | Terproteksi (Kelas & Materi) | Redirect -> `/` (No-Store) | Izinkan jika terdaftar |
| `/api/*` | API Routes | Validasi Token per-endpoint | Sesuai handler endpoint |
| `_next/*`, static, assets | Publik Statis | Dilewati oleh Proxy | Dilewati oleh Proxy |

---

## 3. Konvensi Cookie & Token Sesi

| Nama Cookie | Scope | Expiration | Kegunaan |
|---|---|---|---|
| `auth_session` | `path: '/', secure: true, sameSite: 'lax'` | 7 Hari | Indikator primer sesi pengguna untuk `proxy.ts` |
| `token` | `path: '/', secure: true, sameSite: 'lax'` | 7 Hari | Token sekunder sesi aktif pengguna |
| `api_token` | `path: '/', secure: true, sameSite: 'lax'` | 7 Hari | Token otentikasi upstream Katib / LMS API Proxy |

---

## 4. Header Keamanan Anti-BFCache (Server Response)

Setiap request ke rute terproteksi yang diproses oleh `proxy.ts` secara otomatis menyertakan header anti-caching ketat:

```http
Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate
Pragma: no-cache
Expires: 0
```

Hal ini menginstruksikan mesin peramban (Chrome, Edge, Safari, Firefox) agar tidak menyimpan salinan halaman dalam Back-Forward Cache (BFCache).

---

## 5. Prosedur Pembersihan Sesi (`destroySessionAndCache`)

Eksekusi logout memanggil fungsi terpusat di `lib/auth.ts`:

1. **Cookies Cleared**: `auth_session`, `token`, `api_token` dihapus dengan `{ path: '/' }`.
2. **LocalStorage Cleared**: `user_profile`, `allowed_courses`, dan semua item berawalan `course_progress_`, `db_`, `lms_cache_`.
3. **SessionStorage Cleared**: Seluruh `sessionStorage` dibersihkan.
4. **History Replace Navigation**: Menggunakan `window.location.replace('/')` untuk menggantikan entri riwayat browser aktif sehingga tombol **Back** tidak memiliki riwayat dashboard sebelumnya.
