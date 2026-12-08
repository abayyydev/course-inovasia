# Riwayat Maintenance: 67 - Perbaikan Kuis Section Hilang (Proxy Base URL & Status Publish/Published)

**Kategori:** API Hardening & Curriculum Sync  
**Tanggal:** 27 November 2026  
**File Terdampak:**
- `app/api/course-quiz/route.ts`
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `app/(dashboard)/my-class/page.tsx`

---

## 1. Deskripsi Masalah & Root Cause
- **Gejala:** Kuis di akhir section materi tidak muncul di daftar materi.
- **Root Cause:**
  - `app/api/course-quiz/route.ts` menggunakan `API_BASE_URL` level modul yang mengarah ke `http://localhost:3000` saat env lokal terbaca di Vercel serverless, sehingga fetch kuis gagal `ECONNREFUSED`.
  - Filter `q.status === "publish"` berpotensi menyaring kuis jika status bernilai `"published"`.

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. Mengganti resolusi URL statis menjadi `resolveQuizBaseUrl(request)` per request pada `GET`, `POST`, dan `DELETE` di `app/api/course-quiz/route.ts`.
2. Memperluas filter status kuis pada `DynamicMaterialsTab.tsx` dan `my-class/page.tsx` untuk menerima `"publish"` dan `"published"` (*case-insensitive*).
3. Menyimpan aturan baru ke dokumen SOT (`docs/BASE_URL_GUIDE.md` & `docs/API-SPEC.md`).

---

## 3. Hasil Verifikasi
- `npx tsc --noEmit`: Lolos tanpa error.
- `npm run build`: Lolos sukses.
