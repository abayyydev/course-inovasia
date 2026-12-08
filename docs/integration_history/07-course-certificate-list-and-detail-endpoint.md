# DOKUMENTASI INTEGRASI: ENDPOINT LIST & DETAIL SERTIFIKAT KURSUS
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Modul:** E-Certificate (Tampilan Awal Resume & Detail Cetak Sertifikat)  
**Tanggal:** 23 September 2026  
**File Terkait:**
- `types/index.ts`
- `app/api/certificate/route.ts`
- `hooks/useCertificatesTab.ts`
- `components/profile/CertificatesTab.tsx`
- `docs/integration_api/2026-09-10_Quiz_Notification_Ecert_Docs.md`

---

## 1. Latar Belakang & Tujuan Integrasi
Menyediakan integrasi terstandar antara backend Katib dan frontend LMS untuk menampilkan resume sertifikat pada tampilan awal tab sertifikat profil siswa serta tampilan detail saat sertifikat dipilih untuk dicetak.

Sebelumnya, tampilan awal sertifikat masih mengandalkan querying data tugas siswa (`useAssignments`). Integrasi ini beralih ke endpoint khusus backend Katib:
1. `GET /list/course_certificate/:customer_id` untuk menyajikan seluruh sertifikat dari kursus yang diikuti secara langsung dengan status penerbitan (`issued`, `pending_review`, `no_assignment`).
2. `GET /detail/course_certificate/:course_id/:customer_id` untuk mengambil rincian lengkap teks pencapaian (*achievement*), tanggal terbit, dan tautan tanda tangan resmi instruktur (`instructor_sign`).

---

## 2. Alur Integrasi Teknis

### 2.1 Endpoint List Sertifikat (`/list/course_certificate/:customer_id`)
- **Fungsi:** Mengambil data seluruh kursus dan status sertifikat milik siswa untuk tampilan awal (grid kartu sertifikat).
- **Request URL:** `${baseUrl}/list/course_certificate/${customerId}`
- **Auth Header:** `Authorization: Bearer <AUTH_TOKEN>`
- **Response Format:**
```json
{
  "listData": [
    {
      "course_id": 18,
      "course": "In House Training: Backend System Development with AI Advance",
      "course_title": "In House Training: Backend System Development with AI Advance",
      "full_name": "Andita Urban",
      "achievement": "for successfully completing the “Backend System Development with AI Advance” workshop...",
      "issued": "19 August 2026",
      "course_url": "https://ngodingai.inovasia.co.id",
      "certificate_status": "issued",
      "status_message": "Sertifikat tersedia"
    }
  ]
}
```

### 2.2 Endpoint Detail Sertifikat (`/detail/course_certificate/:course_id/:customer_id`)
- **Fungsi:** Mengambil detail lengkap kanvas sertifikat saat pengguna memilih salah satu kartu sertifikat yang statusnya `issued`.
- **Request URL:** `${baseUrl}/detail/course_certificate/${courseId}/${customerId}`
- **Auth Header:** `Authorization: Bearer <AUTH_TOKEN>`
- **Response Format:**
```json
{
  "detail": {
    "success": true,
    "data": {
      "customer_id": 32455,
      "full_name": "Andita Urban",
      "achievement": "for successfully completing the “Backend System Development with AI Advance” workshop...",
      "issued": "19 August 2026",
      "instructor_name": "Andita Urban",
      "instructor_sign": "https://prod.katib.cloud/photo/user_ttd/ttd-andita.png",
      "course_url": "https://ngodingai.inovasia.co.id"
    }
  }
}
```

### 2.3 Integrasi Frontend & Tanda Tangan Dinamis
- Data `instructor_sign` dari backend langsung dirender pada kanvas HTML5/image dengan fallback cerdas ke path default jika link backend tidak tersedia.
- Status `certificate_status` menentukan interaksi tombol:
  - `issued` -> Tombol aktif "Lihat Sertifikat".
  - `pending_review` -> Tombol disabled "Menunggu Review Mentor".
  - `no_assignment` -> Tombol navigasi "Kumpulkan Tugas".

---

## 3. Status Pengujian & Verifikasi
- [x] Respon `listData` berhasil diparsing dan dirender pada grid kartu sertifikat tampilan awal.
- [x] Respon `detail.data` berhasil mengisi kanvas sertifikat A4 secara presisi.
- [x] Tanda tangan instruktur dari properti `instructor_sign` termuat dan tampil proporsional saat diekspor ke format PDF.
