# Riwayat Maintenance #11: Sinkronisasi Status Progres Kelas "Selesai" vs "Lanjutkan"

**Kategori:** User Experience, State Management, Integrasi API  
**Tanggal Pembaruan:** 23 Oktober 2026  
**Daftar File Terdampak:**
- `app/(dashboard)/my-class/page.tsx`
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `docs/integration_api/2026-10-23_Course_Progress_Completion_Docs.md`
- `docs/integration_history/11-my-courses-progress-completion-badge.md`

---

## 1. Masalah Awal / Root Cause
1. Label status di kartu kursus halaman `/my-class` dikodekan statis (`<div className="...">Lanjutkan</div>`).
2. Siswa yang telah menyelesaikan 100% materi tidak mendapatkan visual status penyelesaian pada kartu kelas di dashboard, sehingga membingungkan mana kelas yang sedang berjalan vs kelas yang sudah tamat.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. **Penyimpanan Cache Progres:**
   - Menambahkan penyimpanan otomatis `course_progress_${courseSlug}` dan `course_progress_${course_id}` pada `components/course/tabs/DynamicMaterialsTab.tsx` ketika `fetchCurriculum` menerima persentase dari `detail.progress_summary.percentage`.
2. **Sinkronisasi Asinkron di Dashboard `/my-class`:**
   - Menambahkan state `progressMap` (`Record<number, number>`).
   - Melakukan pembacaan awal dari `localStorage` untuk menghindari layout shift.
   - Menjalankan fetch paralel dengan `Promise.allSettled` memanggil endpoint `${BASE_URL}/detail/course_curriculum/${course.course_id}/${customerId}` dengan token autentikasi.
3. **Kondisional Tampilan Badge:**
   - Jika `progress >= 100%`:
     ```tsx
     <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
       <span className="material-symbols-outlined text-[13px] leading-none">check_circle</span>
       Selesai
     </div>
     ```
   - Jika `progress < 100%`:
     ```tsx
     <div className="text-[10px] font-bold text-[#00BCD4] bg-[#00BCD4]/10 px-2 py-1 rounded">
       Lanjutkan
     </div>
     ```

---

## 3. Hasil Verifikasi & Pengujian
- **Verifikasi TypeScript:** Berhasil lolos dengan `npx tsc --noEmit` (kode keluar 0).
- **Kompatibilitas:** Mematuhi aturan isolasi `NEXT_PUBLIC_API_BASE_URL` dan aturan otentikasi Bearer token.
