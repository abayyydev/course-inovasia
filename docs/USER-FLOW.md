# USER FLOW & INTERACTION SPECIFICATION
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Document Version:** 1.0.0  
**Status:** Approved / Source of Truth (SOT)  
**Author:** System Analyst & Product Team  
**Scope:** Alur Interaksi Pengguna, Diagram Alir, Decision Tree, State Machine, & Penanganan Edge Cases

---

## 1. High-Level User Journey Overview

Alur hidup pengguna (User Lifecycle) di NgodingAI LMS terbagi menjadi 4 fase utama:

```
[ FASE 1: ONBOARDING ] ---> [ FASE 2: EKSPLORASI ] ---> [ FASE 3: PEMBELAJARAN ] ---> [ FASE 4: SERTIFIKASI ]
- Input No. WhatsApp       - Telusuri Katalog           - Tonton Video Materi        - Validasi Kelulusan
- Terima & Input OTP       - Filter Kategori & Level    - Baca Step / Slide          - Preview Sertifikat
- Set Sesi & Token         - Cek Kelas Terdaftar        - Submit Proyek / Tugas      - Export PDF High-Res
```

---

## 2. Detailed Flowcharts & Decision Trees

### 2.1 Alur Autentikasi & Verifikasi OTP (Passwordless via WhatsApp)

```mermaid
flowchart TD
    Start([User Membuka Halaman Login '/']) --> CheckSession{Apakah Ada Sesi Aktif?}
    CheckSession -- Ya (auth_session cookie valid) --> RedirectHome[Redirect Otomatis ke '/home']
    CheckSession -- Tidak --> ViewPhoneInput[Tampilkan Form Nomor WhatsApp]

    ViewPhoneInput --> UserInputsPhone[User Memasukkan Nomor HP]
    UserInputsPhone --> SubmitPhone[Klik Tombol 'Masuk Sekarang']
    
    SubmitPhone --> ValidatePhone{Digit >= 9?}
    ValidatePhone -- Tidak --> ShowPhoneError[Toast: 'Nomor WhatsApp terlalu pendek']
    ValidatePhone -- Ya --> NormalizePhone[Normalisasi ke Format '0...']
    
    NormalizePhone --> CallApiOtp[Fetch GET /customer_login/{ownerId}/{phone}]
    CallApiOtp --> CheckOtpResponse{Respons 200/201 Success?}
    
    CheckOtpResponse -- Gagal (404/500) --> ShowOtpFail[Tampilkan Pesan Error / Nomor Belum Terdaftar]
    CheckOtpResponse -- Berhasil --> TransitionToOtp[Ubah State UI ke Layar OTP 6 Digit]
    
    TransitionToOtp --> UserInputsOtp[User Memasukkan 6 Digit OTP / Paste Clipboard]
    UserInputsOtp --> ValidateOtpLength{Sudah 6 Digit?}
    ValidateOtpLength -- Kurang --> WaitInput[Tunggu Pengguna Menyelesaikan 6 Digit]
    
    ValidateOtpLength -- Lengkap --> CallVerifyApi[Fetch POST /otp/customer_login]
    CallVerifyApi --> CheckVerifyResponse{OTP Valid & Cocok?}
    
    CheckVerifyResponse -- Salah/Kadaluwarsa --> ShowVerifyFail[Toast Error, Reset Kotak OTP, Auto-focus Kotak 1]
    CheckVerifyResponse -- Berhasil --> ExtractUserData[Ekstrak Token, user_profile, & allowed_courses]
    
    ExtractUserData --> SaveStorage[Set Cookie 'auth_session' & 'token' 7 Hari]
    SaveStorage --> SaveLocalStorage[Set LocalStorage 'user_profile' & 'allowed_courses']
    SaveLocalStorage --> RedirectToDashboard[Redirect window.location.href = '/home']
```

---

### 2.2 Alur Akses Kelas & Guard Kepemilikan (Course Access Guard & Upselling)

Setiap permintaan ke halaman `/course/[id]` melewati evaluasi hak akses berlapis:

