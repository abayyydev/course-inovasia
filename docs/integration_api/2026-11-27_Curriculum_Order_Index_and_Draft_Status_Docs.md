# Dokumentasi Integrasi API: Sinkronisasi Kurikulum Siswa, Order Index, Perpindahan Lintas Section, & Filter Draft Status

**Tanggal Rilis:** 27 November 2026  
**Modul Terkait:** Ruang Belajar Kelas Siswa (`/course/:id`), Sidebar Materi, Silabus & Navigasi Antar-Bab, Dashboard Kelas Saya (`/my-class`), Modal Detail Kursus (`/home`)  
**Tujuan:** Menyelaraskan struktur kurikulum materi belajar siswa dengan fitur Admin LMS terbaru: pengurutan sekuensial berdasarkan `order_index`, pemindahan materi lintas section, penyembunyian item `draft` (Defense-in-Depth), dan perhitungan progres kelulusan/e-sertifikat yang akurat.

---

## 1. Spesifikasi Endpoint

### Endpoint Detail Kurikulum & Progres Siswa
- **Method:** `GET`
- **Endpoint URL:** `${BASE_URL}/detail/course_curriculum/:course_id/:customer_id`
- **Fallback / Guest URL:** `${BASE_URL}/detail/course_curriculum/:course_id`
- **Base URL Environment:**
  - Local / Vercel Domain: `https://dev.katib.cloud` (via `process.env.NEXT_PUBLIC_API_BASE_URL`)
  - Production: `https://prod.katib.cloud` (via `process.env.NEXT_PUBLIC_API_BASE_URL`)
- **Headers:**
  ```http
  Accept: application/json
  Authorization: Bearer <valid_token>
  Cache-Control: no-cache, no-store, must-revalidate
  ```
- **Query Params:**
  - `t` (string/number): Cache-buster timestamp (`new Date().getTime()`).

---

## 2. Struktur Response JSON

```json
{
  "status": "success",
  "detail": {
    "course_id": 16,
    "title": "Convert Project Next.js ke Android APK",
    "progress_summary": {
      "total_materials": 10,
      "completed_materials": 10,
      "percentage": 100
    },
    "curriculum": [
      {
        "section_id": 44,
        "title": "Bagian 1: Pengenalan & Setup",
        "order_index": 1,
        "status": "published",
        "materials": [
          {
            "material_id": 76,
            "title": "Persiapan Lingkungan Capacitor & Android Studio",
            "type": "article",
            "order_index": 1,
            "status": "completed",
            "publish_status": "published",
            "content_html": "<h1>Setup Panduan...</h1>",
            "file_url": ""
          }
        ]
      }
    ]
  }
}
```

### Keterangan Field Kurikulum:
| Field | Tipe Data | Deskripsi |
| :--- | :--- | :--- |
| `curriculum[].order_index` | `number \| null` | Urutan penomoran section (fallback ke `Number(section_id)` jika `null`). |
| `curriculum[].status` | `string` | Status publikasi section (`published` vs `draft`). Section draft disembunyikan. |
| `materials[].order_index` | `number \| null` | Urutan penomoran materi dalam section (fallback ke `Number(material_id)`). |
| `materials[].status` | `string` | Status progres siswa (`completed`, `viewed`, `locked`) atau status publikasi. |
| `materials[].publish_status`| `string` | Status publikasi eksplisit materi (`published` vs `draft`). |

---

## 3. Aturan Pemrosesan Frontend (Defense-in-Depth)

1. **Pengurutan Section & Materi:**
   - Section diurutkan ascending: `(a.order_index ?? Number(a.section_id)) - (b.order_index ?? Number(b.section_id))`.
   - Materi diurutkan ascending: `(a.order_index ?? Number(a.material_id)) - (b.order_index ?? Number(b.material_id))`.
2. **Proteksi Mutlak Section Draft (Isolasi Menyeluruh):**
   - **Aturan:** Jika sebuah Section berstatus `draft` (atau `inactive` / `0`), maka seluruh section tersebut beserta SEMUA materi di dalamnya dibuang dari pohon kurikulum (`filterAndSortCurriculum`).
   - Meskipun materi di dalam section berstatus `draft` tersebut memiliki status `published`, materi tersebut **tetap TIDAK AKAN terlihat** sama sekali oleh siswa (tidak muncul di sidebar, tidak dapat diakses via Next/Prev, dan tidak dihitung pada penyebut progres maupun sertifikat).
   - Materi berstatus `draft` di dalam section published disaring keluar secara individual.
   - **Section Published dengan Materi Draft:** Jika Section berstatus `published` namun seluruh materi di dalamnya berstatus `draft`, Section tetap ditampilkan pada daftar materi (dengan status kosong *"Materi sedang dipersiapkan."*), sedangkan materi draft di dalamnya tetap disembunyikan.
3. **Navigasi Sekuensial Lintas Section:**
   - Navigasi Next/Prev dihitung langsung dari `flatChapters` (daftar linier materi & kuis published).
   - Ketika siswa menekan "Selanjutnya" melintasi batas section, target section dibuka secara otomatis.
4. **Kalkulasi Progres & Kelulusan:**
   - Penyebut total bab (`totalChapters`) hanya memperhitungkan materi dan kuis ter-publish.
   - Materi draft tidak pernah menghambat tercapainya progres 100% atau klaim sertifikat.
5. **Sinkronisasi Kuis Section (`/api/course-quiz`):**
   - Proxy [`app/api/course-quiz/route.ts`](file:///C:/laragon/www/ngodingai-lms/app/api/course-quiz/route.ts) menggunakan `resolveQuizBaseUrl(request)` berbasis host agar tidak memanggil `localhost` di Vercel.
   - Filter kuis di frontend menerima status `"publish"` maupun `"published"` (*case-insensitive*).
