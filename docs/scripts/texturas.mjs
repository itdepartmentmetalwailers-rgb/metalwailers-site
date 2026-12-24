// Genera los cepillados que usa el CSS. Las rayas se desenfocan dando la vuelta al borde, así el mosaico no tiene costura.
import sharp from 'sharp';

const azar = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function rayas(n, radios, semilla) {
  const r = azar(semilla), suma = new Float32Array(n * n);
  for (const [radio, peso] of radios) {
    let f = Float32Array.from({ length: n * n }, () => r() - 0.5);
    for (let v = 0; v < 2; v++) {
      const g = new Float32Array(n * n);
      for (let y = 0; y < n; y++) {
        let a = 0;
        for (let x = -radio; x <= radio; x++) a += f[y * n + ((x + n * 8) % n)];
        for (let x = 0; x < n; x++) { g[y * n + x] = a / (radio * 2 + 1); a += f[y * n + ((x + radio + 1) % n)] - f[y * n + ((x - radio + n * 8) % n)]; }
      }
      f = g;
    }
    let m = 0; for (const x of f) m += x * x; m = Math.sqrt(m / f.length);
    for (let i = 0; i < f.length; i++) suma[i] += (f[i] / m) * peso;
  }
  return suma;
}

{
  const n = 512, s = rayas(n, [[90, 0.7], [22, 0.5]], 7), d = Buffer.alloc(n * n * 4);
  for (let i = 0; i < s.length; i++) { const c = s[i] > 0 ? 255 : 20; d.set([c, c, c, Math.min(12, Math.abs(s[i]) * 3.2)], i * 4); }
  await sharp(d, { raw: { width: n, height: n, channels: 4 } }).webp({ quality: 40, alphaQuality: 80, effort: 6 }).toFile('public/texturas/cepillado.webp');
}
{
  const n = 720, s = rayas(n, [[160, 0.8], [40, 0.45], [8, 0.2]], 21), d = Buffer.alloc(n * n * 3);
  for (let i = 0; i < s.length; i++) { const v = Math.max(0, Math.min(255, 134 + s[i] * 26)); d.set([v * 0.97, v, v * 1.045].map((x) => Math.min(255, x)), i * 3); }
  await sharp(d, { raw: { width: n, height: n, channels: 3 } }).webp({ quality: 52, effort: 6 }).toFile('public/texturas/acero.webp');
}
