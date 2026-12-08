/**
 * Konfigurasi Base URL & Environment LMS NgodingAI
 * 
 * Aturan Domain & Lingkungan:
 * - Localhost & Local Dev -> http://localhost:3000
 * - Domain Vercel -> https://dev.katib.cloud
 * - Production -> https://prod.katib.cloud
 */

// Resolusi Base URL via Runtime Domain Detection dengan Fallback Berbasis Lingkungan
export const getApiBaseUrl = (): string => {
  // 1. Cek di browser terlebih dahulu (Runtime Client-Side Detection)
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    // Jika user mengakses dari localhost / 127.0.0.1 / IP lokal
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

    // Jika di Vercel (*.vercel.app)
    if (hostname.includes("vercel.app")) {
      return "https://dev.katib.cloud";
    }

    // Jika di Production (*.inovasia.co.id)
    if (hostname.includes("inovasia.co.id")) {
      return "https://prod.katib.cloud";
    }
  }

  // 2. Server-side (Node.js / Next SSR / Next API)
  const envUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

  // Prioritaskan URL katib.cloud eksplisit jika sudah diset di ENV
  if (envUrl && envUrl.includes("katib.cloud")) {
    return envUrl;
  }

  // Pada lingkungan Vercel / Production, DILARANG mengembalikan localhost
  if (process.env.VERCEL || process.env.NODE_ENV === "production") {
    const isProdBranch =
      process.env.VERCEL_ENV === "production" ||
      process.env.VERCEL_GIT_COMMIT_REF === "main";
    return isProdBranch ? "https://prod.katib.cloud" : "https://dev.katib.cloud";
  }

  // Development lokal murni
  if (envUrl) {
    return envUrl;
  }

  return "http://localhost:3000";
};

// Ekspor variabel konfigurasi
export const API_BASE_URL = getApiBaseUrl();
export const BASE_URL = API_BASE_URL;
export const REGION_API_URL = process.env.REGION_API_URL || `${API_BASE_URL}/region`;
export const OWNER_ID = process.env.NEXT_PUBLIC_OWNER_ID || "4409";
