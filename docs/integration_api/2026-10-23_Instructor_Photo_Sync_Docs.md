# SPESIFIKASI INTEGRASI FOTO INSTRUKTUR & AVATAR FALLBACK
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Dokumen Versi:** 1.1.0  
**Tanggal:** 2026-10-23  
**Modul Terkait:** Detail Kursus (`DynamicOverviewTab.tsx`), Katalog Beranda (`home/page.tsx`), Kelas Saya (`my-class/page.tsx`)  
**Tujuan Integrasi:** Penyelarasan ekstraksi foto instruktur dari atribut `photo`, penanganan autentikasi aset upstream via Proxy Image, dan fallback avatar default.

---

## 1. Pemetaan Field API

| Modul / Endpoint | Key Field Foto | Format Nilai dari Katib Cloud | Penanganan Frontend & BFF Proxy |
| :--- | :--- | :--- | :--- |
| `GET /detail/course_instructor/:id` | `photo` | `https://dev.katib.cloud/photo/user/1792687639884.webp` (Full URL) | **Wajib melalui BFF Proxy**: `/api/proxy-image?url=...` karena Katib mewajibkan header `Authorization: Bearer <token>`. Permintaan browser langsung tanpa header akan menghasilkan `401 Unauthorized`. |
| `GET /detail/course/:slug` | `author_photo` / `photo` | `1792687639884.webp` (Filename) atau Full URL | Disematkan `${baseUrl}/photo/user/:filename`, kemudian dirutekan melalui `/api/proxy-image`. |
| `GET /table/all_course/:ownerId/:page` | `author_photo` / `photo` | `1792687639884.webp` | Digunakan pada kartu kelas di `home/page.tsx` dan `my-class/page.tsx` via `/api/proxy-image`. |
| Fallback Default | - | `null` / `undefined` / `""` / Error 404 | Menggunakan UI Avatars standar: `https://ui-avatars.com/api/?name=:name&background=00BCD4&color=fff&bold=true` |

---

## 2. Mengapa Foto Tidak Tampak Langsung di Browser (Root Cause)

Ketika tag `<img src="https://dev.katib.cloud/photo/user/...">` dieksekusi browser:
1. Browser tidak dapat menyertakan header `Authorization: Bearer <token>`.
2. Server upstream Katib Cloud menolak permintaan dan mengembalikan **HTTP 401 Unauthorized**.
3. Event `onError` pada komponen gambar terpicu sehingga gambar terputus / langsung dialihkan ke fallback.

**Solusi Arsitektur:**  
Seluruh tautan gambar dari domain `.katib.cloud` dibungkus melalui internal Next.js BFF Route:
`/api/proxy-image?url=${encodeURIComponent(photoUrl)}`  
Proxy ini menyisipkan Bearer Service Token secara aman di sisi server dan mengalirkan binary WebP kembali ke browser dengan cache header 24 jam.

---

## 3. Logika Fallback Avatar

```ts
const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(instructorName)}&background=00BCD4&color=fff&bold=true`;
const displayPhoto = !imageError && photoUrl ? photoUrl : defaultAvatar;
```
Jika gambar gagal dimuat (`onError`), state `imageError` aktif dan secara otomatis mengalihkan tampilan ke avatar inisial berwarna cyan (`#00BCD4`).
