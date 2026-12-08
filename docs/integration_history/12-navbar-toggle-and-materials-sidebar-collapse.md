# Riwayat Integrasi #12: Fitur Minimize & Maximize Navbar Utama & Optimalisasi Collapsible Daftar Materi (Bebas Offside)

**Tanggal:** 23 Oktober 2026  
**Modul Terdampak:**
- `components/layout/Navbar.tsx`
- `components/layout/AppLayout.tsx`
- `components/layout/Sidebar.tsx`
- `components/course/tabs/DynamicMaterialsTab.tsx`
- `app/globals.css`
- `docs/maintenance_history/12-navbar-toggle-and-materials-sidebar-collapse.md`

---

## 1. Latar Belakang & Tujuan
1. **Minimize & Maximize Navbar Utama:** Menyediakan opsi bagi siswa untuk meminimalkan bilah navigasi atas (dari tinggi standar 64px menjadi bilah ringkas 36px) dan memaksimalkannya kembali kapan saja, sehingga ruang vertikal layar belajar menjadi lebih luas tanpa kehilangan konteks navigasi dan notifikasi.
2. **Optimalisasi Collapsible Daftar Materi:** Memperbaiki tata letak ikon dan panel saat daftar materi di-minimize agar tidak lagi menggunakan posisi tombol melayang bebas (*fixed floating button*) yang berpotensi meluap (*offside*) atau menabrak area navbar atas saat scrolling.
3. **Penyelarasan Kanvas Artikel:** Menjamin seluruh gambar materi bacaan berpusat rapi di tengah kanvas artikel.

---

## 2. Alur Integrasi Teknis

### A. Kontrol Minimize & Maximize Navbar Utama (`Navbar.tsx`, `AppLayout.tsx`, `Sidebar.tsx`)
1. **Mode Maximize (Default):**
   - Navbar berukuran penuh `h-16` (64px) dengan logo, menu, notifikasi, dan tombol aksi **"Minimize Navbar"** (`unfold_less`).
   - Konten utama memiliki padding atas `pt-16`, dan sidebar utama memiliki batas atas `top-16`.
2. **Mode Minimize (Header Ringkas):**
   - Navbar menyusut menjadi bilah ramping `h-9` (36px) transparan-blur yang tetap menempel di atas dengan tombol **"Maximize"** (`unfold_more`) dan lencana mini branding.
   - Konten utama menyesuaikan padding atas secara dinamis ke `pt-9`, dan sidebar utama menyesuaikan ke `top-9`.
   - Preferensi minimize disimpan secara persisten di `localStorage.getItem('app_navbar_minimized')`.

### B. Optimalisasi Collapsible Daftar Materi (`DynamicMaterialsTab.tsx`)
1. **Peniadaan Tombol Melayang Bebas:**
   - Menghapus elemen tombol melayang `fixed left-3 top-1/2` yang sebelumnya rawan menabrak atau meluap (*offside*) ke navbar.
2. **Tampilan Rail Vertikal Terstruktur (Desktop):**
   - Saat diminimalkan di desktop (`lg:`), daftar materi bertransformasi menjadi *rail* ramping selebar 56px (`w-14`) yang menempel rapi pada layout alur dokumen (`sticky top-20 z-20`).
   - Tombol buka `last_page` berada tepat di bagian atas *rail*, aman di bawah batas navbar.
   - Kanvas artikel materi melebar secara penuh mengisi sisa ruang layar.
3. **Tampilan In-Flow Terstruktur (Mobile):**
   - Pada layar mobile (`< lg`), saat diminimalkan panel berubah menjadi kartu akordion ramping di atas konten materi, sehingga tidak ada tombol melayang yang menimpa navbar mobile.

---

## 3. Status Verifikasi & Pengujian
- **Pemeriksaan Typecheck TypeScript:** Lolos verifikasi penuh dengan `npx tsc --noEmit` (exit code 0).
- **Pengujian Visual:**
  - Navbar dapat di-minimize ke mode 36px dan di-maximize kembali ke 64px dengan mulus.
  - Ikon collapsible daftar materi berada rapi di dalam rel/bar tanpa pernah *offside* atau menabrak navbar.
  - Gambar artikel tetap rata tengah secara presisi.
