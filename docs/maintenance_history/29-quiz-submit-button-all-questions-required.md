# 29. Quiz Submission Guard & Form Completeness Hardening

## 📋 Informasi Perbaikan
- **Kategori**: User Experience & Assessment Guarding
- **Tanggal**: 10 November 2026
- **Status**: Selesai & Terverifikasi

---

## 🔍 Root Cause / Masalah Awal
- Tombol `Kumpulkan Kuis` aktif sejak awal pengerjaan (soal nomor 1).
- Ketika siswa ingin berpindah soal atau tidak sengaja mengklik tombol kumpulkan, kuis langsung memunculkan konfirmasi atau berisiko terkirim dalam kondisi butir soal kosong.
- Hal ini menimbulkan potensi siswa kehilangan percobaan kuis (maksimal 2x percobaan) dengan skor rendah.

---

## 🔧 Tindakan Perbaikan (Maintenance Actions)
1. **Conditional Activation**:
   - Menambahkan penguncian `disabled={!isAllAnswered}` pada tombol Kumpulkan Kuis di `components/course/quiz/StudentQuizModal.tsx`.
   - Mengubah status visual tombol dari abu-abu gembok (`lock`) menjadi hijau aktif (`check_circle`) secara otomatis ketika `answeredCount >= questions.length`.
2. **Progress Counter on Button Label**:
   - Menampilkan progres butir soal yang sudah terisi langsung pada label tombol: `Kumpulkan Kuis (X/Y)` saat belum lengkap.
3. **Modal Dialog Safety**:
   - Mengunci pembukaan modal konfirmasi dan tombol submit di dalamnya agar terhindar dari submit bypass.

---

## 📊 Hasil Pengujian
1. Saat kuis baru dimulai (0 dari N soal):
   - Tombol kumpulkan kuis disabled, menampilkan `Kumpulkan Kuis (0/N)` dengan icon lock.
2. Saat sebagian soal dijawab (misal 3 dari 5):
   - Tombol tetap disabled, menampilkan `Kumpulkan Kuis (3/5)`.
3. Saat seluruh soal telah dijawab (5 dari 5):
   - Tombol otomatis berubah aktif berwarna hijau `Kumpulkan Kuis` dengan icon `check_circle`.
   - Dialog konfirmasi dapat dibuka dan submit berhasil.
