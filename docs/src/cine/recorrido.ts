import type { Clave } from './camara';
import { acotar, mezcla, suave, type ClaveToma } from './medidas';

export type ClavePaso = Exclude<ClaveToma, 'final'>;

// Cada momento va de un punto a otro de la escena en estos segundos, una sola vez, y se queda en el último cuadro. Lo usan la escena en
// vivo de la compu y la filmadora de los videos: si cambia acá, hay que volver a filmar (`scripts/filmar.mjs`).
export const PASOS: Record<ClavePaso, { desde: number; hasta: number; dura: number }> = {
  corte: { desde: 0.7, hasta: 1.5, dura: 3.6 },
  punzonado: { desde: 1.86, hasta: 2.56, dura: 3.2 },
  plegado: { desde: 2.97, hasta: 4, dura: 3.6 },
  cilindrado: { desde: 4.28, hasta: 5, dura: 3.2 },
  soldadura: { desde: 5.34, hasta: 6.2, dura: 3.6 },
  pintura: { desde: 6.5, hasta: 8.1, dura: 3.8 },
};
// Llega andando y frena del todo: el último cuadro queda quieto y nítido.
const andar = (k: number) => suave(k) + 0.4 * k * (1 - k) ** 2;
export const puntoEn = (paso: ClavePaso, segundos: number) => { const { desde, hasta, dura } = PASOS[paso]; return mezcla(desde, hasta, andar(acotar(segundos / dura))); };

const centrada = (c: Omit<Clave, 'd' | 'm' | 'fov'> & { fov?: number }): Clave => ({ fov: 30, ...c, d: [0, 0], m: [0, 0] });
// Las mismas tomas de `guion.ts`, encuadradas al centro: acá no hay texto encima.
export const CLAVES_RECORRIDO: Clave[] = [
  centrada({ t: 0.7, obj: [0, 0, 0], az: -15, el: 50, alto: 7.4, ancho: 11.6, mAncho: 7.4 }),
  centrada({ t: 1.26, obj: [0, 0, 0], az: -7, el: 45, alto: 7.4, ancho: 11.6, mAncho: 9 }),
  centrada({ t: 1.5, obj: [0, 0.4, 0], az: 3, el: 34, alto: 7, ancho: 11, mAncho: 11 }),
  centrada({ t: 1.86, obj: [2.6, 0.05, 0.4], az: -27, el: 27, alto: 5, ancho: 6.6, mAncho: 6 }),
  centrada({ t: 2.56, obj: [2.6, 0, 0.4], az: -20, el: 24, alto: 5, ancho: 6.6, mAncho: 6 }),
  centrada({ t: 2.97, obj: [-0.4, 0.9, 0], az: 24, el: 17, alto: 6.4, ancho: 9, mAncho: 8.4 }),
  centrada({ t: 3.42, obj: [-0.9, 1.7, 0], az: 22, el: 15, alto: 7.6, ancho: 9.4, mAncho: 8.6 }),
  centrada({ t: 3.62, obj: [0.4, 1.2, 0], az: 20, el: 15, alto: 7.2, ancho: 9.2, mAncho: 8.6 }),
  centrada({ t: 4, obj: [0.8, 1.7, 0], az: 17, el: 14, alto: 7.8, ancho: 9.4, mAncho: 8.6 }),
  centrada({ t: 4.28, obj: [0.4, 1.45, 0], az: 29, el: 16, alto: 6.6, ancho: 6.6 }),
  centrada({ t: 5, obj: [0, 1.5, 0], az: 9, el: 12, alto: 6.4, ancho: 6.2 }),
  centrada({ t: 5.34, obj: [0.5, 1, 1], az: 14, el: 33, alto: 3.6, ancho: 4.7 }),
  centrada({ t: 6.2, obj: [0.35, 1, 0.8], az: 6, el: 30, alto: 4.2, ancho: 5 }),
  centrada({ t: 6.5, obj: [0.6, 1.25, 0], az: 0, el: 7, alto: 7.2, ancho: 7.1, fov: 28 }),
  centrada({ t: 7.4, obj: [0.62, 1.25, 0], az: 0, el: 7, alto: 7, ancho: 7, fov: 28 }),
  centrada({ t: 7.6, obj: [0.66, 1.05, 0], az: 0, el: 8, alto: 7, ancho: 7, fov: 28 }),
  centrada({ t: 8.1, obj: [0.7, 1.05, 0], az: 0, el: 8, alto: 6.8, ancho: 6.9, fov: 28 }),
];

export const CLAVE_PORTADA = centrada({ t: 0, obj: [0, 0, 0.05], az: 13, el: 57, alto: 4.5, ancho: 3.1 });
