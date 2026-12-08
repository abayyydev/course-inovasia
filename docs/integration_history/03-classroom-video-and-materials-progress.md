# DOKUMENTASI INTEGRASI: VIDEO & PROGRESS MATERI
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Modul:** Classroom Player, Video Playlist, & Pelacakan Kemajuan Materi  
**File Terkait:**
- `app/api/course-video/list/route.ts`
- `hooks/useClassroomVideos.ts`
- `components/course/CoursePlayerDynamic.tsx`
- `components/course/tabs/VideosTab.tsx`
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `components/course/tabs/DynamicOverviewTab.tsx`

---

## 1. Latar Belakang & Tujuan Integrasi
Menyediakan pengalaman menonton video materi belajar (YouTube Embed dan Google Drive Video) yang stabil bebas dari masalah `ECONNRESET`, integrasi profil pengajar dinamis pada tab ringkasan, serta pelacakan penyelesaian materi belajar (*step-by-step article/slide completion*) berbasis Optimistic UI.

---

## 2. Alur Integrasi Teknis

### 2.1 Proxy Video List dengan Pelindung Retry & AbortController
- **Endpoint Internal:** `GET /api/course-video/list?courseId={id}&customerId={id}`
- **Upstream Katib:** `GET ${baseUrl}/list/course_video/${courseId}/${customerId}`
- **Masalah:** Backend Katib terkadang lambat atau menutup koneksi soket (`ECONNRESET`) jika request padat.
- **Solusi Implementasi:**
  - Menerapkan mekanisme 3x retry otomatis dengan jeda 1.5 detik.
  - Memasang `AbortController` dengan batas waktu timeout 8 detik per percobaan.
  - Memetakan properti response `listData` dan `video_detail` secara konsisten ke interface TypeScript.

### 2.2 Sinkronisasi Profil Instruktur Dinamis
Pada tab `DynamicOverviewTab.tsx`:
- Mengambil nama instruktur, avatar, keahlian, dan deskripsi profil pengajar dari data API detail kelas.
- Teks deskripsi silabus dirender dengan class `prose prose-slate dark:prose-invert` untuk memastikan format HTML (heading, list, paragraf) tampil rapi dan proporsional.

### 2.3 Pelacakan Kemajuan Belajar (Optimistic UI Progress)
Pada tab `DynamicMaterialsTab.tsx`:
- Siswa dapat menandai setiap langkah artikel/slide sebagai selesai ("Tandai Selesai").
- State progress bar dihitung dan diperbarui secara instan di UI lokal (Optimistic UI).
- Permintaan background dikirim ke server untuk menyimpan status penyelesaian materi ke database.
- Ketergantungan penyimpanan sementara di localStorage telah dihapus untuk memastikan sinkronisasi multi-perangkat yang akurat.

---

## 3. Status Pengujian & Verifikasi
- [x] Video YouTube dan Google Drive dapat diputar lancar sesuai urutan silabus.
- [x] Request API video tidak lagi mengalami hanging saat koneksi internet berfluktuasi.
- [x] Progress bar kemajuan belajar bertambah secara instan ketika checklist dicentang.
- [x] Tata letak video player dan playlist responsif di perangkat mobile dengan gradient scroll.
