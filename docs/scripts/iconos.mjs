// Íconos de la pestaña y del celular a partir del mismo trazo del logo que usa la escena 3D.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const { M, W } = JSON.parse(readFileSync('src/cine/logo.json', 'utf8'));
const p = (c) => c.map((q) => q.join(',')).join(' ');
// `aire`: margen alrededor del isotipo, que mide 220 x 319.
const svg = (aire, fondo = true) => { const l = 319 * (1 + aire); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${282 - l / 2} ${283.5 - l / 2} ${l} ${l}">${fondo ? `<rect x="${282 - l / 2}" y="${283.5 - l / 2}" width="${l}" height="${l}" fill="#0e0e10"/>` : ''}<g fill="#f6f4ef"><polygon points="${p(M)}"/><polygon points="${p(W)}"/></g></svg>`; };
const png = (lado, aire) => sharp(Buffer.from(svg(aire)), { density: 300 }).resize(lado, lado).png({ compressionLevel: 9 });

writeFileSync('src/app/icon.svg', svg(0.24));
await Promise.all([png(180, 0.7).toFile('src/app/apple-icon.png'), png(192, 0.7).toFile('public/icono-192.png'), png(512, 0.7).toFile('public/icono-512.png')]);
const caras = await Promise.all([16, 32, 48].map((n) => png(n, 0.2).toBuffer()));
const cabeza = Buffer.alloc(6 + 16 * caras.length); cabeza.writeUInt16LE(1, 2); cabeza.writeUInt16LE(caras.length, 4);
let desde = cabeza.length;
caras.forEach((c, i) => { const o = 6 + i * 16, n = [16, 32, 48][i]; cabeza[o] = n; cabeza[o + 1] = n; cabeza.writeUInt16LE(1, o + 4); cabeza.writeUInt16LE(32, o + 6); cabeza.writeUInt32LE(c.length, o + 8); cabeza.writeUInt32LE(desde, o + 12); desde += c.length; });
writeFileSync('src/app/favicon.ico', Buffer.concat([cabeza, ...caras]));
