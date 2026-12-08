# Riwayat Integrasi #27: Sinkronisasi Otomatis Katalog Beranda (Home) & Deteksi Kepemilikan Kelas

## 📌 Metadata & File Terdampak
- **Modul**: Home Catalog Real-Time Sync & Enrollment Access Detection
- **Tanggal Integrasi**: 6 November 2026
- **File Terdampak**:
  - [`app/(dashboard)/home/page.tsx`](file:///C:/laragon/www/ngodingai-lms/app/(dashboard)/home/page.tsx)

---

## 1. Latar Belakang & Pertanyaan Pengguna
- **Pertanyaan**: *"Untuk yang home juga sama?"*
- **Tujuan**:
  Memastikan bahwa halaman Beranda / Eksplorasi Katalog (`/home`) memiliki perilaku yang sama dengan halaman Kelas Saya (`/my-class`), yaitu:
  1. Katalog kelas otomatis ter-update saat di-refresh (F5) tanpa harus logout dan login ulang.
  2. Hak akses kelas terbaru siswa disinkronkan secara real-time dari server Katib Cloud.
  3. Kelas yang sudah dimiliki siswa langsung terdeteksi dengan badge *"Terdaftar"* dan tombol *"Mulai Belajar"* aktif, sehingga siswa bisa langsung masuk ke materi kelas dari halaman Home tanpa harus logout.

---

## 2. Alur Integrasi Teknis

### 2.1 Sinkronisasi Hak Akses di Halaman Home (`app/(dashboard)/home/page.tsx`)
- Mengambil identifier `customerId` siswa.
- Mengirimkan request anti-cache saat `fetchCourses` dijalankan:
  ```http
  GET ${BASE_URL}/list/course_customer/${customerId}?t=${Date.now()}
  ```
- Mengekstrak `freshIds`, menyimpannya ke state `allowedCourseIds`, serta memperbarui cache `allowed_courses` di `localStorage`.

### 2.2 Tampilan Kartu Kelas Terdaftar di Beranda
- Deteksi dinamis: `const isEnrolled = allowedCourseIds.includes(course.course_id);`
- **Jika Terdaftar (`isEnrolled === true`)**:
  - Ditambahkan badge hijau: `<span class="material-symbols-outlined">check_circle</span> Terdaftar`.
  - Kartu tampil dengan opasitas penuh dan efek hover interaktif.
  - Thumbnail dan judul diarahkan sebagai tautan aktif ke `/course/${course.course_id}`.
  - Tombol aksi berubah dari "Pilih Kelas" disabled menjadi tombol primer:
    ```tsx
    <Link href={`/course/${course.course_id}`} className="...">
      <span className="material-symbols-outlined">play_circle</span>
      <span>Mulai Belajar</span>
    </Link>
    ```

### 2.3 Tombol Segarkan Katalog
- Menambahkan tombol **"Segarkan Katalog"** di header *Eksplorasi Kelas* untuk memungkinkan pengguna memperbarui katalog kelas dan status kepemilikan kapan saja dengan satu klik.

---

## 3. Status Verifikasi
- TypeScript checking (`tsc --noEmit`): Lulus 0 error.
- Next.js build: Lulus 100%.
