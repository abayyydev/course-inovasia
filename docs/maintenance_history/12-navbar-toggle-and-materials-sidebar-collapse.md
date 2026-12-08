# Riwayat Maintenance #12: Optimalisasi Collapsible Daftar Materi & Restorasi Navbar Bersih

**Kategori:** User Experience, Responsive Layout, Positioning Bug Fix  
**Tanggal Pembaruan:** 23 Oktober 2026  
**Daftar File Terdampak:**
- `components/layout/Navbar.tsx`
- `components/layout/AppLayout.tsx`
- `components/layout/Sidebar.tsx`
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `app/globals.css`
- `docs/integration_history/12-navbar-toggle-and-materials-sidebar-collapse.md`

---

## 1. Masalah Awal & Permintaan Pengguna
1. **Penghapusan Fitur Minimize/Maximize Navbar:** Karena sidebar navigasi utama dan fitur collapse daftar materi sudah berjalan dengan baik, pengguna meminta agar kontrol minimize/maximize pada navbar dihilangkan sehingga navbar utama kembali tampil bersih dan permanen pada tinggi standar 64px.
2. **Ikon Collapsible Materi Bebas Offside:** Menjamin panel dan tombol pembuka/penutup daftar materi tersusun rapi di bawah area navbar dan tidak pernah meluap (*offside*) atau menabrak navbar atas.
3. **Perataan Tengah Gambar Artikel:** Menjaga agar seluruh gambar pada modul artikel materi tetap konsisten berada di posisi tengah (*center-aligned*).

---

## 2. Tindakan Perbaikan (Maintenance Actions)
1. **Pembersihan Navbar ke Desain Standar:**
   - Menghapus kontrol minimize/maximize dari [`components/layout/Navbar.tsx`](file:///C:/laragon/www/ngodingai-lms/components/layout/Navbar.tsx).
   - Menstabilkan [`components/layout/AppLayout.tsx`](file:///C:/laragon/www/ngodingai-lms/components/layout/AppLayout.tsx) dan [`components/layout/Sidebar.tsx`](file:///C:/laragon/www/ngodingai-lms/components/layout/Sidebar.tsx) dengan tinggi dan padding tetap `pt-16` dan `top-16`.
2. **Sistem Rail Terstruktur pada Daftar Materi:**
   - Mempertahankan sistem *rail* vertikal ramping 56px (`w-14`, `sticky top-20 z-20`) pada desktop saat daftar materi diminimalkan di [`components/course/tabs/DynamicMaterialsTab.tsx`](file:///C:/laragon/www/ngodingai-lms/components/course/tabs/DynamicMaterialsTab.tsx).
   - Memastikan tidak ada tombol melayang (*fixed button*) yang berpotensi *offside* ke navbar atas.
3. **Perataan Tengah Gambar Artikel Materi:**
   - Mempertahankan aturan CSS di [`app/globals.css`](file:///C:/laragon/www/ngodingai-lms/app/globals.css) (`.article-canvas img`, `.article-canvas p:has(img)`, dan `.article-canvas figure`) agar seluruh gambar artikel otomatis rata tengah.

---

## 3. Hasil Verifikasi & Pengujian
- **Pemeriksaan Kompilasi:** Lolos verifikasi penuh dengan `npx tsc --noEmit` (exit code 0).
- **Tampilan UI:** Navbar tampil bersih, elegan, dan kokoh; panel collapsible materi terlipat rapi menjadi *rail* ramping tanpa pernah menabrak navbar.
