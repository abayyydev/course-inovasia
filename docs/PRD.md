# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Document Version:** 1.0.0  
**Status:** Approved / Source of Truth (SOT)  
**Last Updated:** September 2026  
**Target Platform:** Web (Desktop, Tablet, Mobile-first Responsive)  
**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS v4, Katib Cloud Backend Engine

---

## 1. Executive Summary & Product Vision

### 1.1 Product Vision
NgodingAI LMS adalah platform Learning Management System generasi baru yang dirancang untuk mempercepat proses belajar pemrograman dengan memanfaatkan ekosistem AI dan Kurikulum Berbasis Proyek (Project-Based Learning). Platform ini memfasilitasi pelajar dari berbagai level (Pemula, Menengah, Mahir) untuk belajar secara mandiri (self-paced) maupun terstruktur melalui video, materi interaktif, latihan berkas, tugas submisi berbasis repositori GitHub/Deployment, hingga penerbitan sertifikat digital berotentikasi.

### 1.2 Core Objectives (OKRs)
1. **Seamless Onboarding:** Memangkas friksi login dengan autentikasi instan berbasis nomor WhatsApp (Passwordless OTP via Katib Engine).
2. **Secure Course Consumption:** Mengunci akses materi hanya untuk peserta terverifikasi (`allowed_courses` guard), sekaligus mengubah penolakan akses menjadi kanal *upselling* berkonversi tinggi.
3. **Hands-on Verification:** Memastikan setiap peserta memiliki portofolio nyata melalui submisi link Git Repo dan Live Deployment yang dapat dikelola (CRUD) secara fleksibel.
4. **Official Certification:** Menerbitkan sertifikat kelulusan digital dinamis yang dilengkapi tanda tangan instruktur dan sistem verifikasi valid.
5. **High Reliability & Performance:** Memisahkan lapisan klien dari ketergantungan langsung server luar melalui Next.js API Proxy Layer yang dilengkapi retry mechanism, abort controller, dan timeout protection.

---

## 2. Target Audience & User Personas

| Persona | Profil & Karakteristik | Pain Point Utama | Nilai yang Dicari di NgodingAI LMS |
| :--- | :--- | :--- | :--- |
| **Budi (The Career Switcher)** | Umur 24-30 tahun, latar belakang non-IT, ingin berganti karier menjadi software developer. | Bingung mulai dari mana, kesulitan mengingat password rumit, butuh kurikulum terarah. | Login instan nomor WA, penjelasan video praktis, penugasan proyek bertahap dengan feedback. |
| **Siti (Active CS Student)** | Mahasiswi IT semester 3-6, mencari materi komplementer yang up-to-date dengan tren AI industri. | Materi kampus terlalu teoritis, tidak punya bukti sertifikat industri yang diakui. | Portofolio proyek nyata, sertifikat ber-ID yang bisa diunduh ke format PDF berkualitas tinggi. |
| **Rian (Upskilling Professional)** | Pekerja kantoran yang ingin mengotomatiskan pekerjaan dengan script AI / Fullstack Apps. | Waktu terbatas, belajar di waktu malam / akhir pekan, butuh navigasi ringkas di mobile. | Akses materi instan, slide & materi PDF yang bisa dibaca di smartphone, tracking progress belajar. |

---

## 3. Product Architecture & System Scope

```
+-----------------------------------------------------------------------------------+
|                              CLIENT LAYER (Browser)                               |
|   - Next.js 16 Client Components (React 19 + TypeScript)                         |
|   - Custom Hooks: useAuthLogic, useProfileLogic, useAssignments, useClassroom...  |
|   - Storage: Cookies (auth_session, token) + LocalStorage (user_profile, allowed) |
+------------------------------------------+----------------------------------------+
                                           | Fetch / Client Request
                                           v
+-----------------------------------------------------------------------------------+
|                           NEXT.JS PROXY & BFF LAYER                               |
|   app/api/assignments/crud        -> Sanitasi payload 8 kolom, AbortController   |
|   app/api/assignments/get-table   -> Retry loop (3x), timeout 8s, client filter   |
|   app/api/profile/*               -> Auth header injection, Multipart form       |
|   app/api/certificate             -> Validasi courseId/customerId, User-Agent     |
|   app/api/course-video/list       -> ECONNRESET shield, fallback handler          |
|   app/api/region                  -> Sanitasi pencarian wilayah Indonesia         |
|   app/api/proxy-image             -> Anti-CORS image streamer & caching header    |
+------------------------------------------+----------------------------------------+
                                           | Bearer Token (NEXT_PUBLIC_..._TOKEN)
                                           v
+-----------------------------------------------------------------------------------+
|                        UPSTREAM ENGINE (Katib Cloud API)                          |
|   - Customer Authentication & WhatsApp OTP Service                                |
|   - Course Master & Level Catalog Engine                                          |
|   - Assignment Storage & Visibility Management                                   |
|   - Customer Profile, Regional Database, & File Storage                           |
+-----------------------------------------------------------------------------------+
```

