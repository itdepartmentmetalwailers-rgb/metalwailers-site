import type { Clave } from './camara';
import { A, L_PLIEGUE, PASO, acotar, masSuave, mezcla, suave, tramo } from './medidas';

export const CLAVES: Clave[] = [
  { t: 0, obj: [0, 0, 0.05], az: 13, el: 57, alto: 4.5, ancho: 3.1, mAncho: 3.6, fov: 30, d: [0.3, 0.05], m: [0, 0.245] },
  { t: 0.14, obj: [0, 0, 0.05], az: 13, el: 57, alto: 4.5, ancho: 3.1, mAncho: 3.6, fov: 30, d: [0.3, 0.05], m: [0, 0.245] },
  { t: 0.78, obj: [0, 0, 0], az: -15, el: 50, alto: 8, ancho: 12.6, mAncho: 6.6, fov: 30, d: [0.09, 0.05], m: [0, 0.14] },
  { t: 1.26, obj: [0, 0, 0], az: -7, el: 45, alto: 8, ancho: 12.4, mAncho: 7.4, fov: 30, d: [0.09, 0.05], m: [0, 0.14] },
  { t: 1.54, obj: [0, 0.4, 0], az: 3, el: 33, alto: 7, ancho: 12, mAncho: 10, fov: 30, d: [0.09, 0.04], m: [0, 0.14] },
  { t: 1.88, obj: [3.1, 0.05, 0.75], az: -27, el: 27, alto: 3.9, ancho: 5.4, fov: 30, d: [0.13, 0.03], m: [0, 0.12] },
  { t: 2.5, obj: [3.1, 0, 0.75], az: -20, el: 24, alto: 3.8, ancho: 5.2, fov: 30, d: [0.13, 0.03], m: [0, 0.12] },
  { t: 2.76, obj: [0, 1.4, 1.5], az: 3, el: 5, alto: 9.4, ancho: 14, fov: 30, d: [0.05, 0.02], m: [0, 0.12] },
  { t: 3.03, obj: [-0.4, 0.9, 0], az: 24, el: 17, alto: 6.4, ancho: 8.4, fov: 30, d: [0.12, 0.02], m: [0, 0.13] },
  { t: 3.4, obj: [-1.1, 1.9, 0], az: 22, el: 15, alto: 8.6, ancho: 9.4, fov: 30, d: [0.11, 0.02], m: [0, 0.13] },
  { t: 3.62, obj: [0.6, 1.1, 0], az: 20, el: 15, alto: 7.4, ancho: 9, fov: 30, d: [0.1, 0.02], m: [0, 0.13] },
  { t: 3.96, obj: [1.2, 1.9, 0], az: 17, el: 14, alto: 8.6, ancho: 9.4, fov: 30, d: [0.1, 0.02], m: [0, 0.13] },
  { t: 4.3, obj: [0.6, 1.45, 0], az: 29, el: 16, alto: 6.6, ancho: 6.6, fov: 30, d: [0.12, 0.02], m: [0, 0.13] },
  { t: 5, obj: [0, 1.5, 0], az: 9, el: 12, alto: 6.4, ancho: 6.2, fov: 30, d: [0.12, 0.02], m: [0, 0.13] },
  { t: 5.36, obj: [0.75, 1, 1.25], az: 14, el: 33, alto: 2.9, ancho: 3.4, fov: 30, d: [0.12, 0.02], m: [0, 0.12] },
  { t: 6.16, obj: [0.5, 1, 1], az: 6, el: 30, alto: 3.6, ancho: 4.2, fov: 30, d: [0.12, 0.02], m: [0, 0.12] },
  { t: 6.54, obj: [0, 1.25, 0], az: 0, el: 7, alto: 7.5, ancho: 6.6, fov: 28, d: [0.135, 0], m: [0, 0.13] },
  { t: 7.36, obj: [0, 1.25, 0], az: 0, el: 7, alto: 7.3, ancho: 6.5, fov: 28, d: [0.135, 0], m: [0, 0.13] },
  { t: 7.72, obj: [0, 1.05, 0], az: 0, el: 8, alto: 7.4, ancho: 6.7, fov: 28, d: [0.19, -0.02], m: [0, 0.14] },
  { t: 8.3, obj: [0, 1.05, 0], az: 0, el: 8, alto: 7.4, ancho: 6.7, fov: 28, d: [0.19, -0.02], m: [0, 0.14] },
];

const VIAJES = [[1.5, 1.84], [2.6, 2.98], [4, 4.28], [5.02, 5.32], [6.2, 6.5]] as const;
export const carroEn = (T: number) => VIAJES.reduce((x, [a, b]) => x + PASO * masSuave(tramo(T, a, b)), 0);

const MEDIO = A + L_PLIEGUE / 2;
const MATRIZ = 0.28;
const ANGULO = Math.PI / 2;

export function plegadoEn(T: number) {
  const der = ANGULO * suave(tramo(T, 3.05, 3.42)), izq = ANGULO * suave(tramo(T, 3.6, 3.96));
  const suelta1 = suave(tramo(T, 3.42, 3.48)), suelta2 = suave(tramo(T, 3.96, 4.02));
  const segundo = T >= 3.51;
  const activo = segundo ? izq : der, suelta = segundo ? suelta2 : suelta1, lado = segundo ? -1 : 1;
  const medio = activo / 2, r = activo < 1e-4 ? 0 : L_PLIEGUE / activo;
  const pivoteX = activo < 1e-4 ? L_PLIEGUE / 2 : r * Math.sin(medio), pivoteZ = activo < 1e-4 ? 0 : -r * (1 - Math.cos(medio));
  const corre = suave(tramo(T, 3.46, 3.58)), entra = suave(tramo(T, 2.84, 3));
  const carga = 1 - suelta;
  return {
    der, izq, lado, giroZ: -lado * medio * carga, medio,
    x: segundo || corre > 0 ? mezcla(MEDIO, -(A + pivoteX), segundo ? Math.max(corre, 0.001) : corre) : mezcla(0, A + pivoteX, entra),
    z: pivoteZ * carga, hundido: -MATRIZ * Math.tan(medio) * carga, salto: 0.3 * Math.sin(Math.PI * corre),
    punzon: T < 3.05 ? mezcla(2.3, 0, suave(tramo(T, 2.98, 3.05))) : T < 3.51 ? 1.9 * suave(tramo(T, 3.42, 3.5)) : T < 3.61 ? 1.9 * (1 - suave(tramo(T, 3.53, 3.6))) : 2.6 * suave(tramo(T, 3.96, 4.04)),
  };
}

// La pieza gira sobre el posicionador y la antorcha queda quieta frente a la cámara.
export const FRENTE_ANTORCHA = (-58 * Math.PI) / 180;
export const soldadoEn = (T: number) => tramo(T, 5.4, 6.14);

export function luzEn(T: number) {
  const p = (a: number, b: number) => suave(tramo(T, a, b));
  const soldar = p(5.24, 5.38) * (1 - p(6.16, 6.4)), horno = p(6.94, 7.08) * (1 - p(7.2, 7.36)), claro = p(7.5, 7.56);
  const base = mezcla(mezcla(0.3, 0.7, p(0.3, 0.9)), 2, p(1.36, 1.8));
  return { ambiente: base * (1 - 0.84 * soldar) * (1 - 0.5 * horno), soldar, horno, claro };
}

export const veloEn = (T: number) => acotar(suave(tramo(T, 7.4, 7.52)) - suave(tramo(T, 7.58, 7.76)));
