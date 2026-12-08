# Riwayat Integrasi: 34 - Quiz Strict Two Attempts Limit (Batas Maksimal 2x Mutlak)

## Informasi Integrasi
- **Fitur**: Penguncian Mutlak Batas Maksimal 2x Percobaan Pengerjaan Kuis
- **File Terdampak**:
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `components/course/quiz/StudentQuizModal.tsx`
  - `ngodingai-lms-API/components/lms/course-quiz/add.js`
- **Tanggal**: 10 November 2026
- **Status**: Berhasil Diintegrasikan & Teruji Penuh

---

## Latar Belakang & Tujuan
Sebelumnya, sistem kuis menerapkan toleransi di mana jika seorang siswa telah mencapai nilai kelulusan (`is_passed === 1`), tombol kuis pada kartu kurikulum berubah menjadi "Kerjakan Ulang Kuis (Latihan)" dan kondisi batas maksimal `isLimitReached = !isPassed && currentAttemptsCount >= MAX_ATTEMPTS` mengizinkan pengerjaan ke-3 dan seterusnya sebagai sesi latihan.

Namun, sesuai kebijakan evaluasi akademik kuis kursus:
1. Batas pengerjaan kuis **WAJIB 2x secara MUTLAK**.
2. Baik siswa yang berstatus lulus maupun belum lulus, apabila telah mencapai $\ge 2$ kali pengerjaan (`attempts >= 2`), kuis **DIKUNCI TOTAL**.
3. Siswa tidak diperkenankan lagi memulai atau mengulang kuis, dan tombol utama berubah menjadi **"Batas 2x Percobaan Tercapai"** (*disabled* dengan ikon gembok `lock`).
4. Siswa tetap dapat meninjau hasil dan butir pembahasannya kapan saja melalui tombol **"Lihat Pembahasan & Riwayat"**.

---

## Alur & Implementasi Teknis

### 1. Penataan Kondisi Prioritas di Kartu Kuis (`DynamicMaterialsTab.tsx`)
Pengecekan jumlah percobaan (`attempts >= 2`) dinaikkan ke tingkat prioritas pertama sebelum evaluasi status kelulusan:
```tsx
{activeChapter.quizData.attempts >= 2 ? (
  <>
    <button disabled className="...">
      <span className="material-symbols-outlined text-lg">lock</span>
      <span>Batas 2x Percobaan Tercapai</span>
    </button>
    <button type="button" onClick={...}>
      <span className="material-symbols-outlined text-lg text-amber-400">history</span>
      <span>Lihat Pembahasan & Riwayat</span>
    </button>
  </>
) : activeChapter.quizData.is_passed === 1 ? (
  // Siswa lulus pada percobaan ke-1: Tersisa 1x kesempatan
  <button ...>Ulangi Kuis (Percobaan Ke-2 / Terakhir)</button>
) : (
  <button ...>
    {activeChapter.quizData.attempts > 0 ? "Ulangi Kuis (Percobaan Ke-2 / Terakhir)" : "Mulai Kerjakan Kuis"}
  </button>
)}
```

### 2. Penghapusan Bypass Kelulusan & Live Attempt Checker di Modal (`StudentQuizModal.tsx`)
- Menghapus pengecualian `!isPassed` pada batas kuis:
  ```ts
  const currentAttemptsCount = liveAttempts !== null ? liveAttempts : (currentAttempts ?? (quiz as any)?.attempts ?? 0);
  const isLimitReached = currentAttemptsCount >= MAX_ATTEMPTS;
  ```
- Menambahkan **Live Attempt Checker** via `action=history` langsung ke database backend saat modal dibuka untuk mencegah data stale dari parent.
- Memperbarui state `liveAttempts` seketika saat submit kuis berhasil dicatat.

### 3. Hardening Validasi Server-Side Backend (`ngodingai-lms-API`)
Di dalam `components/lms/course-quiz/add.js`, backend memvalidasi riwayat percobaan siswa sebelum melakukan insert:
```js
const lastAttempt = attemptRows[0]?.last_attempt || 0;
if (lastAttempt >= 2) {
  connection.release();
  return {
    success: false,
    message: 'Batas maksimal 2x percobaan kuis telah tercapai. Kuis telah dikunci permanen.'
  };
}
```

---

## Status Verifikasi & Pengujian
- [x] Siswa dengan 0 percobaan $\rightarrow$ tombol menampilkan "Mulai Kerjakan Kuis" (Percobaan 1 dari 2).
- [x] Siswa dengan 1 percobaan (lulus/belum) $\rightarrow$ tombol menampilkan "Ulangi Kuis (Percobaan Ke-2 / Terakhir)".
- [x] Siswa dengan $\ge 2$ percobaan $\rightarrow$ tombol terkunci mutlak "Batas 2x Percobaan Tercapai".
- [x] Tombol "Lihat Pembahasan & Riwayat" tetap dapat dibuka untuk memeriksa pembahasan.
- [x] API backend menolak request submit jika riwayat $\ge 2$.
- [x] Build verifikasi frontend $\rightarrow$ `npm run build` sukses 100%.
