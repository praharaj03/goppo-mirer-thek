import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  images: {
    maximumRedirects: 0,
    remotePatterns: [
      new URL("https://zkfjxryzzo56eaps.public.blob.vercel-storage.com/images/**"),
      new URL("https://zkfjxryzzo56eaps.public.blob.vercel-storage.com/uploads/**"),
    ],
    localPatterns: [{pathname:"/logo.png",search:""}],
    minimumCacheTTL: 86400,
  },
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
      { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
    ] }, {
      source: "/api/:path*",
      headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
      ],
    }, {
      source: "/offline.html",
      headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" }],
    }];
  }
};
export default nextConfig;
