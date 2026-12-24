import type { MetadataRoute } from 'next';
import { SERVICIOS } from '@/contenido/servicios';
import { SITIO } from '@/lib/datos';

const ACTUALIZADO = new Date('2026-12-23');

export default function sitemap(): MetadataRoute.Sitemap {
  const paginas = [['', 1], ['/servicios', 0.9], ['/contacto', 0.8], ['/sobre-nosotros', 0.8], ...SERVICIOS.map((x) => [`/servicios/${x.slug}`, 0.8]), ['/privacidad', 0.2]] as [string, number][];
  return paginas.map(([ruta, priority]) => ({ url: `${SITIO}${ruta}`, lastModified: ACTUALIZADO, changeFrequency: 'monthly', priority }));
}
