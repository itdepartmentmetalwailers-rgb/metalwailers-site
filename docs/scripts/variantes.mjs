// Pasa los renders de Blender (`../renders/salida/<slug>-<formato>.png`) a los tamaños que pide `componentes/imagen.tsx`
// y arma las imágenes para compartir (`public/og`). Uso: node scripts/variantes.mjs [slug | slug-formato ...]
import { mkdirSync, readdirSync } from 'node:fs';
import sharp from 'sharp';

const ORIGEN = process.env.ORIGEN ?? '../renders/salida', ANCHOS = { '16x9': [960, 1600], '4x5': [400, 640, 896] };
const pedidos = process.argv.slice(2);
for (const d of ['public/renders', 'public/og']) mkdirSync(d, { recursive: true });
sharp.concurrency(2);

for (const archivo of readdirSync(ORIGEN).filter((x) => /-(16x9|4x5)\.png$/.test(x)).sort()) {
  const [, slug, formato] = archivo.match(/^(.+)-(16x9|4x5)\.png$/);
  if (pedidos.length && !pedidos.includes(slug) && !pedidos.includes(`${slug}-${formato}`)) continue;
  const ruta = `${ORIGEN}/${archivo}`; let peso = 0;
  for (const ancho of ANCHOS[formato]) {
    const base = sharp(ruta).resize({ width: ancho, height: Math.round(ancho * (formato === '16x9' ? 9 / 16 : 5 / 4)), fit: 'cover' }), salida = `public/renders/${slug}-${formato}-${ancho}`;
    peso += (await base.clone().avif({ quality: ancho > 1024 ? 50 : 55, effort: Number(process.env.ESFUERZO ?? 5) }).toFile(`${salida}.avif`)).size;
    await base.clone().webp({ quality: ancho > 1024 ? 76 : 80, effort: 5 }).toFile(`${salida}.webp`);
  }
  if (formato === '16x9') await sharp(ruta).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 82, mozjpeg: true }).toFile(`public/og/${slug}.jpg`);
  console.log(archivo, `${Math.round(peso / 1024)} KB en avif`);
}
