import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:18000";

// What a page may load and where it may send things, whatever ends up in it. Scripts written
// into the page stay allowed: Next.js needs them, and pages built once cannot carry a secret
// number for each visit.
const policy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  // The browser sends pictures straight to Cloudflare R2.
  `connect-src 'self' ${api} ${api.replace(/^http/, "ws")} https://*.r2.cloudflarestorage.com`,
  "frame-src https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const headers = [
  { key: "Content-Security-Policy", value: policy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self)",
  },
];

const nextConfig: NextConfig = {
  // Pages are the same for everybody. What differs between people is loaded by the browser
  // from the API, so Vercel does almost nothing.
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // A profile is at /@handle. No handle can ever be the name of a page.
  rewrites: async () => [
    { source: "/@:handle", destination: "/profile/:handle" },
  ],
  headers: async () => [{ source: "/:path*", headers }],
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
