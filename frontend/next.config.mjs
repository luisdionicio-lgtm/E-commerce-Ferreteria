import { fileURLToPath } from 'node:url';

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: fileURLToPath(new URL('..', import.meta.url)),
  experimental: { cpus: 2 },
  async rewrites() {
    if (process.env.VERCEL || process.env.FERREMAX_EMBEDDED_API === '1') return [];
    const origin = (process.env.API_ORIGIN || 'http://127.0.0.1:3001').replace(/\/$/, '');
    return { beforeFiles: [{ source: '/api/:path*', destination: `${origin}/api/:path*` }] };
  },
};
export default config;
