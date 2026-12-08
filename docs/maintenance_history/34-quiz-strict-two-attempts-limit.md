# Riwayat Maintenance: 34 - Quiz Strict Two Attempts Limit (Batas Maksimal 2x Mutlak)

## Kategori
Business Rule Enforcement, Assessment Integrity & Access Control

## Tanggal Pembaruan
10 November 2026

## File Terdampak
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `components/course/quiz/StudentQuizModal.tsx`
- `ngodingai-lms-API/components/lms/course-quiz/add.js`
- `docs/integration_history/34-quiz-strict-two-attempts-limit.md`
- `docs/maintenance_history/34-quiz-strict-two-attempts-limit.md`

---

## Deskripsi Masalah Awal (Root Cause)
1. **Bypass Percobaan Berbasis Kelulusan**:
   Logika awal mengecualikan siswa yang telah lulus (`is_passed === 1`) dari batasan 2x percobaan dengan tujuan latihan mandiri ("Kerjakan Ulang Kuis (Latihan)"). Akibatnya, siswa yang sudah mencoba 2 kali dan lulus tetap dapat membuka lembar kuis ke-3 kalinya.
2. **Ketiadaan Validasi Server-Side pada Backend Submit**:
   Endpoint `POST /submit/course_quiz` di backend hanya meng-increment `last_attempt + 1` tanpa menolak apabila `last_attempt >= 2`.

---

## Tindakan Pemeliharaan (Maintenance Actions)

### 1. Refactoring Prioritas Rendering Tombol Kartu Kuis
- Menempatkan evaluasi `activeChapter.quizData.attempts >= 2` sebagai kondisi teratas pada [DynamicMaterialsTab.tsx](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/DynamicMaterialsTab.tsx).
- Menonaktifkan tombol pengerjaan dengan status "Batas 2x Percobaan Tercapai" secara mutlak bagi seluruh status kelulusan.

### 2. Penghapusan Toleransi Kelulusan di Modal Kuis
- Pada [StudentQuizModal.tsx](file:///C:/laragon/www/ngodingai-lms/components/course/quiz/StudentQuizModal.tsx), mengubah `isLimitReached = !isPassed && currentAttemptsCount >= MAX_ATTEMPTS` menjadi `isLimitReached = currentAttemptsCount >= MAX_ATTEMPTS`.
- Menambahkan pemeriksaan live attempts via API langsung ke server saat modal dibuka untuk mencegah data stale.

### 3. Perlindungan Server-Side di API Backend
- Memperbarui fungsi `submitQuiz()` pada [ngodingai-lms-API/components/lms/course-quiz/add.js](file:///C:/laragon/www/ngodingai-lms-API/components/lms/course-quiz/add.js) untuk membatalkan transaksi dan mengembalikan error jika percobaan sebelumnya sudah mencapai 2 kali.

---

## Hasil Verifikasi & Pengujian
- **Penguncian Mutlak**: Kuis tidak dapat dikerjakan lebih dari 2 kali dalam kondisi apa pun.
- **Review Jawaban Tetap Aktif**: Tombol pembahasan kuis tetap dapat diakses untuk evaluasi belajar.
- **Konsistensi Backend & Frontend**: Keduanya menyepakati batas maksimal 2x pengerjaan kuis.
