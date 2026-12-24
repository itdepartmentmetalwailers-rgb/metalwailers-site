import type { ClavePaso } from '@/cine/recorrido';

type Proceso = { clave: ClavePaso; nombre: string; linea: string; alt: string };

export const PROCESOS: Proceso[] = [
  { clave: 'corte', nombre: 'Corte', linea: 'Láser CNC, plasma CNC y guillotina.', alt: 'El láser corta el contorno de la pieza en la chapa.' },
  { clave: 'punzonado', nombre: 'Punzonado', linea: 'CNC y balancinado para lo que se repite.', alt: 'El punzón abre una grilla de agujeros en la chapa.' },
  { clave: 'plegado', nombre: 'Plegado', linea: 'Plegadoras CNC, pliegue por pliegue.', alt: 'La plegadora dobla la chapa perforada.' },
  { clave: 'cilindrado', nombre: 'Curvado', linea: 'Chapa, tubos y perfiles toman su radio.', alt: 'Los rodillos curvan una planchuela hasta cerrar un aro.' },
  { clave: 'soldadura', nombre: 'Soldadura', linea: 'MIG, TIG y por punto.', alt: 'La torcha suelda el aro a la pieza.' },
  { clave: 'pintura', nombre: 'Pintura a horno', linea: 'Elegí el color.', alt: 'La pieza terminada, pintada en óxido.' },
];
export const PINTURA = PROCESOS.length - 1;
