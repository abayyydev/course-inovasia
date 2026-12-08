# Riwayat Integrasi: 32 - Quiz Auto-Save Draft and Resume

## Informasi Integrasi
- **Fitur**: Auto-Save Draft & Resume Pengerjaan Kuis Siswa
- **File Terdampak**:
  - `components/course/quiz/StudentQuizModal.tsx`
  - `lib/auth.ts`
  - `docs/integration_api/2026-11-10_Quiz_Draft_And_Resume_API_Request.md`
- **Tanggal**: 10 November 2026
- **Status**: Berhasil Diintegrasikan & Teruji

---

## Latar Belakang & Tujuan
Sebelumnya, ketika siswa sedang mengerjakan kuis evaluasi kurikulum dan secara tidak sengaja keluar, memuat ulang halaman (refresh), atau menutup browser, jawaban yang telah dipilih berisiko hilang dan siswa harus mengulang dari awal.

Tujuan integrasi ini adalah:
1. Menyimpan lembar jawaban kuis siswa secara otomatis (Auto-Save Draft) tanpa memerlukan tombol simpan manual.
2. Memungkinkan siswa keluar dari kuis secara aman melalui dialog "Simpan & Keluar", di mana status soal yang terisi dan sisa waktu pengerjaan tetap tersimpan.
3. Memberikan pengalaman melanjutkan pengerjaan (Resume Quiz) yang mulus saat modal kuis dibuka kembali, atau opsi untuk mengulang dari awal ("Ulangi dari Awal").
4. Mengamankan pembersihan cache draft saat kuis berhasil disubmit atau saat sesi pengguna berakhir (logout).

---

## Alur & Implementasi Teknis

### 1. Struktur Data Draft (`QuizDraftData`)
Disimpan secara lokal pada storage klien dengan skema kunci terisolasi per kuis dan per siswa:
```ts
interface QuizDraftData {
  quizId: number;
  customerId: string | number;
  answers: Record<number, "a" | "b" | "c" | "d">;
  timeRemaining: number;
  currentQuestionIndex: number;
  savedAt: number;
}
```
Kunci penyimpanan: `quiz_draft_${quizId}_${customerId}`.

### 2. Auto-Save Sinkron & Asinkron
- **Setiap Perubahan Jawaban / Timer**: `useEffect` memantau `stage === "in_progress"` dan secara otomatis menyimpan data draf ke `localStorage`.
- **Event BeforeUnload & Window Popstate**: Jika pengguna menutup tab browser atau menekan tombol navigasi mundur, draf disinkronkan secara instan sebelum halaman ditutup.

### 3. Deteksi Draf & Banner Resume (Tahap Intro)
Saat modal kuis dibuka:
- Sistem membaca apakah terdapat draf yang tersimpan untuk pasangan `quiz_id` dan `customer_id`.
- Jika ada dan waktu masih tersisa (`timeRemaining > 0`):
  - Layar Intro menampilkan kartu draf interaktif: jumlah butir soal terjawab, sisa waktu hitung mundur, dan waktu terakhir disimpan.
  - Tombol aksi utama berubah menjadi:
    - **Lanjutkan Kuis (X/Y Terisi)**: Memulihkan `answers`, `currentQuestionIndex`, dan `timeRemaining` lalu membuka lembar soal kuis.
    - **Ulangi dari Awal**: Menghapus draf dan memulai pengerjaan baru.
    - **Kembali**: Menutup modal tanpa menghapus draf.

### 4. Dialog Konfirmasi "Simpan & Keluar"
Saat siswa menekan tombol keluar di lembar soal:
- Dialog menampilkan ringkasan progres pengerjaan (misal: "4 dari 10 soal terjawab, sisa waktu 08:05").
- Tombol **Simpan & Keluar**: Menyimpan status mutakhir ke draf lalu menutup modal dengan aman.
- Tombol **Lanjutkan Kuis**: Melanjutkan pengerjaan lembar soal saat itu juga.

### 5. Siklus Pembersihan Draf (Lifecycle Cleanup)
- **Submit Sukses**: Saat `handleSubmit()` berhasil mengirim data ke server Katib (`res.success === true`), draf kuis otomatis dihapus dari `localStorage` dan tabel database backend `course_quiz_results_draft`.
- **Logout Pengguna**: Helper `destroySessionAndCache()` di `lib/auth.ts` memindai dan menghapus semua kunci yang berawalan `quiz_draft_`.

### 6. Integrasi Server-Side Cloud Draft & Anti-Cheat Timer Guard
- **Backend API (`ngodingai-lms-API`)**:
  - DDL tabel `course_quiz_results_draft` di MySQL (`mysql/course_quiz_results_draft.sql`).
  - Controller `components/lms/course-quiz/draft.js` (`saveQuizDraft`, `getQuizDraft`, `deleteQuizDraft`).
  - Routes di `components/lms/course-quiz/router.js` (`POST /quiz/draft/save`, `GET /quiz/draft/:quiz_id/:customer_id`, `DELETE /quiz/draft/:quiz_id/:customer_id`).
  - Auto-cleanup pada `POST /submit/course_quiz` (`components/lms/course-quiz/add.js`).
  - Validasi timer anti-cheat di sisi server (`(time_limit * 60) - (NOW() - created_at)`).
- **Next.js API Proxy (`app/api/course-quiz/route.ts`)**:
  - `GET ?action=draft` mem-proxy ke `${baseUrl}/quiz/draft/:quiz_id/:customer_id`.
  - `POST ?action=draft` mem-proxy ke `${baseUrl}/quiz/draft/save`.
  - `DELETE ?action=draft` mem-proxy ke `${baseUrl}/quiz/draft/:quiz_id/:customer_id`.

---

## Status Verifikasi & Pengujian
- [x] Simulasi pemilihan opsi jawaban -> data tersimpan di key `quiz_draft_*` & tersinkron ke server `POST /quiz/draft/save`.
- [x] Simulasi tombol "Simpan & Keluar" -> modal tertutup tanpa error, draf tersimpan di server & lokal.
- [x] Pembukaan kembali kuis -> banner draf tampil lengkap dengan sisa waktu & jumlah soal terisi dari server/lokal.
- [x] Tombol "Lanjutkan Kuis" -> state jawaban, nomor soal terakhir, dan sisa waktu terpulihkan dengan presisi.
- [x] Submit kuis hingga tuntas -> draf otomatis terhapus dari database server `course_quiz_results_draft` dan local storage.
- [x] Logout sesi -> draf terhapus via `destroySessionAndCache()`.
- [x] Anti-cheat server timer -> backend membatasi sisa waktu maksimal sesuai `quiz.time_limit`.