```mermaid
flowchart TD
    UserNavigates[User Navigasi ke '/course/:id'] --> NextJsSSR[Next.js SSR Server Component]
    NextJsSSR --> FetchCourseMeta[Fetch Metadata Kelas ke Backend]
    
    FetchCourseMeta --> CheckCourseExists{Kelas Ditemukan di DB?}
    CheckCourseExists -- 404 Not Found --> Render404[Tampilkan Halaman: 'Kelas Tidak Ditemukan' + Tombol Kembali]
    
    CheckCourseExists -- 200 OK --> RenderCourseShell[Render Shell Halaman & Masuk ke CourseAccessGuard]
    
    RenderCourseShell --> ClientGuardCheck{Cek LocalStorage 'allowed_courses'}
    ClientGuardCheck -- Loading/Evaluating --> RenderBlank[Render Skeleton / Layar Kosong Transisi]
    
    ClientGuardCheck -- targetId ADA di allowed_courses --> AccessGranted[AKSES DIIZINKAN: Tampilkan CoursePlayerDynamic]
    
    ClientGuardCheck -- targetId TIDAK ADA --> AccessDenied[AKSES DITOLAK: Tampilkan View Upselling]
    
    AccessDenied --> DisplayUpsellUI[Tampilkan Ikon Gembok Beranimasi + Copywriting Persuasif]
    DisplayUpsellUI --> UserDecision{Aksi Pengguna}
    UserDecision -- Klik 'Daftar Kelas Ini' --> RedirectLanding[Buka Tab Baru: Landing Page / Checkout Inovasia]
    UserDecision -- Klik 'Kembali ke Kelas Saya' --> RedirectMyClass[Navigasi Internal ke '/my-class']
```

---

### 2.3 Alur Course Player & Interaksi Multi-Tab

Di dalam ruang belajar (`CoursePlayerDynamic`), pengguna memiliki 4 tab kerja:

```
[ Course Navigation Tabs ]
  |-- (1) Tab Overview:
  |       - Load data ringkasan kelas, tools, dan profil instruktur.
  |       - Render deskripsi HTML via Typography engine ('prose').
  |
  |-- (2) Tab Materials (Silabus & Langkah Pembelajaran):
  |       - Pilih daftar artikel / langkah kerja.
  |       - Klik 'Tandai Selesai' -> Optimistic UI update progress bar.
  |       - Buka tautan Google Drive / Slide Viewer.
  |
  |-- (3) Tab Videos (Daftar Putar Video):
  |       - Request API `/api/course-video/list?courseId=...&customerId=...`
  |       - Retry otomatis jika koneksi lambat / timeout.
  |       - Pilih video modul -> embed player langsung aktif berganti.
  |
  |-- (4) Tab Assignments (Portofolio & Pengumpulan Tugas):
          - Request data tabel submisi milik user.
          - Tampilkan status tugas & tombol aksi (Add, Edit, Delete).
```

---

### 2.4 Siklus Hidup Penugasan / Assignments (CRUD & Soft-Delete)

Pengumpulan tugas memiliki validasi ketat dan penanganan proxy berlapis:

```mermaid
sequenceDiagram
    autonumber
    actor Student as Pelajar
    participant UI as AssignmentsTab Component
    participant Hook as useAssignments Hook
    participant Proxy as Next.js API Proxy (/api/assignments/crud)
    participant Upstream as Katib Cloud Backend Engine

    Student->>UI: Klik Tombol '+ Kumpul Tugas'
    UI->>UI: Buka Modal, Set Form (project_title, git_repo, deployment_url, description)
    Student->>UI: Isi Formulir & Klik 'Simpan Tugas'
    
    UI->>Hook: submitAssignment('add', payload)
    Hook->>Hook: Validasi Field Wajib (Judul & Deskripsi)
    
    Hook->>Proxy: POST /api/assignments/crud (Body JSON)
    Note over Proxy: Sanitasi 8 Kolom Ketat:<br/>owner_id, course_id, customer_id, date,<br/>project_title, git_repo_url, deployment_url, description
    
    Proxy->>Upstream: Forward POST /add/course_assignment (Bearer Token)
    Upstream-->>Proxy: Return Respons JSON (200 OK / Error)
    Proxy-->>Hook: Return Clean JSON Data
    
    alt Simpan Berhasil
        Hook-->>UI: Sukses!
        UI->>UI: Tutup Modal Form, Munculkan Toast Sukses
        UI->>Hook: Trigger fetchAssignments (Refresh Tabel Otomatis)
    else Simpan Gagal
        Hook-->>UI: Gagal (Pesan Error API)
        UI->>UI: Tetap Buka Modal, Tampilkan Pesan Error di Toast
    end

    opt Proses Hapus Tugas (Soft-Delete)
        Student->>UI: Klik Tombol Hapus pada Baris Tugas
        UI->>UI: Tampilkan Modal Konfirmasi Penghapusan
        Student->>UI: Konfirmasi Hapus
        UI->>Proxy: PUT /api/assignments/crud?id=:assignmentId (Body: { visibility: 'no' })
        Proxy->>Upstream: PUT /delete/course_assignment/:assignmentId
        Upstream-->>Proxy: Sukses Update Visibilitas
        Proxy-->>UI: Tugas Terhapus dari Tampilan
        UI->>Hook: Refresh Tabel Submisi
    end
```

---

### 2.5 Alur Manajemen Profil & Unggah Foto

