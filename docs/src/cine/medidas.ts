import datos from './logo.json';

export type P = [number, number];

// Una unidad = 10 cm. La definición de la pieza está en renders/PIEZA.md y la comparten los renders de Blender.
export const T = 0.045;
export const A = 2.3;
export const B = 2.6;
export const ALA = 2.2;
export const B_ALA = 2.45;
export const R_INT = 0.1;
export const L_PLIEGUE = ((R_INT + T / 2) * Math.PI) / 2;
export const R_ARO = 2;
export const H_ARO = 0.7;
export const T_ARO = 0.05;
export const R_AGUJERO = 0.12;
export const FILAS = 12;
export const COLUMNAS = 4;

export const agujeroEn = (fila: number, col: number): P => [0.4 + (fila % 2) * 0.2 + col * 0.4, 1.98 - fila * 0.36];

const ESC = R_ARO / datos.radioCirculo;
const aHoja = (q: number[]): P => [(q[0] - datos.centro[0]) * ESC, (datos.centro[1] - q[1]) * ESC];

export const LOGO_M: P[] = datos.M.map(aHoja);
export const LOGO_W: P[] = datos.W.map(aHoja);
export const PALABRA = datos.palabra;
export const CAJA_PALABRA = { svg: [172, 272, 220, 23] as const, hoja: [...aHoja([172, 295]), 220 * ESC, 23 * ESC] as const };

const X1 = A + L_PLIEGUE;
const X2 = X1 + ALA;

export const FRENTE: P[] = [
  [-A + 0.12, B], [A - 0.12, B], [A, B - 0.12], [A, B_ALA], [A, -B_ALA], [A, -B + 0.12],
  [A - 0.12, -B], [-A + 0.12, -B], [-A, -B + 0.12], [-A, -B_ALA], [-A, B_ALA], [-A, B - 0.12],
];

export const DESARROLLO: P[] = [
  [-A + 0.12, B], [A - 0.12, B], [A, B - 0.12], [A, B_ALA], [X2 - 0.25, B_ALA], [X2, B_ALA - 0.25],
  [X2, -B_ALA + 0.25], [X2 - 0.25, -B_ALA], [A, -B_ALA], [A, -B + 0.12], [A - 0.12, -B],
  [-A + 0.12, -B], [-A, -B + 0.12], [-A, -B_ALA], [-X2 + 0.25, -B_ALA], [-X2, -B_ALA + 0.25],
  [-X2, B_ALA - 0.25], [-X2 + 0.25, B_ALA], [-A, B_ALA], [-A, B - 0.12],
];

export const HOJA = { x: 15, y: 10 };
export const CAJA_CORTE = [-5.2, -3, 10.4, 6] as const;

export const TOMAS = [
  { clave: 'corte', desde: 0.62, hasta: 1.62 },
  { clave: 'punzonado', desde: 1.72, hasta: 2.72 },
  { clave: 'plegado', desde: 2.84, hasta: 4.04 },
  { clave: 'cilindrado', desde: 4.16, hasta: 5.16 },
  { clave: 'soldadura', desde: 5.28, hasta: 6.28 },
  { clave: 'pintura', desde: 6.4, hasta: 7.4 },
  { clave: 'final', desde: 7.52, hasta: 8.3 },
] as const;

export type ClaveToma = (typeof TOMAS)[number]['clave'];
export const LARGO = 8.3;
export const PASO = 13;

export const acotar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const tramo = (t: number, a: number, b: number) => acotar((t - a) / (b - a));
export const suave = (x: number) => x * x * (3 - 2 * x);
export const masSuave = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
export const salida = (x: number) => 1 - (1 - x) ** 3;
export const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
