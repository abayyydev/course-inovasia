# Dokumentasi Resmi API — Quiz Auto-Save Draft & Resume (Penyimpanan Draf & Lanjutan Kuis)

**Proyek**: NgodingAI LMS API  
**Modul**: Course Quiz Assessment & Progress Persistence  
**Tanggal Pengajuan**: 10 November 2026  
**Status**: SELESAI (Implemented, Migrated, Verified & Active)  
**File Frontend Terkait**:
- LMS Modal: `components/course/quiz/StudentQuizModal.tsx`
- Session Cleanup: `lib/auth.ts`
- Proxy API: `app/api/course-quiz/route.ts`

---

## 1. Pendahuluan & Latar Belakang Kasus (Problem Statement)

Pada proses evaluasi kurikulum pembelajaran siswa di NgodingAI LMS:
1. Siswa mengerjakan kuis dengan alokasi waktu terbatas (*countdown timer*, misal 15 menit) dan batas maksimal percobaan (2 kali).
2. Di tengah pengerjaan kuis (misal telah menjawab 6 dari 10 soal), siswa dapat mengalami kondisi berikut:
   - Tidak sengaja menutup tab atau browser (*accidental tab close*).
   - Terputus koneksi internet sesaat (*network drops*).
   - Menekan tombol kembali atau harus keluar sementara (*exit / postpone session*).
3. **Problem Backend**:
   Sebelumnya, backend Katib / LMS API hanya memiliki endpoint submit final (`/submit/course_quiz`). Belum tersedia tabel dan endpoint khusus untuk mencatat lembar pengerjaan kuis berstatus *in-progress / draft*. Hal ini berisiko menyebabkan jawaban yang sudah dipilih hilang dan siswa harus mengulang kembali dari butir soal nomor 1 dengan durasi penuh.
4. **Status Frontend Saat Ini**:
   Frontend telah menerapkan *Client-Side Local Draft Engine* via `localStorage` sebagai solusi cepat dan andal saat ini. Namun, untuk integrasi *cloud*, *multi-device access*, dan pencegahan manipulasi waktu klien (*anti-cheat timer validation*), dibutuhkan dukungan endpoint backend resmi di bawah ini.

---

## 2. Standar Autentikasi & Header

Seluruh endpoint pada modul ini mewajibkan autentikasi Bearer Token:

```http
Authorization: Bearer <JWT_AUTH_TOKEN>
Content-Type: application/json
Accept: application/json
```

---

## 3. Matriks Endpoint Quiz Draft & Resume

| No | Method | Path Endpoint | Hak Akses | Deskripsi Singkat |
|:---:|:---:|---|:---:|---|
| **1** | `POST` | `/quiz/draft/save` | Siswa | Menyimpan atau memperbarui lembar jawaban draf kuis secara berkala (*debounced auto-save*) dan saat tombol "Simpan & Keluar" ditekan. |
| **2** | `GET` | `/quiz/draft/:quiz_id/:customer_id` | Siswa / Instruktur | Mendeteksi ketersediaan draf pengerjaan kuis aktif beserta sisa waktu dan butir soal yang sudah terisi saat modal dibuka. |
| **3** | `DELETE` | `/quiz/draft/:quiz_id/:customer_id` | Siswa | Menghapus data draf saat siswa secara sengaja memilih opsi **"Ulangi dari Awal"** pada layar awal kuis. |
| **4** | `POST` | `/submit/course_quiz` | Siswa | *(Existing Endpoint)*: Disesuaikan agar backend otomatis menghapus record tabel draf setelah penilaian skor berhasil dicatat. |

---

## 4. Spesifikasi & Format Data Endpoint

### 4.1. Simpan Draf Pengerjaan Kuis (Save / Update Quiz Draft)

Endpoint ini dipanggil secara berkala (atau saat interaksi klik opsi jawaban / klik "Simpan & Keluar") untuk mencatat progres siswa.

* **Method**: `POST`
* **Path**: `/quiz/draft/save`

#### Request Payload (JSON):
```json
{
  "quiz_id": 105,
  "customer_id": 42,
  "course_id": 18,
  "answers": {
    "1001": "b",
    "1002": "c",
    "1003": "a",
    "1004": "d"
  },
  "current_question_id": 1005,
  "time_remaining_seconds": 485,
  "client_timestamp": 1731223200000
}
```

#### Field Description:
- `quiz_id` *(Integer, required)*: ID Kuis pada tabel `course_quizzes`.
- `customer_id` *(Integer, required)*: ID Siswa pada tabel `customers`.
- `course_id` *(Integer, required)*: ID Kursus tempat kuis berada.
- `answers` *(Object/JSON, required)*: Map pasangan `question_id: selected_option` (`"a" | "b" | "c" | "d"`).
- `current_question_id` *(Integer, optional)*: ID soal terakhir yang sedang aktif dibuka oleh siswa.
- `time_remaining_seconds` *(Integer, required)*: Sisa waktu countdown pengerjaan kuis (dalam detik).
- `client_timestamp` *(Integer, optional)*: Timestamp milidetik saat snapshot draf dibuat.

#### Contoh Response Sukses (`200 OK`):
```json
{
  "success": true,
  "message": "Draf kuis berhasil disimpan",
  "data": {
    "quiz_id": 105,
    "customer_id": 42,
    "answered_count": 4,
    "total_questions": 10,
    "time_remaining_seconds": 485,
    "updated_at": "2026-11-10T14:25:00Z"
  }
}
```

