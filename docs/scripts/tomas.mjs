import { ENCUADRE } from '../src/cine/encuadre.ts';
import { COLORES } from '../src/lib/datos.ts';

// Qué se filma. `cuadro` es el tamaño en píxeles de la página y `porPx` cuántos de video hay en cada uno.
export const FPS = 30;
const CUATRO_QUINTOS = { w: 320, h: 400, porPx: 2.7 }, ANCHA = { w: 880, h: 550, porPx: 1.5 };
const DURA = { corte: 3.6, punzonado: 3.2, plegado: 3.6, cilindrado: 3.2, soldadura: 3.6, pintura: 3.8 };

const CIERRE = { t: 0, obj: [0, 0, 0.1], az: -31, el: 21, alto: 3.5, ancho: 3.5, fov: 30, d: [0.2, 0.05], m: [0, 0.2] };
// El logo de la portada con la luz plena, apagada y pasada: la página las funde una sobre otra.
const portada = (forma, porPx) => {
  const { w, h, ...logo } = ENCUADRE[forma], base = { cuadro: { w, h, porPx }, portada: logo, dura: 0 };
  return { [`encendida-${forma}`]: { ...base, prendida: 1 }, [`apagada-${forma}`]: { ...base, prendida: 0.05 }, [`destello-${forma}`]: { ...base, prendida: 2.1 } };
};
const FORMATOS = { '4x5': CUATRO_QUINTOS, '16x10': ANCHA };
// La foto de cada proceso para cuando no corre su video: en plena acción. La de pintura es la pieza terminada, una por color.
const POSE = { corte: 1.7, punzonado: 1.7, plegado: 2.4, cilindrado: 1.7, soldadura: 1.8, pintura: DURA.pintura };
const fotos = Object.entries(FORMATOS).flatMap(([f, cuadro]) => [
  ...Object.entries(POSE).map(([paso, foto]) => [`pose-${paso}-${f}`, { cuadro, paso, foto, dura: DURA[paso], quieta: true }]),
  ...COLORES.slice(1).map(({ slug, hex }) => [`pose-pintura-${slug}-${f}`, { cuadro, paso: 'pintura', color: hex, foto: POSE.pintura, dura: DURA.pintura, quieta: true }]),
]);

export const TOMAS = {
  ...portada('vertical', 3), ...portada('apaisada', 1.45),
  // La foto del cierre de cada página.
  'cierre-vertical': { cuadro: { w: 430, h: 932, porPx: 2 }, fija: CIERRE, dura: 0 },
  'cierre-apaisada': { cuadro: { w: 1600, h: 900, porPx: 1.4 }, fija: CIERRE, dura: 0 },
  ...Object.fromEntries(Object.entries(FORMATOS).flatMap(([f, cuadro]) => Object.entries(DURA).map(([paso, dura]) => [`${paso}-${f}`, { cuadro, paso, dura }]))),
  ...Object.fromEntries(fotos),
};
