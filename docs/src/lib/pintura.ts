import { useSyncExternalStore } from 'react';
import { COLORES } from './datos';

// El color que se elige en el recorrido lo hereda la serie de más abajo: es la misma pieza.
let hex = COLORES[0].hex;
const oyentes = new Set<() => void>();
const suscribir = (o: () => void) => { oyentes.add(o); return () => { oyentes.delete(o); }; };

export const pintura = { color: () => hex, elegir: (nuevo: string) => { if (nuevo !== hex) { hex = nuevo; oyentes.forEach((o) => o()); } }, suscribir };
export const useColor = () => useSyncExternalStore(suscribir, pintura.color, () => COLORES[0].hex);
