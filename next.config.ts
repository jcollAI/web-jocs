import type { NextConfig } from 'next';

const indexable = process.env.ENABLE_INDEXING === 'true' && Boolean(process.env.SITE_URL) &&
  (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production');
const development = process.env.NODE_ENV === 'development';

export default {
  poweredByHeader: false,
  ...(process.env.KIVORRA_CF_PREVIEW_ASSETS === "1" ? { images: { unoptimized: true } } : {}),
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        { key: 'Content-Security-Policy', value: [
          "default-src 'self'", "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'",
          "img-src 'self' data: blob:", "font-src 'self'", "style-src 'self' 'unsafe-inline'",
          `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval'" : ''}`,
          "connect-src 'self'", "form-action 'self'", "worker-src 'self' blob:", "manifest-src 'self'",
        ].join('; ') },
        ...(!indexable ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []),
      ],
    }];
  },
} satisfies NextConfig;
