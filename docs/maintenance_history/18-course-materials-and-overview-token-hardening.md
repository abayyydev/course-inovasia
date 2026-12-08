# 18. Course Materials and Overview Token Hardening

## 1. Kategori
- **Kategori**: API Hardening & State Management
- **Tanggal**: 2026-11-02
- **File Terdampak**:
  - `components/course/tabs/DynamicOverviewTab.tsx`
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `hooks/useAuthLogic.ts`
  - `app/course/[id]/page.tsx`

---

## 2. Deskripsi Masalah Awal (Root Cause)
Setelah rute detail kelas diperbaiki untuk fallback SSR, tab Overview dan Materials di setiap kelas (misal Course 15, 16, 17, 18, 19) menjadi kosong.
Pemeriksaan log network membuktikan bahwa:
- Request client-side ke `https://prod.katib.cloud/v1/curriculums/:id/sections` dan `/v1/customer-roadmaps/...` mengirim header `Authorization: Bearer 4420`.
- Nilai `"4420"` adalah ID numerik customer yang tersimpan di cookie `api_token` akibat fallback di `useAuthLogic.ts`.
- Katib Cloud menolak token numerik ini dengan status `401 Unauthorized` sehingga daftar section dan materi tidak ter-render.

---

## 3. Tindakan Perbaikan (Maintenance Actions)
1. **DynamicOverviewTab (`components/course/tabs/DynamicOverviewTab.tsx`)**:
   - Memastikan header Authorization selalu menggunakan `process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || "DpacnJf3uEQeM7HN"` untuk menghindari 401 Unauthorized dari cookie user id.
2. **DynamicMaterialsTab (`components/course/tabs/DynamicMaterialsTab.tsx`)**:
   - `getRealToken()` disederhanakan mengembalikan token service Katib yang valid.
   - `getCustomerId()` diperkuat agar mengambil ID pengguna dari `localStorage.user_profile` (`customer_id`, `id`, atau `user_id`) dengan fallback cookie numerik aman.
3. **useAuthLogic (`hooks/useAuthLogic.ts`)**:
   - Cookie `api_token` diset menggunakan `realServiceToken` (`process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || 'DpacnJf3uEQeM7HN'`), bukan lagi menggunakan numeric customer ID.
4. **Course Page SSR (`app/course/[id]/page.tsx`)**:
   - `getCandidateTokens` menyaring nilai cookie numerik sehingga SSR tidak pernah mengirim customer ID sebagai Bearer token.

---

## 4. Hasil Verifikasi & Pengujian
- `npx tsc --noEmit` lulus dengan 0 error.
- Next.js production build (`npm run build`) berhasil.
- Pengujian API ke Katib Cloud dengan service token berhasil memuat kurikulum, section, dan materi di seluruh course ID (1, 15, 16, 17, 18, 19).
