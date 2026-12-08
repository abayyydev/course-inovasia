# Dokumentasi Integrasi & Spesifikasi — Next.js Security Upgrade (v16.4.3 → v16.4.6)

**Tanggal:** 19 November 2026  
**Modul:** Core Framework & Build Security (`next`, `next.config.ts`, `package.json`)  
**Target:** Menuntaskan peringatan celah keamanan (Security Advisory) dari Next.js runtime & compiler build.

---

## 1. Latar Belakang & Identifikasi Masalah
Next.js 16 CLI mengidentifikasi kerentanan keamanan bawaan pada versi `16.4.3` (`SecurityFatalError`) yang menghentikan perintah build awal dengan rekomendasi resmi perbaikan security patch:
- **Source Version**: Next.js 16.4.3
- **Target Version**: Next.js 16.4.6
- **Advisory Reference**: [npm security advisories](https://registry.npmjs.org/-/npm/v1/security/advisories/bulk)

---

## 2. Perubahan Konfigurasi (`next.config.ts`)
Mengaktifkan flag eksperimental keamanan `agentUpgrade: "security"` pada konfigurasi `next.config.ts` sembari mempertahankan seluruh konfigurasi lainnya (CSP Header, Server Actions allowedOrigins, Image remote patterns, dan Conditional console removal):

```typescript
const nextConfig: NextConfig = {
  reactStrictMode: false,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  compiler: shouldRemoveConsole ? { removeConsole: true } : undefined,

  env: {
    NEXT_PUBLIC_GIT_BRANCH: currentBranch,
  },

  experimental: {
    agentUpgrade: "security",
    serverActions: {
      allowedOrigins: ['localhost:3000', '192.168.1.10:3000', '192.168.0.100:3000'],
    },
  },
  // ... konfigurasi gambar dan headers CSP tetap dipertahankan
};
```

---

## 3. Hasil Audit Dependensi & Build
- `npx next --version`: **Next.js v16.4.6**
- `npm run build`: Berhasil 100% tanpa ada security fatal error maupun peringatan upgrade.
- Semua 13 rute aplikasi (`/`, `/home`, `/my-class`, `/profile`, `/course/[id]`, serta seluruh handler API proxy) berhasil dikompilasi ke static/dynamic bundles secara optimal.
