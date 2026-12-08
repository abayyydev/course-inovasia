# DOKUMENTASI INTEGRASI: PROFIL & WILAYAH REGIONAL
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Modul:** Profil Pengguna, Unggah Foto Avatar, & Autocomplete Wilayah  
**File Terkait:**
- `app/(dashboard)/profile/page.tsx`
- `hooks/useProfileLogic.ts`
- `components/profile/GeneralTab.tsx`
- `components/profile/ProfileHeader.tsx`
- `app/api/profile/get-detail/route.ts`
- `app/api/profile/update/route.ts`
- `app/api/profile/upload-photo/route.ts`
- `app/api/region/route.ts`

---

## 1. Latar Belakang & Tujuan Integrasi
Menyediakan pengelolaan biodata akun pelajar yang komprehensif, mencakup penambahan bidang pekerjaan (*occupation*) dan institusi/kampus, autocomplete nama kota/kabupaten resmi di Indonesia melalui database regional Katib, serta sistem unggah foto profil (*avatar*) berbasis `multipart/form-data`.

---

## 2. Alur Integrasi Teknis

### 2.1 Ambil Detail Profil (`/api/profile/get-detail`)
- Mengambil informasi akun lengkap berdasarkan `customerId`.
- Membawa data pekerjaan, institusi, bio, email, nomor telepon, dan status kehadiran kelas.
- Menyediakan fallback data agar UI tidak crash jika backend Katib mengembalikan null.

### 2.2 Update Biodata & Bidang Pekerjaan (`/api/profile/update`)
- **Metode HTTP:** Mendukung `PUT` dan `POST`.
- **Target URL Upstream:** `${baseUrl}/update/customer/${bodyData.customer_id}`.
- **Header:** Menembak dengan token dinamis dari cookies atau fallback token environment (`NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN`).
- **Data Tersimpan:** Termasuk key baru `pekerjaan` dan `institusi`.

### 2.3 Unggah Foto Avatar (`/api/profile/upload-photo`)
- **Format:** `multipart/form-data` dengan field `file`.
- **Proxy Translation:** Next.js Route menangkap file binary dari frontend, menyusun ulang instance `FormData()`, lalu meneruskannya menggunakan metode `PUT` ke `${baseUrl}/update/customer_photo/${customerId}`.
- **Fail-Fast:** Validasi ukuran maksimal 2MB di sisi klien sebelum request dikirim.

### 2.4 Autocomplete Wilayah Regional (`/api/region`)
- **Query Parameter:** `?keyword={query}`.
- **Target URL Katib:** `${baseUrl}/table/region/${ownerId}/1?search=${encodeURIComponent(keyword)}`.
- **Optimasi UI:** Frontend mengimplementasikan debounce (300ms) saat mengetik nama kota/kabupaten agar tidak membebani server backend.
- **Transformasi Data:** API route mengekstrak `data.tableData` menjadi array datar sehingga komponen React dapat langsung memanggil `.map()`.

---

## 3. Status Pengujian & Verifikasi
- [x] Input kota menampilkan saran wilayah Indonesia secara real-time.
- [x] Bidang pekerjaan dan institusi tersimpan persisten ke profil database.
- [x] Unggah foto profil berhasil memperbarui avatar di header tanpa perlu reload halaman.
- [x] Penanganan respons error HTML dari Katib dialihkan menjadi pesan JSON yang aman.