```mermaid
flowchart TD
    StartProfile[User Buka Halaman '/profile'] --> LoadData[Fetch Profil & Statistik Siswa]
    LoadData --> UserEdits[User Mengubah Data: Bio, Pekerjaan, Institusi, Kota]
    
    UserEdits --> UserTypesRegion[User Mengetik Nama Kota di Kolom Wilayah]
    UserTypesRegion --> DebounceQuery[Debounce 300ms]
    DebounceQuery --> FetchRegionApi[GET /api/region?keyword=...]
    FetchRegionApi --> ShowDropdown[Tampilkan Daftar Rekomendasi Wilayah]
    ShowDropdown --> SelectRegion[User Memilih Salah Satu Kota]
    
    SelectRegion --> ClickSave[Klik Tombol 'Simpan Perubahan']
    ClickSave --> PutProfileApi[PUT /api/profile/update]
    PutProfileApi --> SaveSuccess[Toast: 'Profil Berhasil Diperbarui!']

    subgraph FotoProfil [Unggah Foto Profil]
        UserChoosesFile[User Memilih File Foto .JPG/.PNG] --> ValidateFileSize{Ukuran <= 2MB?}
        ValidateFileSize -- Melebihi --> ShowSizeError[Toast: 'Ukuran file maksimal 2MB']
        ValidateFileSize -- Valid --> SendMultipart[Kirim FormData ke POST /api/profile/upload-photo]
        SendMultipart --> ProxyKatibUpload[Proxy Meneruskan PUT ke Katib /update/customer_photo/:id]
        ProxyKatibUpload --> UpdateAvatarState[Update State Avatar Global & LocalStorage]
    end
```

---

### 2.6 Alur Penerbitan & Unduh Sertifikat Digital

```mermaid
flowchart TD
    UserOpensCertTab[User Membuka Tab 'Sertifikat' di Profil] --> FetchEligibility[GET /api/certificate?courseId=...&customerId=...]
    
    FetchEligibility --> CheckCertData{Data Sertifikat Tersedia?}
    CheckCertData -- Belum Ada / Belum Lulus --> ShowLockedCert[Tampilkan Template Sertifikat Terkunci + Keterangan Syarat]
    
    CheckCertData -- Lulus & Diterbitkan --> RenderCertCanvas[Render Sertifikat di Canvas HTML]
    
    RenderCertCanvas --> InjectDynamicElements[Suntikkan: Nama Siswa, Judul Kursus, Nomor Seri, TTD Instruktur Dinamis]
    InjectDynamicElements --> EnableExportBtn[Tombol 'Download PDF' Aktif]
    
    EnableExportBtn --> UserClicksDownload[User Mengklik Tombol 'Download PDF']
    UserClicksDownload --> TriggerHtmlToImage[html-to-image Mengonversi Canvas DOM ke PNG High-DPI]
    TriggerHtmlToImage --> InitJsPdf[Inisialisasi Dokumen jsPDF Format Landscape A4]
    InitJsPdf --> SavePdfFile[Browser Memicu Unduhan: 'Sertifikat-NgodingAI-[Nama].pdf']
```

---

## 3. Matriks Penanganan Kondisi Khusus & Edge Cases

| Skenario Kasus | Perilaku Sistem (SOT Standard) | Pesan UI / Feedback Pengguna |
| :--- | :--- | :--- |
| **Token Session Expired / Rusak** | Middleware/SessionGuard menangkap status 401 dan membersihkan cookie. | Redirect mulus ke `/` dengan Toast info: *"Sesi Anda telah berakhir, silakan masuk kembali."* |
| **User Mengetik URL Kelas Sembarang (Fiktif)** | SSR menangkap 404 dari Katib, heningkan log merah menjadi info peringatan. | Render template estetik *"Kelas Tidak Ditemukan"* dengan tombol navigasi balik ke `/my-class`. |
| **User Mencoba Akses Kelas yang Belum Dibeli** | `CourseAccessGuard` memblokir render konten kelas. | Render Upselling Canvas dengan banner gembok dan tombol *"Daftar Kelas Ini"* menuju landing page Inovasia. |
| **Koneksi Lambat / Jaringan Drop saat Video List** | Next.js API proxy memberlakukan 3x automated retry backoff (interval 1.5s) dengan abort controller 8 detik. | Skeleton loader tetap tampil; jika 3x gagal, tampilkan tombol retry ramah pengguna. |
| **Paste Kode OTP dari SMS/WhatsApp** | Hook `useAuthLogic` mem-parse string numerik 6 digit, mengisi semua kotak, dan memfokuskan kotak terakhir. | Kotak terisi seketika dan tombol verifikasi siap ditekan. |
| **File Foto Profil Terlalu Besar (> 2MB)** | Validasi sisi klien pada event input file sebelum FormData dibuat. | Toast peringatan warna merah: *"Ukuran gambar tidak boleh melebihi 2MB."* |
| **Format Tanggal Penugasan Berbeda** | Proxy secara otomatis menormalkan format `DD/MM/YYYY` menjadi `YYYY-MM-DD` standar ISO database. | Data tersimpan rapi tanpa error penolakan format tanggal dari upstream. |