---

## 4. Functional Specifications (Module by Module)

### 4.1 Modul 1: Autentikasi & Manajemen Sesi (`(auth)`)
- **Fitur 1.1: Request WhatsApp OTP**
  - Input: Nomor telepon WhatsApp (mendukung format `08...`, `628...`, `+628...`).
  - Normalisasi: Mengubah nomor menjadi standar lokal `0...` sebelum dikirim ke Katib API (`/customer_login/{ownerId}/{phone}`).
  - Validasi: Panjang digit minimal 9 karakter numerik.
- **Fitur 1.2: Verifikasi Kode OTP (6 Digit)**
  - UI: 6 kotak input terpisah dengan auto-focus, backspace jumping, dan dukungan fitur paste (clipboard) 6 digit langsung.
  - Endpoint: `POST /otp/customer_login`.
  - Respons: Mendapatkan token, `customer_id`, profil user, dan array `course_ids` (kelas yang berhak diakses).
- **Fitur 1.3: Manajemen Cookie & Storage**
  - Cookie: `auth_session` dan `token` disimpan dengan opsi `secure: true`, `sameSite: 'lax'`, masa berlaku 7 hari.
  - LocalStorage: Menyimpan `user_profile` dan `allowed_courses` untuk otorisasi instan di sisi browser.
- **Fitur 1.4: Proteksi Rute (Session Guard)**
  - Pemeriksaan keberadaan sesi sebelum merender dashboard. Redirect otomatis ke `/` (Login) jika sesi tidak valid.

---

### 4.2 Modul 2: Katalog Kursus & Beranda (`(dashboard)/home`)
- **Fitur 2.1: Banner Selamat Datang Personal**
  - Menampilkan nama depan peserta secara dinamis dari `useProfileLogic`.
- **Fitur 2.2: Filter Level Kursus**
  - Mengambil daftar tingkatan kursus secara dinamis dari endpoint level Katib (`/table/course_level/{ownerId}/1`).
  - Filter interaktif: "Semua", "Pemula", "Menengah", "Mahir".
- **Fitur 2.3: Grid Kursus & Image Proxy**
  - Menampilkan thumbnail kursus yang dialirkan secara aman melalui `/api/proxy-image?url=...` guna mencegah broken image dan blokade CORS.
  - Penanda badge status kelas: apakah sudah terdaftar atau tersedia untuk diikuti.
- **Fitur 2.4: Paginasi Server-Side**
  - Mengontrol pagination data kursus dengan responsivitas halaman.

---

### 4.3 Modul 3: Kelas Saya (`(dashboard)/my-class`)
- **Fitur 3.1: Filter Kelas Terdaftar**
  - Hanya menampilkan daftar kelas yang ID-nya tercantum dalam `allowed_courses` milik user aktif.
- **Fitur 3.2: Real-time Search & Tab Kategori**
  - Pencarian instan judul kelas tanpa perlu reload halaman.
- **Fitur 3.3: Direct Classroom Access**
  - Kartu kelas memiliki tombol navigasi langsung menuju `/course/[id]`.

---

### 4.4 Modul 4: Classroom & Course Player (`/course/[id]`)
- **Fitur 4.1: Dynamic Metadata & SSR Protection**
  - Server-side pre-fetch judul dan deskripsi kelas untuk optimasi SEO dan preview OpenGraph.
- **Fitur 4.2: Course Access Guard & Upselling Engine**
  - Menilai hak akses user terhadap course ID yang diminta.
  - Jika ID fiktif / tidak terdaftar: UI menampilkan layar terproteksi ramah konversi dengan CTA tombol belanja kelas ("Daftar Kelas Ini") yang mengarah ke checkout resmi Inovasia Academy.
- **Fitur 4.3: Tab Overview (Ringkasan & Profil Mentor)**
  - Tampilan rich-text deskripsi kelas, tools yang digunakan, target audiens, dan profil instruktur yang disinkronisasi dinamis dari API.
  - Diberikan styling typography modern dengan class `@tailwindcss/typography` (`prose`).
