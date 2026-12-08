# Riwayat Maintenance #10: Penanganan Key Foto Instruktur, Eliminasi 401 Unauthorized & Fallback Avatar

## Informasi Pemeliharaan
- **Kategori:** Bugfix Aset Media, Proxy Image & UI Enhancement
- **Tanggal:** 2026-10-23
- **File Terdampak:**
  - `components/course/tabs/DynamicOverviewTab.tsx`
  - `app/(dashboard)/home/page.tsx`
  - `app/(dashboard)/my-class/page.tsx`
  - `docs/integration_api/2026-10-23_Instructor_Photo_Sync_Docs.md`
  - `docs/integration_history/10-instructor-photo-and-default-avatar-sync.md`

---

## 1. Deskripsi Masalah Awal / Root Cause
- **Gejala:** Foto instruktur tidak muncul baik di *Overview Tab* maupun di kartu *My Courses*.
- **Penyebab Utama (Root Cause):**
  1. Endpoint file foto di Katib Cloud (`https://dev.katib.cloud/photo/user/*`) menerapkan otentikasi ketat `Bearer Token`. Ketika browser meminta gambar langsung tanpa header otentikasi, backend Katib merespons dengan **HTTP 401 Unauthorized**.
  2. Komponen `<Image>` mendeteksi kegagalan tersebut melalui handler `onError`, yang langsung mengganti gambar dengan avatar cadangan.
  3. Pada halaman *My Courses* (`my-class/page.tsx`), avatar instruktur masih berupa icon ikonik statis `person`.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. **Penerapan BFF Image Proxy:**
   - Memperbarui fungsi normalisasi URL pada [`DynamicOverviewTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/DynamicOverviewTab.tsx), [`home/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/home/page.tsx), dan [`my-class/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/my-class/page.tsx).
   - Setiap URL gambar yang berasal dari `.katib.cloud` otomatis diubah formatnya menjadi `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`.
2. **Update Kartu My Courses:**
   - Menambahkan tag `<Image>` dengan wrapper avatar bulat dan memanggil helper `getInstructorAvatar`.
3. **Penyempurnaan Fallback Avatar:**
   - Tetap menyediakan fallback avatar default bertema `#00BCD4` jika foto kosong atau instruktur belum memiliki foto.

---

## 3. Hasil Verifikasi
- Foto instruktur sekarang berhasil dimuat dengan status HTTP 200 via `/api/proxy-image`.
- Kartu kelas di Beranda dan My Courses secara konsisten menampilkan foto instruktur.
