# Riwayat Maintenance: 48 - Course Catalog Vertical Action Stack and Detail Modal

## 1. Kategori
- **User Interface (UI) Refactoring**
- **User Experience (UX) Accessibility & Modal Presentation**
- **Responsive Typography & Button Layout**

## 2. Tanggal & Daftar File Terdampak
- **Tanggal**: 23 November 2026
- **Daftar File Terdampak**:
  - `app/(dashboard)/home/page.tsx`
  - `docs/integration_api/2026-11-23_Course_Catalog_Detail_Button_Docs.md`
  - `docs/integration_history/48-course-catalog-vertical-action-stack-and-detail-modal.md`
  - `docs/maintenance_history/48-course-catalog-vertical-action-stack-and-detail-modal.md`

## 3. Deskripsi Masalah Awal (Root Cause)
1. Penempatan tombol horizontal pada kartu katalog mempersempit lebar ruang teks tombol, menyebabkan label tombol panjang terpotong (*text truncation / ellipsis*) pada kartu dengan lebar sempit.
2. Interaksi "Detail" yang langsung menavigasi ke route `/course/:id` mengurangi kenyamanan eksplorasi katalog karena pengguna harus bolak-balik halaman peramban (*browser back/forward navigation*).

## 4. Tindakan Perbaikan (Maintenance Actions)
1. **Penyusunan Ulang Tombol Menjadi Vertikal (Atas-Bawah)**:
   - Mengubah layout footer kartu ke `flex flex-col gap-2.5`.
   - Mengatur CTA utama di posisi atas dan tombol "Lihat Detail Kelas" di posisi bawah dengan lebar penuh `w-full`, memastikan seluruh teks terbaca utuh.
2. **Implementasi Modal Pop-up Overview**:
   - Mengarahkan klik thumbnail, klik judul kelas, dan tombol "Lihat Detail Kelas" untuk membuka pop-up modal.
   - Mengintegrasikan pemanggilan data ringkasan kelas dan kurikulum.
   - Melengkapi modal dengan tata letak visual modern: banner thumbnail, profil instruktur, ringkasan jumlah bab/video, deskripsi HTML, tools, target audiens, dan sticky CTA footer.
3. **Aksesibilitas & Pengendalian Layar**:
   - Mengimplementasikan listener tombol `Escape` dan penguncian scroll body.

## 5. Hasil Verifikasi
- Tidak ada teks tombol yang terpotong atau mengalami elipsis di semua resolusi layar.
- Modal popup tampil elegan, cepat, dan mudah ditutup.
- Build Next.js lolos kompilasi tanpa kendala.
