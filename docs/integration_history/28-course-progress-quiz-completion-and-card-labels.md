# 28. Course Progress Quiz Completion & Card Action Labels Synchronization

## 📋 Ringkasan Fitur
Sinkronisasi cerdas progres belajar terpadu (materi bacaan/video + kuis evaluasi sesi) serta label aksi dinamis pada kartu kelas di halaman "Kelas Saya" (`/my-class`).

---

## 🎯 Latar Belakang & Masalah
1. Sebelumnya, persentase kurikulum hanya diambil dari `progress_summary.percentage` Katib backend yang semata-mata menghitung materi biasa (`materials`). Jika siswa telah membaca semua artikel/video tetapi belum mengerjakan kuis atau belum lulus (`is_passed !== 1`), progress bar keliru menampilkan 100% (selesai).
2. Label pada kartu kelas sebelumnya hanya bernilai biner ("Selesai" jika `>= 100%`, selain itu "Lanjutkan"), tanpa mempertimbangkan tahapan spesifik pengerjaan kuis siswa.

---

## 🛠️ Implementasi Teknis & Solusi

### 1. Perhitungan Progres Terpadu (Integrated Progress)
- File terdampak: `components/course/tabs/DynamicMaterialsTab.tsx` dan `app/(dashboard)/my-class/page.tsx`.
- Menggabungkan materi biasa dan kuis berstatus `publish` ke dalam urutan pembelajaran sekuensial.
- **Integritas Progres:**
  - Jika terdapat kuis yang berstatus `publish` dan siswa belum lulus (`is_passed !== 1`), progres **DILARANG** mencapai 100% (dibatasi maksimal 95% atau proporsional).
  - Progres hanya dinyatakan 100% jika **seluruh materi selesai DAN seluruh kuis ter-publish telah lulus**.
  - Tombol **Selesai** di materi terakhir (`handleFinishCourse`) melakukan proteksi: jika masih ada kuis yang belum lulus, sistem menolak penyelesaian, memunculkan toast peringatan, dan mengarahkan siswa langsung ke kuis tersebut.

### 2. Label Aksi Dinamis pada Kartu Kelas (`/my-class`)
Sistem menelusuri item pembelajaran sekuensial yang belum diselesaikan siswa:
1. **"Kerjakan Quiz"** (Badge Ungu dengan ikon kuis `quiz`):
   - Muncul apabila item aktif saat ini yang harus dikerjakan adalah kuis yang belum dikerjakan / belum lulus (atau materi pada sesi tersebut telah selesai dibaca namun kuisnya belum lulus).
2. **"Lanjutkan"** (Badge Cyan dengan ikon `play_circle`):
   - Muncul apabila siswa sedang membaca materi biasa, ATAU setelah kuis lulus siswa masih harus membaca materi di modul selanjutnya.
3. **"Selesai"** (Badge Hijau dengan ikon `check_circle`):
   - Muncul apabila **seluruh materi dan seluruh kuis sudah tuntas diselesaikan dan lulus 100%**.

### 3. Visual Progress Bar pada Kartu Kelas
- Menampilkan visual progress bar tipis pada setiap kartu kelas di `/my-class` dengan pewarnaan dinamis:
  - Hijau (`emerald-500`) saat status `completed`.
  - Ungu (`purple-500`) saat status `need_quiz`.
  - Cyan (`#00BCD4`) saat status `continue`.

---

## 📁 File Terdampak
1. `components/course/tabs/DynamicMaterialsTab.tsx`
2. `app/(dashboard)/my-class/page.tsx`
3. `lib/auth.ts`
4. `docs/integration_history/28-course-progress-quiz-completion-and-card-labels.md`
5. `docs/maintenance_history/28-course-progress-quiz-completion-and-card-labels.md`

---

## 🧪 Status Verifikasi
- Build Next.js lolos (0 type error).
- Cache lokal `course_progress_${id}` dan `course_action_${id}` tersinkronisasi mulus tanpa layout shift.
