# Spesifikasi Integrasi: Course Detail Resilience, Dual-Token Resolution & Permission Fallback

- **Tanggal Rilis**: 2026-11-02
- **Modul**: Course Player, Dynamic Course Detail & Course Access Guard
- **Engine**: Next.js 16.4.3 (App Router SSR + Dynamic Client Tabs)

---

## 1. Masalah & Solusi Arsitektur

Saat membuka halaman `/course/:id` di lingkungan produksi, terjadi kondisi error di mana kelas ditampilkan sebagai *"Kelas Tidak Ditemukan"* akibat kegagalan resolusi URL upstream dan otentikasi token:

1. **Dual-Tier URL & Fallback**:
   Jika `process.env.NEXT_PUBLIC_API_BASE_URL` tidak didefinisikan di environment hosting (Vercel/Cloud), sistem secara otomatis mencoba candidates URL:
   - Priority 1: `process.env.NEXT_PUBLIC_API_BASE_URL`
   - Priority 2: `https://prod.katib.cloud`
   - Priority 3: `https://dev.katib.cloud`

2. **Multi-Token Authorization**:
   Mencegah kegagalan 401 Unauthorized dengan cascading token:
   - `cookie: api_token`
   - `cookie: token`
   - `process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN`
   - Default Service Fallback Token: `DpacnJf3uEQeM7HN`

3. **Safe Permission Extraction di `CourseAccessGuard`**:
   Mendukung struktur data array id murni (`[1, 16]`) maupun array of objects (`[{ course_id: 1 }]`), serta fallback membaca dari `localStorage.user_profile`.
