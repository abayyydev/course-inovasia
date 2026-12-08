# Riwayat Integrasi #24: Sinkronisasi Reaktif Status Sertifikat di Tab Assignment & Profile Certificates

## 📌 Metadata & File Terdampak
- **Modul**: Real-Time Certificate Status Sync (Assignments Tab & Profile Certificates Tab)
- **Tanggal Integrasi**: 6 November 2026
- **File Terdampak**:
  - [`app/api/certificate/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/certificate/route.ts)
  - [`hooks/useCertificatesTab.ts`](file:///C:/laragon/www/ngodingai-lms/hooks/useCertificatesTab.ts)
  - [`components/profile/CertificatesTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/profile/CertificatesTab.tsx)
  - [`components/course/tabs/AssignmentsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/AssignmentsTab.tsx)

---

## 1. Latar Belakang & Tujuan
1. **Deteksi Status Sertifikat Aktual Pasca Review Mentor**:
   Sebelumnya, siswa yang telah mengumpulkan tugas praktik tidak mengetahui secara langsung apakah tugasnya telah dinilai mentor atau apakah sertifikat kelulusannya sudah terbit tanpa me-reload penuh halaman browser atau logout/login.
2. **Sinkronisasi Reaktif di Tab Assignment**:
   Menyediakan pemeriksaan status sertifikat secara mandiri dan real-time di tab Assignment (`AssignmentsTab.tsx`) menggunakan proxy internal `/api/certificate` dengan header `no-store` dan timestamp cache-buster.
3. **Pembaruan Instan pada Tab Profile Certificates**:
   Memastikan saat siswa berpindah atau me-refresh tab Certificates di profil, data diambil secara fresh dari backend Katib Cloud tanpa terhambat cache browser atau CDN.

---

## 2. Alur Integrasi Teknis

### 2.1 API Proxy Hardening (`app/api/certificate/route.ts`)
- Menambahkan instruksi App Router Next.js:
  ```ts
  export const dynamic = 'force-dynamic';
  export const revalidate = 0;
  ```
- Menambahkan header `Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate`.
- Menyisipkan parameter query `?t=${Date.now()}` saat meneruskan request ke upstream backend Katib Cloud agar data review mentor langsung terefleksi seketika.

### 2.2 Sinkronisasi Reaktif pada Tab Assignment (`AssignmentsTab.tsx`)
- Menambahkan state status sertifikat: `certStatus: 'loading' | 'issued' | 'pending_review' | 'not_submitted'`.
- Fungsi `checkCourseCertificate`:
  - Mengambil `customerId` sesi dan memverifikasi ketersediaan sertifikat kursus melalui `/api/certificate?courseId=...&customerId=...`.
  - Mengintegrasikan fallback deteksi langsung terhadap review tugas tabel (`item.reviewed === "yes"`).
- **Banner Dinamis Multi-Kondisi**:
  1. *Issued*: Banner hijau emerald dengan ucapan selamat, status *"Tersedia"*, dan CTA *"Buka E-Certificate"*.
  2. *Pending Review*: Banner kuning amber *"Tugas Sedang Dalam Proses Evaluasi Mentor"*, status badge berkedip *"Menunggu Review"*, serta tombol *"Cek Ulang"* dan *"Tab Sertifikat"*.
  3. *Not Submitted*: Banner panduan pengumpulan tugas.
- **Tombol Segarkan Data**: Tombol manual di header untuk menyinkronkan data tugas dan status sertifikat sekaligus (`handleManualRefresh`).

### 2.3 Optimalisasi Tab Profile Certificates (`useCertificatesTab.ts` & `CertificatesTab.tsx`)
- Fungsi `fetchCertificatesList` dialihkan memprioritaskan proxy internal `/api/certificate?customerId=...&t=...` dengan mode `cache: 'no-store'`.
- Menambahkan tombol *"Segarkan Status"* pada header kartu sertifikat di halaman profil.

---

## 3. Status Verifikasi
- TypeScript checking (`tsc --noEmit`): Lulus 0 error.
- Next.js build: Lulus 100%.
