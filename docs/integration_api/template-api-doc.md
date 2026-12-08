# TEMPLATE KONTRAK INTEGRASI API
*(Gunakan berkas ini sebagai salinan acuan saat Backend Engineer menyerahkan dokumentasi API baru)*

- **Modul:** 
- **Tanggal Diperbarui:** 
- **Penanggung Jawab Backend:** 
- **Target Frontend Consumer:** 

---

## 1. Ringkasan Endpoint

| No | Nama Aksi | Method | Endpoint Path | Auth Required? |
| :--- | :--- | :--- | :--- | :--- |
| 1 |  | `GET` | `/api/...` | Ya |
| 2 |  | `POST` | `/api/...` | Ya |

---

## 2. Rincian Spesifikasi Endpoint

### 2.1 [Nama Endpoint]
- **Method:** `POST`
- **Path:** `/api/v1/...`
- **Headers:**
  ```http
  Authorization: Bearer <TOKEN>
  Content-Type: application/json
  Accept: application/json
  ```

#### Payload Request (Body JSON):
```json
{
  "field_1": "string",
  "field_2": 123
}
```

#### Respons Sukses (200 OK / 201 Created):
```json
{
  "success": true,
  "message": "Data berhasil disimpan",
  "data": {}
}
```

#### Respons Error (4xx / 5xx):
```json
{
  "success": false,
  "error": "Validasi gagal: field_1 wajib diisi"
}
```

---

## 3. Catatan Khusus & Validasi
- Aturan Sanitasi:
- Dependency Service:
