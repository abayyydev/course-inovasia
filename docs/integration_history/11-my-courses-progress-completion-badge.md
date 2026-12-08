# Riwayat Integrasi #11: Indikator Kelulusan & Progres Kelas di Kartu "My Courses"

**Tanggal:** 23 Oktober 2026  
**Modul Terdampak:**
- `app/(dashboard)/my-class/page.tsx`
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `docs/integration_api/2026-10-23_Course_Progress_Completion_Docs.md`

---

## 1. Latar Belakang & Tujuan
Sebelumnya, seluruh kartu kursus pada halaman **Kelas Saya** (`/my-class`) secara statis selalu menampilkan badge *"Lanjutkan"*, tanpa mempedulikan apakah pengguna telah menuntaskan seluruh materi hingga 100% atau belum.

Kebutuhan integrasi ini adalah:
1. Mengidentifikasi persentase progres materi kurikulum aktual dari backend Katib Cloud.
2. Menampilkan label/badge **"Selesai"** (badge hijau dengan ikon ceklis) jika progres telah mencapai 100%.
3. Menampilkan label/badge **"Lanjutkan"** (badge biru toska `#00BCD4`) jika progres materi masih di bawah 100%.

---

## 2. Alur Integrasi Teknis

### Endpoint Sumber Data
- `GET ${BASE_URL}/detail/course_curriculum/:course_id/:customer_id`
- Payload: `detail.progress_summary.percentage`

### Dual-Layer Caching & Reactive State
1. **Penyimpanan Lokal:**
   - Di `DynamicMaterialsTab.tsx`, saat data kurikulum dimuat (`fetchCurriculum`), nilai `progress_summary.percentage` disimpan ke `localStorage.setItem('course_progress_' + courseSlug, String(pct))` dan `localStorage.setItem('course_progress_' + course_id, String(pct))`.
2. **Penyajian Cepat di Halaman Kelas Saya:**
   - Di `app/(dashboard)/my-class/page.tsx`, state `progressMap` (`Record<number, number>`) pertama-tama diisi nilai dari `localStorage` agar tidak ada kedipan tampilan.
   - Secara asinkron, `fetchCourses` menjalankan `Promise.allSettled` untuk mengambil progres kurikulum terupdate dari server dan menyinkronkan kembali state `progressMap` dan `localStorage`.

---

## 3. Verifikasi & Pengujian
- **Status Build & Typecheck:** `npx tsc --noEmit` lolos tanpa error.
- **Rendering Progres 100%:** Kartu menampilkan badge hijau bertuliskan **Selesai** dengan ikon centang bulat.
- **Rendering Progres < 100%:** Kartu menampilkan badge toska bertuliskan **Lanjutkan**.
- **Integrasi Tanpa Hardcoded Katib:** Seluruh pemanggilan mengikuti standar `NEXT_PUBLIC_API_BASE_URL`.
