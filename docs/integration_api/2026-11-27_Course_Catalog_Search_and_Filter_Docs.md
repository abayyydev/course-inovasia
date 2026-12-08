# Dokumentasi Integrasi API & Client State: Search & Advanced Filter Katalog Kelas

**Tanggal:** 27 November 2026  
**Modul:** Pencarian & Filter Katalog Kelas (`app/(dashboard)/home/page.tsx`)  
**Status Integrasi:** Aktif & Terverifikasi  

---

## 1. Deskripsi Fitur

Fitur **Search & Advanced Filter** pada halaman Beranda/Katalog Kelas (`app/(dashboard)/home/page.tsx`) memungkinkan peserta mencari dan menyaring kursus berdasarkan berbagai kriteria pencarian multi-dimensi secara instan:
1. **Search Input Bar:** Pencarian teks bebas mencakup judul kelas (`title`), ringkasan materi (`deskripsi`), nama instruktur (`author_name`), dan nama kategori (`category_name`).
2. **Tombol Filter & Modal Dialog:**
   - **Tingkat Kesulitan / Level:** "Semua Level", "Beginner", "Intermediate", "Advanced".
   - **Tipe Akses Kelas:** "Semua", "Gratis", "Berbayar", "Sudah Diikuti" (Enrolled).
   - **Kategori Kursus:** Kategori dari master endpoint `/table/course_category/:ownerId/:page`.
3. **Filter Chips Bar:** Label badge interaktif yang menampilkan filter aktif dengan tombol hapus individual (X) dan tautan *"Hapus Semua"*.
4. **Resilient Client & Server Filter:** Mengirimkan parameter filter ke backend jika didukung, sekaligus memfilter state kursus secara reaktif di sisi klien.

---

## 2. Parameter & State Mapping

| Parameter State | Tipe Data | Sumber / Nilai | Penjelasan |
| :--- | :--- | :--- | :--- |
| `searchQuery` | `string` | Input text | Kata kunci pencarian judul, materi, atau instruktur |
| `categoryFilter` | `number \| null` | `category_id` | ID kategori terpilih atau `null` untuk semua kategori |
| `levelFilter` | `string` | `level_id` / `level_name` | String filter tingkat kesulitan ("Beginner", "Intermediate", "Advanced", atau "") |
| `accessTypeFilter` | `enum` | `"all" \| "free" \| "paid" \| "enrolled"` | Filter berdasarkan model pembayaran atau kepemilikan kursus siswa |
| `isFilterModalOpen` | `boolean` | State lokal | Flag pembuka modal popup dialog filter |
| `activeFilterCount` | `number` | Computed `useMemo` | Indikator angka badge merah/cyan pada tombol Filter |

---

## 3. Empty State & Interaksi Error Handling

Jika pencarian atau kombinasi filter menghasilkan 0 kursus:
- Ikon dinamis `search_off` (jika karena kata kunci pencarian) atau `category` (jika karena filter kategori/level).
- Pesan teks kontekstual menjelaskan alasan tidak ditemukannya kelas.
- Tombol aksi *"Reset Semua Filter & Pencarian"* untuk mengembalikan status katalog secara instan.
