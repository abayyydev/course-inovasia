# 18. Course Materials and Overview Token Hardening

## 1. Informasi Integrasi
- **Modul**: Course Detail & Curriculum Management (`/course/:id`)
- **Tanggal**: 2026-11-02
- **File Terdampak**:
  - `components/course/tabs/DynamicOverviewTab.tsx`
  - `components/course/tabs/DynamicMaterialsTab.tsx`
  - `hooks/useAuthLogic.ts`
  - `app/course/[id]/page.tsx`

---

## 2. Latar Belakang & Masalah
Pada branch `master` dan `main`, halaman detail kelas (`/course/:id`) mengalami masalah di mana tab **Overview** dan tab **Materials** tampil kosong (tidak memunculkan daftar section, silabus, maupun materi).

Setelah penelusuran:
1. Katib Cloud OTP login tidak mengembalikan auth token JWT terpisah, melainkan objek customer.
2. `useAuthLogic.ts` sebelumnya menyimpan fallback token berupa numeric customer id (`activeUserId`, misal `4420`) ke dalam cookie `api_token`.
3. Komponen tab materi dan overview mengambil cookie `api_token` tersebut dan mengirimkannya sebagai `Authorization: Bearer 4420`.
4. Upstream Katib Cloud menolak token `Bearer 4420` dengan HTTP 401 Unauthorized untuk kelas selain course 1, sehingga response sections dan curriculums kosong.

---

## 3. Alur Integrasi Teknis
1. **Pemisahan Token Upstream & Session Customer**:
   - Upstream API calls untuk data kurikulum dan materi wajib menggunakan Katib Service Token (`process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || "DpacnJf3uEQeM7HN"`).
   - Cookie `api_token` diatur agar menyimpan service token yang valid, bukan numeric customer ID.
2. **Sanitasi Token SSR**:
   - `app/course/[id]/page.tsx` pada fungsi `getCandidateTokens` menyaring token numerik murni (`isNaN(Number(apiToken))`) sehingga ID customer tidak pernah digunakan sebagai Bearer token API.
3. **Validasi User Profile**:
   - Komponen `DynamicMaterialsTab` mengambil `customer_id` untuk roadmap progress secara aman langsung dari parser `localStorage.getItem("user_profile")` (`customer_id`, `id`, `user_id`).

---

## 4. Status Pengujian & Verifikasi
- Uji upstream API menggunakan token service `DpacnJf3uEQeM7HN` pada seluruh Course ID (1, 15, 16, 17, 18, 19): seluruh endpoint mengembalikan HTTP 200 OK beserta data lengkap sections & articles.
- TypeScript check (`npx tsc --noEmit`): 0 error.
- Next.js Production Build (`npm run build`): Berhasil tanpa error.
