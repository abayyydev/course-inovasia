# Riwayat Maintenance: 68 - Implementasi CTA Tanya Admin via WA untuk Kelas In-House Training

**Kategori:** User Experience & API Integration  
**Tanggal:** 27 November 2026  
**File Terdampak:**
- `app/(dashboard)/home/page.tsx`

---

## 1. Deskripsi & Tujuan
- Kelas dengan `in_house_training === "yes"` pada katalog `/home` sebelumnya menampilkan tombol **"Daftar Kelas"** (`add/sales_ads`).
- Diperlukan alur konsultasi langsung ke Admin via WhatsApp melalui `POST /add/sales_ads_wa` dengan input pertanyaan siswa sebelum chat, tanpa mengisi form biodata ulang.

---

## 2. Tindakan Perbaikan
1. Mengekstrak helper bersama `getSessionCustomerInfo()` agar tidak ada duplikasi pembacaan profil antara `handleEnrollPaidCourse` dan `handleSubmitInHouseWa`.
2. Menambahkan modal **"Tanya Admin via WhatsApp"** berisi ringkasan program dan `<textarea>` pertanyaan siswa.
3. Menghubungkan submit modal ke `POST ${getBaseUrl()}/add/sales_ads_wa` serta membuka URL WhatsApp (`wa_contact` atau fallback `6287760759450`) dengan pertanyaan terformat.

---

## 3. Hasil Verifikasi
- `npx tsc --noEmit`: Lolos tanpa error.
- `npm run build`: Lolos sukses.
