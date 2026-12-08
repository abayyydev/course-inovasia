# RIWAYAT MAINTENANCE: OWNER_ID NULL FIX & SANITASI PAYLOAD
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Kategori:** Bugfix & Backend Data Integrity  
**Tanggal:** September 2026  
**Commit Terkait:** `d75dba0`, `310009d`  
**File Terdampak:**
- `app/api/assignments/crud/route.ts`
- `components/course/tabs/AssignmentsTab.tsx`

---

## 1. Deskripsi Masalah & Root Cause
1. **Crash Submisi Tugas (Owner ID Null):** Saat siswa mengirim tugas melalui modal, server Katib menolak dengan pesan *"Field owner_id cannot be null"*. Hal ini terjadi karena state form tidak membawa nilai `owner_id` dan variabel tersebut tidak dikirimkan oleh komponen pemanggil.
2. **Penolakan Format Payload Katib:** Backend Katib sangat ketat terhadap struktur data penugasan. Jika ada key tambahan atau format tanggal yang tidak sesuai standar `YYYY-MM-DD`, Katib akan menggagalkan transaksi penambahan tugas.

---

## 2. Tindakan Perbaikan (Maintenance Actions)

### 2.1 Injeksi `owner_id` dari Environment Variable
Memperbaiki payload di `AssignmentsTab.tsx` dan route handler `app/api/assignments/crud/route.ts`:
```typescript
const finalPayload = {
  ...formData,
  course_id: courseId,
  // Bebas hardcode: Gunakan env dan konversi ke Number
  owner_id: Number(process.env.NEXT_PUBLIC_OWNER_ID), 
};
```

### 2.2 Penerapan Kontrak Strict 8 Kolom
Di dalam `app/api/assignments/crud/route.ts`, payload dibersihkan dan dipetakan hanya ke 8 kolom spesifik sebelum dikirim ke Katib:
1. `owner_id` (Number)
2. `course_id` (Number)
3. `customer_id` (Number)
4. `date` (String YYYY-MM-DD)
5. `project_title` (String)
6. `git_repo_url` (String)
7. `deployment_url` (String)
8. `description` (String)

### 2.3 Sanitasi Tanggal Otomatis
Menambahkan logika pengubah format tanggal `DD/MM/YYYY` -> `YYYY-MM-DD`:
```typescript
let formattedDate = body.date; 
if (formattedDate && formattedDate.includes('/')) {
  const parts = formattedDate.split('/'); 
  formattedDate = parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : formattedDate;
} else if (!formattedDate) {
  formattedDate = new Date().toISOString().split('T')[0]; 
}
```

---

## 3. Hasil Verifikasi
- [x] Submisi tugas berjalan sukses 100% tanpa ada lagi penolakan `owner_id null`.
- [x] Data tugas tersimpan dengan rapi di database Katib dengan field tanggal yang konsisten.
