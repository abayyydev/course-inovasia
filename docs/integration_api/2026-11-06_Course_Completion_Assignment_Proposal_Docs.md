# Dokumentasi Integrasi: Proposisi Pengumpulan Assignment pada Modal Selesai Kelas

**Tanggal**: 2026-11-06  
**Status**: Active / Production Ready  
**Terkait**: User Flow penyelesaian seluruh materi kelas, direct call-to-action (CTA) pengumpulan tugas akhir (assignment), dan pemenuhan syarat sertifikat kelulusan.

---

## 1. Latar Belakang & Alur Pengguna

Pada sistem LMS NgodingAI, sertifikat kelulusan resmi (*e-certificate*) diterbitkan hanya setelah siswa menyelesaikan seluruh materi dan mengirimkan tugas akhir (*assignment*) yang kemudian ditinjau oleh instruktur.

Sebelumnya, modal penuntasan materi belum secara eksplisit mengedukasi siswa mengenai kewajiban ini, sehingga siswa sering mengira sertifikat langsung muncul tanpa mengerjakan assignment.

### Alur yang Disempurnakan:
1. Siswa menyelesaikan seluruh chapter dan materi pada `DynamicMaterialsTab`.
2. Muncul modal selebrasi modern: **"Selamat! Anda Menyelesaikan Semua Materi 🎉"**.
3. Di dalam modal, ditampilkan kartu edukasi / proposisi:
   - **Lencana**: `Wajib`
   - **Judul**: *Klaim E-Certificate Kelulusan Resmi*
   - **Instruksi**: *Sertifikat resmi hanya dapat diterbitkan setelah Anda mengumpulkan tugas akhir (assignment). Kirimkan tautan repository GitHub dan demo proyek Anda sekarang agar segera dievaluasi oleh tim instruktur!*
4. Tombol aksi utama: **"Kirim Assignment Sekarang"**:
   - Menutup modal penyelesaian materi.
   - Mengirim event `switchTab` ke tab `assignments`.
   - Mengirim event `openAssignmentModal` untuk otomatis membuka modal formulir penugasan (*Add Assignment Modal*).

---

## 2. Event Dispatching Kontrak Antar-Komponen

| Nama Event | Payload / Detail | Penerima | Aksi |
| :--- | :--- | :--- | :--- |
| `switchTab` | `'assignments'` | `CoursePlayerDynamic.tsx` | Mengalihkan tab aktif ke tab tugas |
| `openAssignmentModal` | - | `AssignmentsTab.tsx` | Membuka modal input assignment secara instan |
