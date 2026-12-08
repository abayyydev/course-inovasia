# Spesifikasi Integrasi API: Resolusi Base URL API Lingkungan Lokal

Dokumen ini mendefinisikan aturan dan spesifikasi resolusi Base URL API untuk seluruh panggilan service Katib/LMS pada lingkungan Local Development, Staging (Vercel), dan Production.

---

## 📌 Aturan Lingkungan & Domain Resolusi

| Lingkungan | Domain / Hostname | Base URL API |
|---|---|---|
| **Localhost / Local Dev** | `localhost`, `127.0.0.1`, `*.local`, `*.test` | `http://localhost:3000` |
| **Development / Staging** | `*.vercel.app` (misal: `course-inovasia.vercel.app`) | `https://dev.katib.cloud` |
| **Production** | `course.inovasia.co.id` | `https://prod.katib.cloud` (atau `https://ddimprod.katib.cloud`) |

---

## ⚙️ Variabel Lingkungan (`.env`)

```env
# Base URL API lokal dialihkan ke port 3000
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
NEXT_PUBLIC_OWNER_ID=4409
REGION_API_URL=https://region.katib.cloud
REGION_SERVICE_TOKEN=0f4d99ae56bf938a9dc29d4f4dc499b919e44f4d3774cf2e5c7b9f5395d05fc6
NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN=DpacnJf3uEQeM7HN
```

---

## 🔄 Logika Resolusi Dinamis (`lib/config.ts` & `lib/api.ts`)

Jika `process.env.NEXT_PUBLIC_API_BASE_URL` tidak didefinisikan secara eksplisit, fungsi fallback runtime akan memeriksa hostname:
1. **Local Host Check**: Jika `hostname === 'localhost' || hostname === '127.0.0.1' || hostname.includes('local') || hostname.includes('test')`:
   - Mengembalikan `http://localhost:3000`.
2. **Vercel Host Check**: Jika `hostname.includes('vercel.app')`:
   - Mengembalikan `https://dev.katib.cloud`.
3. **Production Fallback**:
   - Mengembalikan `https://prod.katib.cloud`.
