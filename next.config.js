/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Do not advertise the stack in responses (L1).
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // The site (including login) must never be iframed elsewhere.
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "img-src 'self' data: https:",
              // 'unsafe-inline' is required by Next.js; Turnstile + GA4 hosts allowed.
              "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://challenges.cloudflare.com",
              "style-src 'self' 'unsafe-inline'",
              "connect-src 'self' https://*.supabase.co https://api.cloudinary.com https://res.cloudinary.com https://challenges.cloudflare.com https://www.google-analytics.com https://region1.google-analytics.com",
              "font-src 'self' data:",
              "object-src 'none'",
              "base-uri 'self'",
              "frame-ancestors 'self'",
              "frame-src https://challenges.cloudflare.com",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
