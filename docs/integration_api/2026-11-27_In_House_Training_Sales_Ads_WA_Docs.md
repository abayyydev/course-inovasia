# Dokumentasi Integrasi API: Katalog In-House Training & Tanya Admin via WhatsApp (`/add/sales_ads_wa`)

**Tanggal Rilis:** 27 November 2026  
**Modul Terkait:** Beranda Katalog Kelas (`/home`)  
**Tujuan:** Mengonsumsi key `in_house_training` pada katalog kelas (`GET /table/all_course/:owner_id/:page`). Jika bernilai `"yes"`, CTA kelas berubah menjadi **"Tanya Admin via WA"** yang meminta input pertanyaan siswa lalu memanggil `POST /add/sales_ads_wa` menggunakan data session login tanpa form biodata ulang.

---

## 1. Spesifikasi Endpoint

- **Method:** `POST`
- **Endpoint URL:** `${BASE_URL}/add/sales_ads_wa`
- **Headers:**
  ```http
  Accept: application/json
  Content-Type: application/json
  Authorization: Bearer <valid_token>
  ```
- **Request Body (`SalesAdsPayload`):**
  ```json
  {
    "owner_id": 4409,
    "user_id": 4409,
    "pixel_id": "1092093306872713",
    "sales_type_id": 6,
    "customer_name": "Andita Urban",
    "customer_phone": "08123456789",
    "customer_email": "andita@example.com",
    "domicile": "Indonesia",
    "account_id": 0,
    "sales_detail": [{ "product_id": 18, "quantity": 1 }],
    "notes": "[In-House Training] In House Training: Backend System Development with AI Advance (Course ID: 18) | Pertanyaan: Jadwal dan biaya untuk tim 15 orang?",
    "meta": "Jadwal dan biaya untuk tim 15 orang?"
  }
  ```
- **Sample Response JSON:**
  ```json
  {
    "success": true,
    "wa_contact": "https://wa.me/6287760759450?text=Halo%20Admin%20Inovasia..."
  }
  ```
- **Fallback:** Jika `wa_contact` / `redirect_url` tidak dikembalikan backend, client membuka `https://wa.me/6287760759450?text=...` yang berisi nama siswa, judul kelas, dan pertanyaan siswa.
