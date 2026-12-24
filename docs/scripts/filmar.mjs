// Filma los videos y las imágenes de la portada, del recorrido y del cierre con el propio motor 3D. Necesita ffmpeg y Chrome (`rolldown` viene con vitest):
//   node scripts/filmar.mjs [toma...]       deja los originales en `maestros/`
//   node scripts/entregar.mjs [toma...]     los pasa a los formatos de la web
// FOTOS=0,1.8 saca sólo esos segundos en PNG. CDP=http://localhost:9333 usa un Chrome ya abierto con ese puerto.
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { rolldown } from 'rolldown';
import sharp from 'sharp';
import { FPS, TOMAS } from './tomas.mjs';

const { SAL = 'maestros', INSTANTES = '8', ACHICA = '1', CDP, CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' } = process.env, FOTOS = process.env.FOTOS?.split(',').map(Number);
const pedidas = process.argv.slice(2);
const lista = Object.entries(TOMAS).filter(([n]) => !pedidas.length || pedidas.some((p) => n.startsWith(p))).map(([nombre, t]) => {
  const total = Math.round(t.dura * FPS) || 1, fotos = t.foto ? [t.foto] : !t.dura ? [0] : FOTOS;
  return { nombre, toma: { ...t, cuadro: { ...t.cuadro, porPx: t.cuadro.porPx * Number(ACHICA) } }, cuadros: fotos ? fotos.map((s) => Math.min(total - 1, Math.round(s * FPS))) : Array.from({ length: total }, (_, n) => n), fotos: fotos?.map((s) => (t.dura && !t.foto ? `${nombre}-${s}` : nombre)) };
});
mkdirSync(SAL, { recursive: true });

const armado = await rolldown({ input: 'src/cine/plato.ts', platform: 'browser', logLevel: 'silent' });
const motor = (await armado.generate({ format: 'iife', name: 'Motor' })).output[0].code;
// La página se maneja sola y le entrega cada cuadro a este script por HTTP: a través de Playwright, cada uno tardaba un minuto.
// `Math.random` sale siempre igual: si se vuelve a filmar una sola toma, las demás siguen calzando.
const pagina = `<!doctype html><title>filmando</title><canvas></canvas><script>
{ let s = 7; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const dar = (ruta, body = '') => fetch(ruta, { method: 'POST', body });
onerror = (m) => dar('error', String(m)); onunhandledrejection = (e) => dar('error', String(e.reason?.stack ?? e.reason));
</script><script src="motor.js"></script><script>(async () => {
  const plato = await Motor.montar(document.querySelector('canvas')); plato.instantes = ${Number(INSTANTES)};
  for (const { nombre, toma, cuadros } of ${JSON.stringify(lista)}) {
    const rodar = plato.toma(toma, ${FPS}), { w, h } = plato.medidas;
    await dar('empieza', JSON.stringify({ nombre, w, h }));
    for (const n of cuadros) await dar('cuadro', rodar(n));
    await dar('corten', JSON.stringify(plato.pista));
  }
  await dar('fin');
})()</script>`;

let toma, w, h, foto, ff, t0;
const hacer = {
  empieza(cuerpo) {
    const d = JSON.parse(cuerpo); ({ w, h } = d); toma = lista.find((x) => x.nombre === d.nombre); foto = 0; t0 = Date.now();
    ff = toma.fotos ? null : spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-s', `${w}x${h}`, '-r', String(FPS), '-i', 'pipe:0',
      '-vf', 'scale=in_range=full:out_range=limited:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '3', '-pix_fmt', 'yuv444p10le',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv', `${SAL}/${toma.nombre}.mkv`], { stdio: ['pipe', 'inherit', 'inherit'] });
  },
  async cuadro(crudo) {
    if (ff) { if (!ff.stdin.write(crudo)) await once(ff.stdin, 'drain'); return; }
    await sharp(new Uint16Array(crudo.buffer.slice(crudo.byteOffset, crudo.byteOffset + crudo.length)), { raw: { width: w, height: h, channels: 3 } }).toColourspace('rgb16').png().toFile(`${SAL}/${toma.fotos[foto++]}.png`);
  },
  async corten(pista) {
    if (ff) { ff.stdin.end(); await once(ff, 'close'); writeFileSync(`${SAL}/${toma.nombre}.json`, String(pista)); }
    console.log(toma.nombre, `${w}x${h}`, `${toma.cuadros.length} cuadros`, `${((Date.now() - t0) / 1000).toFixed(1)} s`);
  },
  error(m) { console.log('error en la página:', String(m).slice(0, 600)); setTimeout(cerrar, 100, 1); },
  fin() { setTimeout(cerrar, 100, 0); },
};
// Escucha sólo en esta compu y todo cuelga de una clave por corrida: sin eso, cualquier página abierta en el navegador podría escribir acá.
const clave = randomUUID();
const servidor = createServer(async (q, r) => {
  const [, llave, que] = q.url.split('/');
  if (llave !== clave) return void r.writeHead(404).end();
  if (q.method === 'GET') { const js = que === 'motor.js'; return void r.writeHead(que === '' || js ? 200 : 404, { 'Content-Type': js ? 'text/javascript' : 'text/html; charset=utf-8' }).end(js ? motor : pagina); }
  const partes = []; for await (const x of q) partes.push(x);
  if (Object.hasOwn(hacer, que)) await hacer[que](Buffer.concat(partes));
  r.end();
}).listen(0, '127.0.0.1');
await once(servidor, 'listening');

const url = `http://127.0.0.1:${servidor.address().port}/${clave}/`;
let pestania, chrome;
if (CDP) pestania = await fetch(`${CDP}/json/new?${url}`, { method: 'PUT' }).then((x) => x.json());
else chrome = spawn(CHROME, ['--headless=new', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', `--user-data-dir=${mkdtempSync(`${tmpdir()}/filmar-`)}`, url], { stdio: 'ignore' });
async function cerrar(codigo) { if (pestania) await fetch(`${CDP}/json/close/${pestania.id}`).catch(() => {}); chrome?.kill(); process.exit(codigo); }
