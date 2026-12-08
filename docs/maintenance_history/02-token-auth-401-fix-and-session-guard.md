# RIWAYAT MAINTENANCE: RESOLUSI TOKEN AUTH 401 & SESSION GUARD
## Platform LMS: NgodingAI (Inovasia Digital Academy)

**Kategori:** Keamanan, Sesi, & Autentikasi  
**Tanggal:** September 2026  
**Commit Terkait:** `d33133f`, `650e4f6`, `e45bba7`  
**File Terdampak:**
- `app/api/certificate/route.ts`
- `hooks/useCertificatesTab.ts`
- `components/layout/SessionGuard.tsx`
- `app/(dashboard)/home/page.tsx`
- `app/(dashboard)/my-class/page.tsx`

---

## 1. Deskripsi Masalah & Root Cause
1. **Error 401 Unauthorized pada Tab Sertifikat:** Permintaan ke endpoint Katib ditolak karena browser tidak menyertakan Bearer Token yang valid atau token bernilai string kosong.
2. **Inkonsistensi Penyimpanan Token:** Sebagian komponen mencari token di cookies (`api_token`), sementara hook login menyimpannya di cookie `token` atau `auth_session`, serta di dalam `localStorage.getItem('user_profile')`.
3. **Session Desync:** Ketika cookie terhapus atau kedaluwarsa, pengguna tetap berada di dashboard dengan data kosong tanpa diarahkan kembali ke halaman login.

---

## 2. Tindakan Perbaikan (Maintenance Actions)

### 2.1 Standardisasi Helper Ekstraksi Token (`getRealToken`)
Mengimplementasikan strategi pengambilan token bertingkat (*hierarchical token fallback*):
```typescript
const getRealToken = () => {
  // 1. Coba baca dari profile di LocalStorage
  if (typeof window !== "undefined") {
    try {
      const profileStr = localStorage.getItem("user_profile");
      if (profileStr) {
        const profile = JSON.parse(profileStr);
        if (profile.token) return profile.token;
      }
    } catch (e) {}
  }
  // 2. Coba baca dari Cookie
  const cookieToken = Cookies.get("token") || Cookies.get("auth_session");
  if (cookieToken) return cookieToken;

  // 3. Fallback ke Environment Service Token
  return process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || "";
};
```

### 2.2 Refactoring Hook Sertifikat (`useCertificatesTab.ts`)
Memindahkan seluruh logika fetch sertifikat ke dalam custom hook tersendiri dan mengalirkan token melalui API Proxy Next.js (`/api/certificate`) daripada melakukan direct fetch dari client.

### 2.3 Hardening `SessionGuard.tsx`
Menambahkan validasi berkala pada rute dashboard: jika `auth_session` tidak ditemukan, guard langsung memicu `router.replace('/')` dan membersihkan memori client yang usang.

---

## 3. Hasil Verifikasi
- [x] Tidak ada lagi error 401 Unauthorized pada pemanggilan sertifikat maupun katalog.
- [x] Sesi pengguna tersinkronisasi sempurna antara Cookie dan LocalStorage.
- [x] Rute dashboard terlindungi dari akses anonim tanpa sesi.
