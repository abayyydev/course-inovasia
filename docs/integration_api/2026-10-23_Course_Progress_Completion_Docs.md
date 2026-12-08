# Dokumentasi Integrasi API: Ringkasan Progres Materi Kurikulum & Indikator Selesai

**Tanggal Rilis:** 23 Oktober 2026  
**Modul Terkait:** Dashboard Kelas Saya (`/my-class`), Ruang Belajar Kursus (`/course/:id`), Tab Materi Dinamis  
**Tujuan:** Mengambil ringkasan persentase penyelesaian kurikulum materi (`progress_summary`) per kursus untuk menentukan status kartu kelas di halaman "Kelas Saya" (Badge "Selesai" jika `percentage >= 100%`, atau "Lanjutkan" jika `< 100%`).

---

## 1. Spesifikasi Endpoint

### Endpoint Detail Kurikulum & Progres Pengguna
- **Method:** `GET`
- **Endpoint URL:** `${BASE_URL}/detail/course_curriculum/:course_id/:customer_id`
- **Base URL Environment:**
  - Local / Vercel Domain: `https://dev.katib.cloud` (via `process.env.NEXT_PUBLIC_API_BASE_URL`)
  - Production: `https://prod.katib.cloud` (via `process.env.NEXT_PUBLIC_API_BASE_URL`)
- **Headers:**
  ```http
  Accept: application/json
  Authorization: Bearer <valid_token>
  ```
- **Query Params:**
  - `t` (opsional): Timestamp numerik (`new Date().getTime()`) sebagai pencegah caching HTTP/browser.

---

## 2. Struktur Response JSON

```json
{
  "status": "success",
  "detail": {
    "course_id": 12,
    "title": "Mastering Fullstack AI Web Apps",
    "progress_summary": {
      "total_materials": 24,
      "completed_materials": 24,
      "percentage": 100
    },
    "curriculum": [
      {
        "section_id": 1,
        "title": "Pengenalan AI Agent",
        "materials": [
          {
            "material_id": 101,
            "title": "Arsitektur LLM",
            "type": "video",
            "status": "completed"
          }
        ]
      }
    ]
  }
}
```

### Keterangan Field:
| Field | Tipe Data | Deskripsi |
| :--- | :--- | :--- |
| `detail.progress_summary.percentage` | `number` | Persentase akumulasi materi yang sudah selesai (0 - 100). |
| `detail.progress_summary.total_materials` | `number` | Total materi yang terdapat pada seluruh seksi kelas. |
| `detail.progress_summary.completed_materials` | `number` | Jumlah materi yang telah ditandai `completed`. |

---

## 3. Logika Penentuan Label Kartu di Kelas Saya (`/my-class`)

```typescript
const isCompleted = (progressMap[item.course_id] ?? 0) >= 100;

// Rendering:
{isCompleted ? (
  <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
    <span className="material-symbols-outlined text-[13px] leading-none">check_circle</span>
    Selesai
  </div>
) : (
  <div className="text-[10px] font-bold text-[#00BCD4] bg-[#00BCD4]/10 px-2 py-1 rounded">
    Lanjutkan
  </div>
)}
```

---

## 4. Mekanisme Caching 2 Lapis (Dual-Layer Cache)
1. **Lapis 1 - Local Storage (`course_progress_${course_id}`):**
   - Dibaca secara sinkron saat kartu kursus diinisialisasi untuk menghindari flash UI atau layout shift.
   - Diperbarui otomatis setiap kali siswa menyelesaikan materi di `DynamicMaterialsTab.tsx`.
2. **Lapis 2 - Asynchronous Background Sync:**
   - Halaman `/my-class` mengeksekusi `Promise.allSettled` ke endpoint `/detail/course_curriculum/:course_id/:customer_id` untuk seluruh daftar kursus terdaftar pengguna.
   - Memperbarui state `progressMap` dan menulis ulang nilai terbaru ke `localStorage`.
