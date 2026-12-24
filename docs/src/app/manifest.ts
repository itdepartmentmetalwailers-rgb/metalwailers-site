import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Metalwailers', short_name: 'Metalwailers', description: 'Piezas y estructuras de metal a medida en El Talar, Tigre.', lang: 'es-AR', start_url: '/', display: 'browser', background_color: '#0e0e10', theme_color: '#0e0e10',
    icons: [{ src: '/icono-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icono-512.png', sizes: '512x512', type: 'image/png' }],
  };
}
