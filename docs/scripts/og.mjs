// La imagen que se ve al pegar el enlace en WhatsApp: la portada tal cual, sin encabezado ni botones. Con la web andando:
//   npm i --no-save playwright-core && node scripts/og.mjs
import sharp from 'sharp';

const { chromium } = await import(process.env.PW ?? 'playwright-core');
const nav = process.env.CDP ? await chromium.connectOverCDP(process.env.CDP) : await chromium.launch({ channel: 'chrome' });
const cx = await nav.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, reducedMotion: 'reduce' }), p = await cx.newPage();
await p.goto(process.env.BASE ?? 'http://localhost:3310', { waitUntil: 'load' });
await p.addStyleTag({ content: `header, aside, [class*=botones], nextjs-portal { display: none !important; }
  [data-portada] { min-height: 630px !important; } [data-portada] > div { padding-block: 0 !important; }
  [data-portada] h1 { font-size: 65px !important; } [data-portada] p { max-width: 31ch !important; font-size: 25px !important; margin-top: 28px !important; }` });
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
const r = await sharp(await p.screenshot()).resize(1200, 630).jpeg({ quality: 86, mozjpeg: true }).toFile(process.env.SAL ?? 'public/og/inicio.jpg');
console.log('og/inicio.jpg', `${Math.round(r.size / 1024)} KB`);
await cx.close();
process.exit(0);
