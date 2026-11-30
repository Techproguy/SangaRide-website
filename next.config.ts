import type { NextConfig } from "next";

// Security headers for every response. The CSP allows Next's inline bootstrap scripts and styles;
// everything else (fonts, images, API calls) is served from this site, and address search runs on
// the server. Dev needs 'unsafe-eval' for fast refresh.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  // Driver photos are signed URLs from the API's S3 storage.
  "img-src 'self' data: blob: https://*.amazonaws.com",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  partialPrefetching: true,
  async redirects() {
    return [
      // Safety help lives on the Safety page; the Help Center links here.
      { source: "/help/safety", destination: "/safety#safety-resources", permanent: false },
    ];
  },
  turbopack: {
    // A lockfile higher up the tree otherwise makes Next guess the wrong workspace root.
    root: __dirname,
    rules: {
      "*.css": {
        // Only our own stylesheets: next/font's generated CSS breaks if Tailwind rewrites its font URLs.
        condition: { path: /^src\// },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
