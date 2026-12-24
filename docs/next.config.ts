import type { NextConfig } from 'next';

const seguras = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'" },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
];

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Las imágenes ya salen en sus tamaños desde scripts/variantes.mjs: el optimizador de Vercel se cobra por uso.
  images: { unoptimized: true },
  turbopack: { root: __dirname },
  headers: async () => [
    { source: '/(.*)', headers: seguras },
    { source: '/renders/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }] },
    { source: '/:carpeta(recorrido|cine)/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }] },
    { source: '/flutter_service_worker.js', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
  ],
};

export default config;
