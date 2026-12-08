# RIWAYAT MAINTENANCE: SINKRONISASI API LIST & DETAIL SERTIFIKAT KURSUS
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Kategori:** API Synchronization, State Management & E-Certificate Refactoring  
**Tanggal:** 23 September 2026  
**File Terdampak:**
- `types/index.ts`
- `hooks/useCertificatesTab.ts`
- `components/profile/CertificatesTab.tsx`
- `app/api/certificate/route.ts`

---

## 1. Deskripsi Masalah & Root Cause
1. **Ketergantungan Tab Sertifikat pada Data Tugas (`useAssignments`):** Sebelumnya, tampilan awal daftar sertifikat bergantung pada pemanggilan data tugas siswa (`useAssignments`). Hal ini menyebabkan inefisiensi fetch, ketidakcocokan data jika kelas tidak memiliki assignment reguler, serta status sertifikat yang tidak sinkron langsung dari sistem sertifikasi backend.
2. **Ketiadaan Tanda Tangan Dinamis Terstruktur:** URL tanda tangan instruktur sebelumnya dirangkai secara manual menggunakan parsing string nama depan instruktur, yang rentan gagal jika nama file tanda tangan di server Katib tidak sesuai konvensi.
3. **Standarisasi Endpoint Katib Terbaru:** Backend Katib telah menyediakan endpoint terpadu `GET /list/course_certificate/:customer_id` untuk list sertifikat dan `GET /detail/course_certificate/:course_id/:customer_id` dengan properti `instructor_sign` langsung di payload respon.

---

## 2. Tindakan Perbaikan (Maintenance Actions)

### 2.1 Penambahan Definisi Tipe TypeScript (`types/index.ts`)
Menambahkan interface terstruktur untuk respon list sertifikat dan detail sertifikat:
- `CourseCertificateListItem`
- `CourseCertificateListResponse`
- `CourseCertificateDetailData`
- `CourseCertificateDetailResponse`

### 2.2 Refactoring Hook Sertifikat (`hooks/useCertificatesTab.ts`)
- Menambahkan state `certificatesList`, `loadingList`, dan `listError`.
- Melakukan pemanggilan langsung ke endpoint `${baseUrl}/list/course_certificate/${customerId}` saat inisialisasi tab profil sertifikat.
- Menyempurnakan pemanggilan detail `${baseUrl}/detail/course_certificate/${selectedCourseId}/${customerId}` dengan mapping data ke state `displayData`.

### 2.3 Refactoring Komponen Presentasional (`components/profile/CertificatesTab.tsx`)
- Tampilan awal merender daftar sertifikat dari `certificatesList` dengan badge status dinamis (`issued`, `pending_review`, `no_assignment`) dan pesan `status_message`.
- Judul kursus pelatihan pada kartu sertifikat dipetakan langsung dari properti `item.course` (dengan fallback aman ke `item.course_title` dan default `"Kursus Pelatihan"`).
- Pada kanvas render sertifikat dan ekspor PDF, gambar tanda tangan instruktur memanfaatkan properti `instructor_sign` dari API backend dengan fallback cerdas ke tanda tangan default bila gambar belum diunggah.

### 2.4 Hardening Proxy Route (`app/api/certificate/route.ts`)
- Memperbarui router internal Next.js agar fleksibel melayani request list (bila hanya `customerId` diberikan) maupun request detail (bila `courseId` dan `customerId` diberikan) ke endpoint `/course_certificate/` backend Katib.

---

## 3. Hasil Verifikasi
- [x] Tampilan awal tab sertifikat berhasil memuat list kursus dan status ketersediaan sertifikat dari endpoint baru.
- [x] Transisi membuka detail sertifikat berjalan mulus tanpa error 401 maupun salah parsing data.
- [x] Kanvas sertifikat menampilkan tanda tangan instruktur asli dari `instructor_sign` dan dapat diunduh ke format PDF A4 secara utuh.
