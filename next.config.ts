import type { NextConfig } from "next";
import { execSync } from "child_process";

const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-eval' 'unsafe-inline' https://vercel.live;
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    img-src 'self' blob: data: https://*.katib.cloud https://ui-avatars.com https://images.unsplash.com https://upload.wikimedia.org https://lh3.googleusercontent.com https://vercel.live https://vercel.com;
    font-src 'self' https://fonts.gstatic.com;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    connect-src 'self' https://*.katib.cloud https://vercel.live wss://ws-us3.pusher.com;
    frame-src 'self' https://www.youtube.com https://drive.google.com https://docs.google.com https://www.google.com https://vercel.live;
    upgrade-insecure-requests;
`;

const getGitBranch = (): string => {
  if (process.env.VERCEL_GIT_COMMIT_REF) {
    return process.env.VERCEL_GIT_COMMIT_REF;
  }
  try {
    return execSync("git rev-parse --abbrev-ref HEAD").toString().trim();
  } catch (_) {
    return "";
  }
};

const currentBranch = getGitBranch();
const isVercelDev =
  process.env.VERCEL_URL?.includes("course-inovasia") ||
  process.env.NEXT_PUBLIC_VERCEL_URL?.includes("course-inovasia");

const isMasterOrDev =
  currentBranch === "master" ||
  isVercelDev ||
  process.env.NODE_ENV === "development";

// Hapus console.* HANYA pada build production branch main
// Versi master, local, dan dev (course-inovasia.vercel.app) tetap menampilkan console.log
const shouldRemoveConsole =
  !isMasterOrDev &&
  (process.env.VERCEL_GIT_COMMIT_REF === "main" ||
    (process.env.VERCEL === "1" &&
      process.env.VERCEL_ENV === "production" &&
      currentBranch === "main"));

const nextConfig: NextConfig = {
  // Matikan strict mode agar tidak render 2x saat dev
  reactStrictMode: false,

  // Sembunyikan header X-Powered-By
  poweredByHeader: false,

  // Matikan source map di browser agar kode asli tidak bisa di-inspect
  productionBrowserSourceMaps: false,

  // Hapus semua console.* pada build production branch main secara otomatis
  compiler: shouldRemoveConsole ? { removeConsole: true } : undefined,

  env: {
    NEXT_PUBLIC_GIT_BRANCH: currentBranch,
  },

  // Izinkan akses dari IP lokal (agar bisa dibuka di HP saat dev)
  experimental: {
    agentUpgrade: "security",
    serverActions: {
      allowedOrigins: ['localhost:3000', '192.168.1.10:3000', '192.168.0.100:3000'],
    },
  },

  // Konfigurasi Image Next.js
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.katib.cloud" }, // ✨ Mengizinkan gambar dari semua subdomain Katib
      { protocol: "https", hostname: "**" }, // Terima semua gambar lainnya
    ],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: cspHeader.replace(/\n/g, ' ').trim(),
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
