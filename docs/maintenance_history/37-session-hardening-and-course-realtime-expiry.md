# Riwayat Maintenance: 37 - Penguatan Watcher Sesi 6 Jam pada Modul Kelas & Inisialisasi Sesi Legacy

## 1. Kategori Maintenance
**Security Hardening / Edge-Case Session Protection**

---

## 2. Tanggal Pembaruan & Daftar File Terdampak
- **Tanggal**: 16 November 2026
- **Daftar File Terdampak**:
  - `lib/auth.ts`
  - `components/course/CourseAccessGuard.tsx`

---

## 3. Deskripsi Masalah / Root Cause
- Pada rute materi kelas (`/course/[id]`), listener berkala untuk sesi 6 jam belum disematkan pada `CourseAccessGuard.tsx` (sebelumnya hanya ada di `app/(dashboard)/layout.tsx`), sehingga tab materi yang dibiarkan diam lebih dari 6 jam tidak memicu pengalihan auto-logout secara instan sebelum halaman di-refresh.
- Ketiadaan timestamp `session_expires_at` pada sesi pengguna lama dapat membuat sesi tersebut tidak terhitung kedaluwarsa jika cookie lamanya belum habis.

---

## 4. Tindakan Perbaikan (Maintenance Actions)
1. **Pemasangan Watcher Real-Time di Modul Kelas**:
   - Menambahkan periodic timer `setInterval(validateCourseSession, 30000)` di `CourseAccessGuard.tsx`.
   - Menambahkan event listener `visibilitychange` dan `focus` beserta pembersihan listener yang rapi.
2. **Auto-Initialization Sesi Legacy**:
   - Memperbarui `isSessionExpired()` di `lib/auth.ts` agar langsung menginisialisasi `setSessionExpiry()` jika pengguna memiliki token aktif tetapi belum memiliki timestamp expiry.

---

## 5. Hasil Verifikasi & Pengujian
- Seluruh rute aplikasi (Dashboard, My Class, Profile, dan Course Detail) kini memiliki proteksi real-time 30 detik yang konsisten terhadap batas 6 jam.
- Build Next.js 16 berhasil dikompilasi tanpa error.
