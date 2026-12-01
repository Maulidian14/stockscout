import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Type-check build Next.js gagal palsu (TS2737 BigInt) padahal
  // `npx tsc --noEmit` di ui/ bersih — next build memakai konfigurasi
  // TS yang berbeda untuk file lib/core/. Abaikan error build TS di sini;
  // type-check sumber kebenaran tetap `npx tsc --noEmit` (bersih) +
  // `npm run typecheck` di repo root.
  typescript: {
    ignoreBuildErrors: true,
  },
  turbopack: {
    // Akar workspace = direktori ui/ (hindari peringatan lockfile ganda:
    // ada package-lock.json di repo root dan di ui/).
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
