import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host : null;

// La ventana de Meta para conectar el WhatsApp (/whatsapp) y la medición de /anuncio. Va en todas
// porque al panel se entra por otra página y el navegador conserva la política de la primera.
const meta = 'https://www.facebook.com https://connect.facebook.net https://graph.facebook.com';

// Sin script-src a propósito: el arranque de Next va inline y exigiría nonces en cada
// página. connect-src sólo en producción porque en local rompería el websocket de recarga.
const politica = [
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(supabase && process.env.NODE_ENV === 'production' ? [`connect-src 'self' https://${supabase} wss://${supabase} ${meta}`] : []),
].join('; ');

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Audios grabados en el panel: la nota de voz más larga (3 min) pesa ~3 MB.
  experimental: { serverActions: { bodySizeLimit: '9mb' } },
  productionBrowserSourceMaps: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // El link de los anuncios: public/ no sirve index.html solo.
  async rewrites() {
    return { beforeFiles: [{ source: "/anuncio", destination: "/anuncio/index.html" }], afterFiles: [], fallback: [] };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: politica },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