- **Fitur 4.4: Tab Materi & Pelacakan Kemajuan (Materials Tab)**
  - Menampilkan daftar silabus, artikel persiapan, dan tautan slide Google Drive / PDF viewer interaktif.
  - Tracking progress centang selesai dengan Optimistic UI update ke server.
- **Fitur 4.5: Tab Video Pembelajaran (Videos Tab)**
  - Integrasi video player (YouTube Embed & Google Drive Video).
  - Sinkronisasi status video aktif, durasi, dan daftar putar video per modul.
- **Fitur 4.6: Tab Tugas & Submisi Portofolio (Assignments Tab)**
  - Menampilkan tabel riwayat submisi tugas milik siswa pada kelas tersebut.
  - Modal Tambah/Edit Tugas dengan field: Judul Proyek, URL GitHub Repository, URL Live Deployment, dan Deskripsi Pengerjaan.
  - Mekanisme Soft-Delete (`visibility: 'no'`) untuk menjaga integritas data riwayat di database Katib.

---

### 4.5 Modul 5: Profil Peserta & Pengaturan (`(dashboard)/profile`)
- **Fitur 5.1: Informasi Umum & Biodata (General Tab)**
  - Form edit Nama, Email, Nomor WhatsApp, Bio, Pekerjaan, dan Institusi / Perusahaan.
  - Autocomplete Wilayah Indonesia dinamis via `/api/region` dengan debounce pencarian.
- **Fitur 5.2: Unggah Foto Profil (Upload Photo)**
  - Upload berkas gambar langsung dengan `multipart/form-data` melalui API proxy yang diteruskan ke Katib API.
- **Fitur 5.3: Penerbitan Sertifikat Kelulusan (Certificates Tab)**
  - Pengecekan kelayakan sertifikat per kelas (`/detail/sales_course_certificate/{courseId}/{customerId}`).
  - Dynamic Instructor Signature: Tanda tangan instruktur disesuaikan skalanya secara presisi.
  - Ekspor dokumen ke format PDF beresolusi tinggi menggunakan `html-to-image` dan `jspdf`.
- **Fitur 5.4: Evaluasi & Umpan Balik (Evaluation Tab)**
  - Form review rating kepuasan materi dan instruktur, serta catatan kehadiran peserta.
- **Fitur 5.5: Showcase Portofolio (Portfolio Tab)**
  - Galeri proyek mandiri yang telah dikerjakan peserta.

---

## 5. Non-Functional Requirements (NFR)

### 5.1 Keamanan & Integritas Data
1. **Zero Client Secrets:** Token backend rahasia (`NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN`) disimpan di server runtime dan diisolasi melalui Next.js API Routes.
2. **Strict Payload Sanitization:** Penugasan dan pembaruan profil difilter secara ketat (8 kolom tetap pada assignment) guna mencegah SQL Injection atau parameter tampering.
3. **Session Hardening:** Cookie disimpan dengan flag `SameSite=Lax` dan atribut `Secure` aktif di lingkungan produksi.

### 5.2 Performa & Keandalan (Reliability)
1. **Timeout Guard:** Setiap request proxy keluar dibatasi batas toleransi 8–12 detik via `AbortController` untuk mencegah request menggantung (*hanging socket*).
2. **Anti-ECONNRESET Retry Policy:** Pada endpoint krusial (video list, assignment table), diberlakukan 3x automated retry backoff jika terjadi kegagalan soket jaringan upstream.
3. **Image Optimization:** Penanganan gambar statis menggunakan Next.js `<Image />` component dan dynamic remote proxy untuk mencegah throttling.

### 5.3 Kompatibilitas Browser & Perangkat
- Didukung penuh di Chrome, Safari, Firefox, Edge (Desktop & Mobile).
- Tata letak responsif penuh mulai dari resolusi 360px (Mobile portrait) hingga 1920px+ (Ultra-wide desktop).

---

## 6. Success Metrics & KPIs
1. **Tingkat Keberhasilan Login:** > 98% verifikasi OTP selesai dalam < 30 detik.
2. **Rasio Penyelesaian Kelas (Completion Rate):** Peningkatan 35% melalui fitur pelacakan progress materi dan tugas yang terstruktur.
3. **Konversi Upselling:** Minimal 8% klik pada tombol "Daftar Kelas Ini" pada Guard Kelas Terkunci.
4. **Error Rate API Proxy:** < 0.5% request 5xx pada pemakaian normal harian.
