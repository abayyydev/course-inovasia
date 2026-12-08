# Dokumentasi Integrasi: Profile Photo Crop & Advanced Adjustments

## 1. Ringkasan
Dokumen ini merinci penambahan fitur pemotongan dan penyesuaian foto profil siswa (*Student Profile Photo Crop & Adjustments*) sebelum proses unggah ke server Katib/LMS. Fitur ini memungkinkan pengguna untuk memposisikan foto secara presisi, mengatur tingkat perbesaran (*zoom*), memutar orientasi (*rotation*), melakukan pencerminan (*flip*), serta memilih bentuk bingkai pratinjau (*round* avatar atau *rect* persegi).

## 2. Alur Teknis & Pemrosesan Citra

1. **Pemilihan Berkas Foto**:
   - Format yang didukung: `JPEG`, `JPG`, `PNG`, `WEBP`.
   - Batas ukuran pra-penyesuaian: hingga 15MB.
   - Foto dimuat ke memori browser menggunakan `URL.createObjectURL` dan ditampilkan dalam dialog modal editor `PhotoCropModal`.

2. **Pengaturan Lanjutan (Advanced Crop Settings)**:
   - **Bentuk Bingkai (*Crop Shape*)**: Lingkaran (*Round*) 1:1 default avatar atau Persegi (*Rect*).
   - **Panduan Garis (*Rule-of-Thirds Grid*)**: Membantu pengguna memposisikan wajah di tengah bingkai.
   - **Zoom Slider & Tombol Cepat**: Skala zoom 1.0x hingga 3.0x dengan kontrol slider dan tombol step.
   - **Rotasi (*Rotation*)**: Tombol putar 90° berulang (`(deg + 90) % 360`).
   - **Cermin (*Flip Horizontal*)**: Membalik foto secara horizontal.
   - **Reset**: Mengembalikan zoom, rotasi, flip, dan posisi ke default.

3. **Penyimpanan & Ekspor Kanvas**:
   - Kanvas HTML5 merender ulang potongan citra pada resolusi tajam 512x512 piksel berbobot ringan (`image/jpeg`, kualitas 0.95).
   - Berkas hasil crop dibungkus menjadi objek `File` standar dan dikirimkan ke endpoint `/api/profile/upload-photo?id={customerId}`.

4. **Optimistic UI**:
   - Pratinjau lokal diperbarui secara instan di antarmuka profil dan sidebar tanpa jeda.

---

## 3. Endpoint Unggah Terkait

### Upload Foto Avatar
- **Method**: `POST`
- **Route Frontend**: `/api/profile/upload-photo?id={customerId}`
- **Target Backend Katib**: `PUT ${baseUrl}/update/customer_photo/{customerId}`
- **Headers**:
  - `Content-Type`: `multipart/form-data`
  - `Authorization`: `Bearer <token>`
- **Body**: `FormData` berisi key `file` (berkas JPEG hasil crop 512x512).
