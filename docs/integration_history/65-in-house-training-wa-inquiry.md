# Riwayat Integrasi: 65 - Konsumsi Key `in_house_training` & Endpoint `add/sales_ads_wa`

**Tanggal:** 27 November 2026  
**Penulis:** AI Assistant & Frontend Engineering Team  
**Branch:** `master` / `main`  
**File Terdampak:**
- `app/(dashboard)/home/page.tsx`
- `docs/BASE_URL_GUIDE.md`
- `docs/integration_api/2026-11-27_In_House_Training_Sales_Ads_WA_Docs.md`

---

## 1. Latar Belakang & Tujuan
Kelas bertipe **In-House Training** (`in_house_training: "yes"`) tidak langsung melakukan checkout pembayaran otomatis, melainkan mengarahkan siswa untuk berdiskusi dengan Admin terlebih dahulu via WhatsApp dengan menyertakan pertanyaan awal siswa.

---

## 2. Alur Integrasi Teknis
1. Menambahkan properti `in_house_training?: string | boolean` pada interface `Course` dan helper `isCourseInHouseTraining` di `app/(dashboard)/home/page.tsx`.
2. Mengubah CTA pada kartu kelas dan modal detail menjadi **"Tanya Admin via WA"** saat `isInHouse === true` (dan belum terdaftar).
3. Membuka modal ringan yang hanya meminta input **Pertanyaan Anda** (data nama, nomor WA, email, dan domisili otomatis diambil dari session login via `getSessionCustomerInfo()`).
4. Mengirim `POST ${getBaseUrl()}/add/sales_ads_wa` lalu membuka tautan `wa_contact` / `wa.me` di tab baru dengan pertanyaan siswa terlampir.

---

## 3. Status Verifikasi
- `npx tsc --noEmit`: Lolos 0 error.
- `npm run build`: Lolos sukses.
