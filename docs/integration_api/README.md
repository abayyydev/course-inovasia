# REPOSITORI DOKUMENTASI INTEGRASI API (BACKEND LIAISON)
## Platform LMS: NgodingAI (Inovasia Digital Academy)

Folder ini dialokasikan khusus sebagai **Zona Penyimpanan Dokumentasi Integrasi Backend** yang Anda terima dari Backend Engineer (Katib Cloud Team atau tim internal lainnya).

---

## 1. Tujuan & Panduan Penggunaan Folder Ini

1. **Sentralisasi Kontrak API:** Simpan semua berkas dokumentasi API baru, ekspor koleksi Postman/Swagger, atau catatan endpoint dari Backend Engineer Anda di dalam folder ini.
2. **Standardisasi Format:** Gunakan format penamaan file yang terstruktur (contoh: `01-auth-api.md`, `02-payment-gateway.md`, `03-quiz-engine.md`).
3. **Penyelarasan SOT:** Setiap ada pembaruan endpoint dari Backend Engineer yang disimpan di sini, frontend engineer dapat langsung merujuk berkas tersebut untuk memperbarui `docs/API-SPEC.md` dan `app/api/*` Next.js.

---

## 2. Struktur Folder yang Direkomendasikan

```
docs/integration_api/
├── README.md                          <- Berkas panduan ini
├── template-api-doc.md                <- Template standar untuk Backend Engineer
├── auth/                              <- Catatan API autentikasi & OTP
├── courses/                           <- Catatan API kursus, silabus, & materi
├── assignments/                       <- Catatan API penugasan & penilaian
├── certificates/                      <- Catatan API penerbitan sertifikat
└── postman_collections/               <- Tempat menyimpan file .json Postman / OpenAPI
```

---

## 3. Template Standar Kontrak API (Untuk Backend Engineer)

Salin template di bawah ini jika Backend Engineer Anda ingin mendokumentasikan endpoint baru:

```markdown
# [Nama Modul / Fitur API]

- **Nama Modul:** 
- **Tanggal Rilis:** 
- **Penanggung Jawab (Backend Engineer):** 
- **Base URL:** `https://dev.katib.cloud (Dev/Vercel) / https://prod.katib.cloud (Prod)`

---

## Endpoint 1: [Nama Aksi]
- **URL Path:** `/v1/example/path/:id`
- **Method:** `GET | POST | PUT | DELETE`
- **Authentication:** `Bearer <Token>` (Wajib / Opsional)
- **Headers:**
  ```http
  Accept: application/json
  Content-Type: application/json
  Authorization: Bearer <TOKEN>
  ```

### Request Parameters / Query Params:
| Parameter | Tipe | Wajib? | Deskripsi |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Ya | ID entitas |
| `page` | Integer | Tidak | Halaman data (Default: 1) |

### Request Body (JSON):
```json
{
  "field_name": "example_value",
  "status": "active"
}
```

### Response Sukses (HTTP 200 / 201):
```json
{
  "success": true,
  "message": "Operasi berhasil",
  "data": {
    "id": 1,
    "created_at": "2026-09-18T10:00:00Z"
  }
}
```

### Response Error (HTTP 400 / 401 / 404 / 500):
```json
{
  "success": false,
  "error": "Pesan error spesifik dari backend"
}
```

---

## Catatan Khusus / Gotchas:
1. *Apakah ada rate limiting?*
2. *Apakah ada kolom database yang tidak boleh null?*
3. *Format tanggal yang diterima (contoh: YYYY-MM-DD vs ISO String).*
```

---

## 4. Status Integrasi Saat Ini
Dokumentasi aktif saat ini mengacu pada berkas utama di:
- [`docs/API-SPEC.md`](../API-SPEC.md)
- [`docs/integration_history/`](../integration_history/)
