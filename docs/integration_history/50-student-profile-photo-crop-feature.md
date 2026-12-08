# Riwayat Integrasi: 50 - Student Profile Photo Crop Feature

## 1. Judul Modul & File Terdampak
- **Modul**: Student Profile Avatar Management & Interactive Cropper
- **File Terdampak**:
  - `components/profile/PhotoCropModal.tsx`
  - `app/(dashboard)/profile/page.tsx`
  - `package.json`
  - `docs/integration_api/2026-11-24_Profile_Photo_Crop_Docs.md`
  - `docs/integration_history/50-student-profile-photo-crop-feature.md`
  - `docs/maintenance_history/50-student-profile-photo-crop-feature.md`

## 2. Latar Belakang & Tujuan
Sebelumnya, ketika siswa memilih berkas foto untuk avatar profil mereka, sistem langsung mengunggah berkas mentah tersebut ke server tanpa ada opsi untuk mengatur bagian wajah atau komposisi foto. Hal ini sering menghasilkan avatar yang posisinya tidak pas, wajah terpotong, atau orientasi gambar miring.

Integrasi ini menambahkan dialog modal interaktif berbasis kanvas dan `react-easy-crop` agar siswa dapat menggeser, memperbesar, memutar, dan memotong foto profil dengan presisi sebelum foto diunggah ke backend.

## 3. Alur Integrasi Teknis
1. **Pemasangan & Integrasi Komponen `PhotoCropModal`**:
   - Menghubungkan komponen `PhotoCropModal` dengan state `isCropModalOpen`, `imageForCrop`, dan `cropFileName`.
   - Mengintegrasikan fungsi pembantu kanvas `getCroppedImg` yang memperhitungkan rotasi, matriks transformasi pencerminan, dan pembatasan batas piksel (*bounding box*).
2. **Menu Interaksi Avatar**:
   - Menu avatar kini memuat opsi:
     - **Unggah & Crop Foto Baru**: Membuka berkas baru dari perangkat lalu membuka modal crop.
     - **Atur & Crop Foto Saat Ini**: Memuat foto profil aktif pengguna ke dalam modal crop untuk penyesuaian ulang.
     - **Putar Cepat 90°**: Rotasi cepat tanpa crop modal.
3. **Optimistic Rendering**:
   - Setelah pengguna menekan tombol "Terapkan & Unggah Foto", gambar langsung diperbarui secara visual di state profil sambil proses pengunggahan API berjalan di latar belakang.

## 4. Status Pengujian & Verifikasi
- Pengujian zoom, drag, rotasi 90 derajat, dan flip horizontal berjalan mulus.
- Pengujian ekspor Blob/File 512x512 JPEG menghasilkan ukuran berkas yang terkompresi baik (<200KB) dan tajam.
- Build Next.js (`npm run build`) berhasil tanpa error lint/TypeScript.
