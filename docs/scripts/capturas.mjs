// Saca los pósters de `public/cine` del propio motor 3D. Con `npm run dev` andando:
//   npm i --no-save playwright-core && node scripts/capturas.mjs [nombre...]
// CDP=http://localhost:9333 reusa un Chrome abierto en vez de lanzar otro.
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const { chromium } = await import(process.env.PW ?? 'playwright-core');
const APAISADA = { w: 1600, h: 900 }, VERTICAL = { w: 430, h: 932 };
const CIERRE = { t: 0, obj: [0, 0, 0.1], az: -31, el: 21, alto: 3.5, ancho: 3.5, fov: 30, d: [0.2, 0.05], m: [0, 0.2] };
const TOMAS = Object.entries({ apaisada: APAISADA, vertical: VERTICAL }).flatMap(([f, tam]) => [
  { nombre: `inicio-${f}`, ...tam, t: 0, intro: true },
  { nombre: `portada-${f}`, ...tam, t: 0 },
  { nombre: `cierre-${f}`, ...tam, t: 0, clave: CIERRE },
]);

const pedidas = process.argv.slice(2), lista = pedidas.length ? TOMAS.filter((x) => pedidas.some((p) => x.nombre.startsWith(p))) : TOMAS;
const nav = process.env.CDP ? await chromium.connectOverCDP(process.env.CDP) : await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
mkdirSync('public/cine', { recursive: true });

await Promise.all([APAISADA, VERTICAL].map(async (tam) => {
  const suyas = lista.filter((x) => x.w === tam.w);
  if (!suyas.length) return;
  const cx = await nav.newContext({ viewport: { width: tam.w, height: tam.h }, deviceScaleFactor: 1 }), p = await cx.newPage();
  await p.goto(`http://localhost:3310/banco?dpr=2&intro=1&vivo=0`, { waitUntil: 'commit' });
  await p.waitForFunction(() => document.title === 'listo', null, { timeout: 90000 });
  for (const x of suyas) {
    const url = await p.evaluate(({ t, intro, clave }) => {
      const c = window.cine; c.clave = clave; c.grano = 0; c.pasoIntro = 1; c.tIntro = intro ? -2.6 : 99; c.congelar(t, intro ? 2.5 : 0.6);
      return document.querySelector('canvas').toDataURL('image/webp', 1);
    }, x);
    const img = Buffer.from(url.split(',')[1], 'base64');
    if (process.env.CRUDO) { writeFileSync(`${process.env.CRUDO}/${x.nombre}.webp`, img); console.log(x.nombre); continue; }
    const r = await sharp(img).avif({ quality: 52, effort: 3, chromaSubsampling: '4:4:4' }).toFile(`public/cine/${x.nombre}.avif`);
    console.log(x.nombre, `${r.width}x${r.height}`, `${Math.round(r.size / 1024)} KB`);
  }
  await cx.close();
}));

// La imagen que se ve al pegar el enlace en WhatsApp: la portada tal cual, sin encabezado ni botones.
if (!pedidas.length || pedidas.includes('og')) {
  const cx = await nav.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, reducedMotion: 'reduce' }), p = await cx.newPage();
  await p.goto(process.env.BASE ?? 'http://localhost:3310', { waitUntil: 'load' });
  await p.addStyleTag({ content: `header, [class*=lugar], [class*=botones], nextjs-portal { display: none !important; }
    [class*=poster] { height: 630px !important; background-size: 1130px auto !important; background-position: 178px 50% !important; }
    [class*=poster]::after { display: block !important; background: linear-gradient(90deg, #0e0e10 14%, rgb(14 14 16 / .7) 34%, transparent 62%) !important; }
    [class*=portada] { justify-content: center !important; padding: 0 0 0 12px !important; }
    [class*=portada] h1 { font-size: 65px !important; } [class*=portada] p { max-width: 31ch !important; font-size: 25px !important; margin-top: 28px !important; }` });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  const r = await sharp(await p.screenshot()).resize(1200, 630).jpeg({ quality: 86, mozjpeg: true }).toFile('public/og/inicio.jpg');
  console.log('og/inicio.jpg', `${Math.round(r.size / 1024)} KB`);
  await cx.close();
}
process.exit(0);
