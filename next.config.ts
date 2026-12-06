import type { NextConfig } from "next";

const clerkHosts =
  "*.clerk.accounts.dev *.clerk.com clerk.repoviz.app *.clerk.dev challenges.cloudflare.com";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'unsafe-eval' ${clerkHosts}`,
  `style-src 'self' 'unsafe-inline' ${clerkHosts}`,
  `img-src 'self' data: blob: https://img.clerk.com https://avatars.githubusercontent.com`,
  `font-src 'self' data:`,
  `connect-src 'self' https://api.github.com https://*.githubusercontent.com ${clerkHosts} https://api.groq.com https://generativelanguage.googleapis.com`,
  `frame-src 'self' ${clerkHosts}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
    ];
  },
};

export default nextConfig;