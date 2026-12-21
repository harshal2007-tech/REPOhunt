import type { NextConfig } from "next";

// Static security headers. The Content-Security-Policy (with a per-request nonce)
// is set in src/proxy.ts.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "Origin-Agent-Cluster", value: "?1" },
  // Ignored over plain HTTP (localhost), enforced on any HTTPS deployment.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const staticAssetCache = [
  { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=604800" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  // The catalogue SQLite file is read at runtime (src/lib/db/client.ts). Trace it
  // into every serverless function (including nested dynamic routes) so the
  // deployed site always has the repository data.
  outputFileTracingIncludes: {
    "/**": ["./data/repohunt.db"],
  },
  // Keep the dev badge out of the way of the mobile dock (bottom-left).
  devIndicators: { position: "bottom-right" },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "avatars.githubusercontent.com", pathname: "/**" }],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 604800,
    deviceSizes: [360, 640, 828, 1080, 1200, 1920],
    imageSizes: [48, 56, 64, 96, 128, 256],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/icon.svg", headers: staticAssetCache },
      { source: "/favicon.ico", headers: staticAssetCache },
      { source: "/icon-192.png", headers: staticAssetCache },
      { source: "/icon-512.png", headers: staticAssetCache },
      { source: "/apple-touch-icon.png", headers: staticAssetCache },
      { source: "/og.jpg", headers: staticAssetCache },
      { source: "/twitter.jpg", headers: staticAssetCache },
    ];
  },
};

export default nextConfig;