---

### 4.2. Ambil Status Draf Kuis (Get Active Quiz Draft)

Dipanggil oleh frontend saat modal kuis dibuka untuk mendeteksi apakah siswa memiliki sesi pengerjaan yang belum terselesaikan.

* **Method**: `GET`
* **Path**: `/quiz/draft/:quiz_id/:customer_id`
* **URL Parameters**:
  * `quiz_id` *(Integer, required)*: ID Kuis.
  * `customer_id` *(Integer, required)*: ID Siswa.

#### Contoh Request:
```http
GET /quiz/draft/105/42
Authorization: Bearer eyJhbGciOi...
```

#### Contoh Response Sukses — Ada Draf Aktif (`200 OK`):
```json
{
  "success": true,
  "has_draft": true,
  "data": {
    "quiz_id": 105,
    "customer_id": 42,
    "course_id": 18,
    "answers": {
      "1001": "b",
      "1002": "c",
      "1003": "a",
      "1004": "d"
    },
    "current_question_id": 1005,
    "time_remaining_seconds": 485,
    "saved_at": "2026-11-10T14:25:00Z",
    "expires_at": "2026-11-10T15:25:00Z"
  }
}
```

#### Contoh Response Sukses — Tidak Ada Draf (`200 OK`):
```json
{
  "success": true,
  "has_draft": false,
  "data": null
}
```

---

### 4.3. Hapus Draf Kuis (Discard Quiz Draft)

Dipanggil saat siswa memilih opsi **"Ulangi dari Awal"** pada layar intro kuis.

* **Method**: `DELETE`
* **Path**: `/quiz/draft/:quiz_id/:customer_id`
* **URL Parameters**:
  * `quiz_id` *(Integer, required)*: ID Kuis.
  * `customer_id` *(Integer, required)*: ID Siswa.

#### Contoh Response Sukses (`200 OK`):
```json
{
  "success": true,
  "message": "Draf kuis berhasil dibuang. Percobaan kuis direset ke awal."
}
```

---

### 4.4. Otomatisasi Pada Endpoint Submit Kuis (`/submit/course_quiz`)

Saat siswa menyelesaikan seluruh soal dan mengklik **"Kumpulkan Kuis"**:
1. Frontend mengirim payload submit ke `POST /submit/course_quiz`.
2. Backend menghitung skor, mencatat riwayat ke tabel `course_quiz_results`.
3. **Logika Tambahan**: Backend mengeksekusi penghapusan draf secara otomatis:
   ```sql
   DELETE FROM course_quiz_results_draft WHERE quiz_id = :quiz_id AND customer_id = :customer_id;
   ```
4. Mengembalikan respons hasil penilaian seperti biasa.

---

## 5. Rekomendasi Skema Basis Data (Database Migration)

Tabel resmi untuk database LMS (`course_quiz_results_draft`):

```sql
CREATE TABLE `course_quiz_results_draft` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `quiz_id` BIGINT UNSIGNED NOT NULL,
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `course_id` BIGINT UNSIGNED NOT NULL,
  `answers` JSON NOT NULL COMMENT 'Map question_id ke pilihan: {"101": "a", "102": "c"}',
  `current_question_id` BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'ID butir soal aktif terakhir',
  `time_remaining_seconds` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Sisa waktu pengerjaan dalam detik',
  `status` ENUM('draft', 'submitted', 'expired') NOT NULL DEFAULT 'draft',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_quiz_customer` (`quiz_id`, `customer_id`),
  KEY `idx_customer` (`customer_id`),
  KEY `idx_quiz` (`quiz_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 6. Pertimbangan Keamanan & Integritas (Anti-Cheat Server-Side)

1. **Validasi Batas Waktu Absolut (Absolute Elapsed Time)**:
   Untuk mencegah manipulasi waktu lokal dari sisi browser:
   - Backend mencatat `created_at` saat draf pertama kali dibuat.
   - Durasi kuis maksimal = `quiz.time_limit` menit.
   - Sisa waktu yang diizinkan maksimum dihitung secara ketat oleh backend:
     $$\text{Max Allowed Remaining} = (\text{quiz.time\_limit} \times 60) - (\text{NOW()} - \text{created\_at})$$
   - Jika `time_remaining_seconds` yang dikirim klien lebih besar dari kalkulasi di atas, backend menggunakan kalkulasi server.
2. **Pembersihan Draf Kedaluwarsa (Auto-Expiration)**:
   Draf dengan usia $> 24$ jam atau melebihi waktu berakhir kursus dapat dibersihkan secara otomatis via scheduled cron job.

---

## 7. Status Pengujian Frontend Terintegrasi

Frontend LMS telah memvalidasi alur ini melalui hybrid persistence:
- [x] Auto-save jawaban real-time ke draf.
- [x] Deteksi draf tersimpan saat modal kuis dibuka kembali.
- [x] Opsi "Lanjutkan Kuis (X/Y Terisi)" memulihkan posisi soal dan timer dengan tepat.
- [x] Opsi "Ulangi dari Awal" menghapus draf dan mereset timer.
- [x] Konfirmasi "Simpan & Keluar" menyimpan draf sebelum menutup antarmuka.
- [x] Submit kuis berhasil menghapus draf tanpa sisa residu data.
