# Riwayat Integrasi: 64 - Resolusi Base URL Dinamis Proxy Kuis & Dukungan Status Publish/Published

**Tanggal:** 27 November 2026  
**Penulis:** AI Assistant & Frontend Engineering Team  
**Branch:** `master` / `main`  
**File Terdampak:**
- `app/api/course-quiz/route.ts`
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `app/(dashboard)/my-class/page.tsx`
- `docs/BASE_URL_GUIDE.md`
- `docs/API-SPEC.md`
- `docs/integration_api/2026-11-27_Curriculum_Order_Index_and_Draft_Status_Docs.md`

---

## 1. Latar Belakang & Masalah
Kuis per section sempat tidak muncul di tab Materials pada lingkungan Vercel karena:
1. `app/api/course-quiz/route.ts` masih menggunakan `API_BASE_URL` statis yang membaca `http://localhost:3000` dari `.env`.
2. Filter kuis di frontend hanya menerima `status === "publish"`, padahal backend juga dapat menggunakan `"published"`.

---

## 2. Alur Perbaikan Teknis
1. Menambahkan `resolveQuizBaseUrl(request)` di `app/api/course-quiz/route.ts` pada method `GET`, `POST`, dan `DELETE` untuk mendeteksi host (`inovasia.co.id` → `https://prod.katib.cloud`, `*.vercel.app`/dev → `https://dev.katib.cloud`) tanpa memanggil `localhost` di serverless.
2. Memperbarui filter kuis pada `DynamicMaterialsTab.tsx` dan `app/(dashboard)/my-class/page.tsx` agar menerima `"publish"` maupun `"published"` (*case-insensitive*), sambil tetap menyembunyikan `"draft"`.
3. Memperbarui dokumen SOT (`docs/BASE_URL_GUIDE.md`, `docs/API-SPEC.md`, dan dokumen integrasi terkait).

---

## 3. Status Verifikasi
- `npx tsc --noEmit`: Lolos 0 error.
- `npm run build`: Lolos sukses.
