// The real domain, from NEXT_PUBLIC_SITE_URL (e.g. https://www.example.com).
// Any other host (vercel.app, preview URLs, localhost) gets a noindex
// header, so only the real domain can show up in search results.
function siteHost() {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL || "").host;
  } catch {
    return "";
  }
}

// Security headers for every page. No nonces, so every page stays static.
// Vercel Analytics loads from our own domain (/_vercel/insights/...) on Vercel;
// va.vercel-scripts.com is its script host outside Vercel (debug mode).
// Strict-Transport-Security is sent by Vercel, so it is not set here.
// Google Analytics 4 (only with NEXT_PUBLIC_GA_ID and consent): gtag.js from
// www.googletagmanager.com, hits to *.google-analytics.com / *.analytics.google.com.
const CSP = [
  "default-src 'self'",
  // 'unsafe-eval' only for `next dev` (React's dev tools use eval); never in production.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.google-analytics.com https://*.googletagmanager.com",
  "font-src 'self' data:",
  "connect-src 'self' https://va.vercel-scripts.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

export const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Content-Security-Policy", value: CSP },
];

// Widgets for other websites (/embed/<slug>) are the only pages that may be framed.
// Their HTML needs nothing but its own inline style and script, so everything
// else is blocked. X-Frame-Options is left out: it cannot say "any site".
const EMBED_HEADERS = [
  ...SECURITY_HEADERS.filter((h) => !["X-Frame-Options", "Content-Security-Policy"].includes(h.key)),
  {
    key: "Content-Security-Policy",
    value: "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors *",
  },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // "Moment of force" uses the same units as torque: one page, one URL.
  async redirects() {
    return [{ source: "/moment-of-force", destination: "/torque", permanent: true }];
  },
  async headers() {
    const host = siteHost();
    // Every path except /embed/<slug>, which has its own rule.
    const security = { source: "/((?!embed/).*)", headers: SECURITY_HEADERS };
    const embed = { source: "/embed/:path+", headers: EMBED_HEADERS };
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    // llms.txt files are for AI crawlers: readable, but kept out of search results.
    const llms = ["/llms.txt", "/llms-full.txt"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex" }],
    }));
    // No real domain configured: nothing is the real site, so noindex everything.
    if (!host) return [security, embed, ...llms, { source: "/:path*", headers: noindex }];
    // Real domain configured: noindex only when the request host is something else.
    // The host value is a pattern, so dots are escaped to match only real dots.
    const pattern = host.replace(/\./g, "\\.");
    return [security, embed, ...llms, { source: "/:path*", missing: [{ type: "host", value: pattern }], headers: noindex }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
