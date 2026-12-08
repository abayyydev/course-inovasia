# Riwayat Maintenance: 50 - Student Profile Photo Crop Feature

## 1. Kategori
- **Feature Addition (Enhancement)**
- **User Experience (UX) & Image Processing**
- **Avatar Media Optimization**

## 2. Tanggal & Daftar File Terdampak
- **Tanggal**: 24 November 2026
- **Daftar File Terdampak**:
  - `components/profile/PhotoCropModal.tsx`
  - `app/(dashboard)/profile/page.tsx`
  - `package.json`
  - `docs/integration_api/2026-11-24_Profile_Photo_Crop_Docs.md`
  - `docs/integration_history/50-student-profile-photo-crop-feature.md`
  - `docs/maintenance_history/50-student-profile-photo-crop-feature.md`

## 3. Deskripsi Masalah Awal (Root Cause)
Siswa tidak memiliki kendali untuk mengatur area fokus atau orientasi saat mengunggah foto profil. Foto berorientasi landscape atau foto berdimensi besar sering terpotong tidak simetris pada lingkaran avatar, serta memakan bandwidth besar karena seluruh berkas mentah dikirim tanpa cropping.

## 4. Tindakan Perbaikan (Maintenance Actions)
1. **Pembuatan Komponen Modal `PhotoCropModal`**:
   - Menggunakan `react-easy-crop` yang dikombinasikan dengan Canvas API untuk ekspor resolusi tinggi 512x512.
   - Menyediakan pengaturan lengkap: Slider Zoom (1x - 3x), Rotasi 90°, Flip Horizontal, Toggle Grid, dan Reset.
2. **Penyempurnaan Alur Input Profil**:
   - Menyadap `handleFileChange` agar menampilkan editor pemotong terlebih dahulu.
   - Menambahkan opsi "Atur & Crop Foto Saat Ini" pada menu avatar profil.
3. **Verifikasi Output**:
   - Memastikan ukuran berkas hasil crop aman dari batasan 5MB server dan terkirim dengan mulus ke route `/api/profile/upload-photo`.

## 5. Hasil Verifikasi
- Pengguna dapat menyesuaikan komposisi foto avatar dengan leluasa.
- Tampilan lingkaran avatar profil menjadi proporsional dan rapi.
- Build Next.js lolos kompilasi secara penuh.
