// Pasa los originales de `scripts/filmar.mjs` a lo que sirve la web: videos en tres formatos (cada navegador usa el mejor que entiende),
// imágenes en dos y la pista de sonido de cada proceso. Necesita ffmpeg con libsvtav1, libx265 y libx264.
//   node scripts/entregar.mjs [toma...]
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const SAL = process.env.SAL ?? 'maestros', CINE = 'public/cine', RECORRIDO = 'public/recorrido', pedidas = process.argv.slice(2);
const hay = readdirSync(SAL).filter((f) => /\.(mkv|png)$/.test(f) && (!pedidas.length || pedidas.some((p) => f.startsWith(p))));
[CINE, RECORRIDO].forEach((d) => mkdirSync(d, { recursive: true }));

const PROCESOS = ['corte', 'punzonado', 'plegado', 'cilindrado', 'soldadura', 'pintura'];
const COLOR = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv'];
const ffmpeg = async (...a) => { const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'inherit', 'inherit'] }); const [codigo] = await once(p, 'close'); if (codigo) throw new Error(`ffmpeg ${a.at(-1)}`); };
// Los formatos de video piden ancho y alto pares.
const PAR = 'crop=trunc(iw/2)*2:trunc(ih/2)*2';
const pesa = (f) => `${f.split('/').pop()} ${Math.round(statSync(f).size / 1024)} KB`;

// AVIF de 10 bits: con 8, los fondos casi negros se ven en escalones.
const avif = (desde, a, crf) => ffmpeg('-i', desde, '-frames:v', '1', '-vf', 'scale=out_color_matrix=bt709:out_range=limited:flags=lanczos+accurate_rnd,' + PAR, '-c:v', 'libsvtav1', '-preset', '6', '-crf', String(crf), '-pix_fmt', 'yuv420p10le', '-svtav1-params', 'avif=1:tune=0', ...COLOR, a);

const VIDEO = {
  av1: ['-c:v', 'libsvtav1', '-preset', '6', '-crf', '33', '-g', '999', '-pix_fmt', 'yuv420p10le', '-svtav1-params', 'tune=0:film-grain=7:film-grain-denoise=0'],
  hevc: ['-c:v', 'libx265', '-preset', 'medium', '-crf', '24', '-pix_fmt', 'yuv420p10le', '-tag:v', 'hvc1', '-x265-params', 'log-level=error:keyint=999:aq-mode=3'],
  h264: ['-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-g', '999', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-x264-params', 'aq-mode=3:aq-strength=1.1'],
};

for (const f of hay) {
  const [nombre, ext] = f.split('.'), desde = `${SAL}/${f}`, listos = [];
  if (ext === 'png') {
    const enCine = /^(encendida|apagada|destello|cierre)-/.test(nombre), a = `${enCine ? CINE : RECORRIDO}/${nombre.replace('pose-', '')}`;
    await avif(desde, `${a}.avif`, { encendida: 15, apagada: 21, destello: 26, cierre: 30 }[nombre.split('-')[0]] ?? 21); listos.push(`${a}.avif`);
    if (!/^(apagada|destello|cierre)-/.test(nombre)) { await sharp(desde).toColourspace('srgb').webp({ quality: 80, effort: 4 }).toFile(`${a}.webp`); listos.push(`${a}.webp`); }
  } else {
    const a = `${RECORRIDO}/${nombre}`;
    for (const [codec, op] of Object.entries(VIDEO)) { await ffmpeg('-i', desde, '-vf', PAR, ...op, ...COLOR, '-an', '-movflags', '+faststart', `${a}.${codec}.mp4`); listos.push(`${a}.${codec}.mp4`); }
  }
  console.log(listos.map(pesa).join(' · '));
}

const pistas = Object.fromEntries(PROCESOS.map((p) => [p, `${SAL}/${p}-4x5.json`]).filter(([, f]) => existsSync(f)).map(([p, f]) => [p, JSON.parse(readFileSync(f, 'utf8'))]));
if (Object.keys(pistas).length === PROCESOS.length) writeFileSync('src/contenido/pistas.json', `${JSON.stringify(pistas)}\n`);
