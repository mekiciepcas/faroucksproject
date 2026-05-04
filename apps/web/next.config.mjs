import path from 'node:path';
import { fileURLToPath } from 'node:url';

import nextIntl from 'next-intl/plugin';
import withPWAInit from 'next-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const withNextIntl = nextIntl('./src/i18n/request.ts');

const withPWA = withPWAInit({
  dest: 'public',
  disable: process.env.NODE_ENV !== 'production',
  register: true,
  skipWaiting: true,
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@alumni/types', '@alumni/ui', '@alumni/i18n', '@alumni/sdk', '@alumni/config'],
  experimental: {
    // Monorepo: trace deps from workspace root (helps pnpm + standalone / server chunks)
    outputFileTracingRoot: path.join(__dirname, '..', '..'),
    // Load FormatJS from node_modules instead of flaky split vendor-chunks (Windows / turbo)
    serverComponentsExternalPackages: [
      '@formatjs/icu-messageformat-parser',
      '@formatjs/intl-localematcher',
      'intl-messageformat',
      'use-intl',
    ],
    // Tree-shake icon and chart imports so dev compilation visits far fewer modules.
    optimizePackageImports: [
      'lucide-react',
      'recharts',
      'date-fns',
      '@tanstack/react-query',
    ],
  },
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'https', hostname: '**.alumni-2ie.org' },
      { protocol: 'https', hostname: '**.r2.cloudflarestorage.com' },
      { protocol: 'https', hostname: '**.amazonaws.com' },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
    ];
  },
};

export default withPWA(withNextIntl(nextConfig));
