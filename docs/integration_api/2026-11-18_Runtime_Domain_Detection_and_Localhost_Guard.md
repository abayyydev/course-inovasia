# Spesifikasi Integrasi API: Runtime Domain Detection & Localhost Port 3000 Guard

Dokumen ini mendefinisikan mekanisme resolusi dinamis berbasis deteksi domain runtime pada klien (browser) dan server untuk memastikan seluruh panggilan API di lingkungan lokal selalu diarahkan ke `http://localhost:3000`.

---

## 📌 Masalah yang Diatasi
Ketika aplikasi dijalankan di port development lokal lain (misalnya `http://localhost:3001`), nilai `process.env.NEXT_PUBLIC_API_BASE_URL` yang dibundel sebelumnya dapat tertahan pada nilai remote (`https://dev.katib.cloud`), atau dev server belum dimuat ulang setelah modifikasi file `.env`.

Dengan **Runtime Domain Detection**:
1. Di sisi browser (`typeof window !== 'undefined'`), sistem mengevaluasi `window.location.hostname`.
2. Jika hostname adalah `localhost` atau `127.0.0.1` atau `*.local`, maka base URL API secara deterministik dikembalikan sebagai `http://localhost:3000`.
3. Di sisi server (Next.js API route proxy), `getApiBaseUrl()` memprioritaskan resolusi lokal di mode `development`.

---

## 🔄 Pemetaan Lingkungan Runtime

| Domain Klien (Browser) | Mode Node Server | Base URL API yang Dihasilkan |
|---|---|---|
| `localhost:*`, `127.0.0.1:*` | Apapun | `http://localhost:3000` |
| `*.vercel.app` | Staging / Preview | `https://dev.katib.cloud` |
| `course.inovasia.co.id` | Production | `https://prod.katib.cloud` |

---

## 📦 Modul Terpusat (`@/lib/api` & `@/lib/config`)

Fungsi `getApiBaseUrl()` diekspor dan digunakan di seluruh antarmuka komponen katalog, kelas saya, kurikulum materi, kuis, sertifikat, serta proxy backend:

```typescript
export const getApiBaseUrl = (): string => {
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname.includes("local") ||
      hostname.includes("test")
    ) {
      const envUrl = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL;
      if (envUrl && (envUrl.includes("localhost") || envUrl.includes("127.0.0.1"))) {
        return envUrl.replace(/\/+$/, "");
      }
      return "http://localhost:3000";
    }
    if (hostname.includes("vercel.app")) {
      return "https://dev.katib.cloud";
    }
    if (hostname.includes("inovasia.co.id")) {
      return "https://prod.katib.cloud";
    }
  }

  const envUrl = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL;
  if (envUrl && (envUrl.includes("localhost") || envUrl.includes("127.0.0.1"))) {
    return envUrl.replace(/\/+$/, "");
  }
  if (process.env.NODE_ENV === "development") {
    return "http://localhost:3000";
  }
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }
  return "https://dev.katib.cloud";
};
```
