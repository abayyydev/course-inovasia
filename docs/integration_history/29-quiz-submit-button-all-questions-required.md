# 29. Quiz Submit Button Activation on All Questions Answered

## 📋 Ringkasan Fitur
Validasi kelengkapan jawaban kuis evaluasi sesi secara real-time pada komponen `StudentQuizModal.tsx`. Tombol **Kumpulkan Kuis** diproteksi sehingga hanya aktif ketika siswa telah menjawab seluruh butir soal yang disediakan.

---

## 🎯 Latar Belakang & Kebutuhan
Sebelumnya, tombol "Kumpulkan Kuis" dapat diklik kapan saja saat kuis berlangsung (meskipun masih terdapat soal yang belum dijawab). Hal ini berisiko bagi siswa yang tidak sengaja menekan tombol submit sebelum menyelesaikan semua pertanyaan, sehingga mengurangi skor akhir atau menghabiskan kesempatan percobaan secara sia-sia.

---

## 🛠️ Implementasi Teknis & Solusi

1. **Evaluasi Status Kelengkapan Jawaban**:
   - File: `components/course/quiz/StudentQuizModal.tsx`
   - Menghitung kelengkapan jawaban secara real-time:
     ```ts
     const answeredCount = Object.keys(answers).length;
     const unansweredCount = questions.length - answeredCount;
     const isAllAnswered = questions.length > 0 && answeredCount >= questions.length;
     ```
2. **State & Styling Tombol Kumpulkan Kuis**:
   - **Kondisi Belum Lengkap (`!isAllAnswered`)**:
     - Atribut `disabled={true}`
     - Tampilan visual terkunci (`bg-slate-200 dark:bg-slate-800 text-slate-400 opacity-70 cursor-not-allowed`)
     - Ikon gembok `lock`
     - Teks informatif: `Kumpulkan Kuis (${answeredCount}/${questions.length})`
     - Tooltip bantuan menampilkan jumlah sisa soal yang belum dijawab.
   - **Kondisi Seluruh Soal Terjawab (`isAllAnswered`)**:
     - Atribut `disabled={false}`
     - Tampilan visual aktif emerald berkilau (`bg-emerald-500 hover:bg-emerald-600 text-white cursor-pointer active:scale-95 animate-pulse`)
     - Ikon centang `check_circle`
     - Teks: `Kumpulkan Kuis`
3. **Proteksi Dialog Konfirmasi**:
   - Dialog konfirmasi `showSubmitConfirm` hanya dapat dibuka jika `isAllAnswered === true`.
   - Tombol "Ya, Kumpulkan" di dalam modal konfirmasi turut memiliki proteksi `disabled={!isAllAnswered}`.

---

## 📁 File Terdampak
1. `components/course/quiz/StudentQuizModal.tsx`
2. `docs/integration_history/29-quiz-submit-button-all-questions-required.md`
3. `docs/maintenance_history/29-quiz-submit-button-all-questions-required.md`

---

## 🧪 Status Verifikasi
- TypeScript compile lolos (0 error).
- Tombol responsif dinamis terhadap setiap pemilihan opsi jawaban soal (A, B, C, D).
