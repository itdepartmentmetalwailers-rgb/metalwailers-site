import { describe, expect, it } from 'vitest';
import datos from '@/contenido/pistas.json';
import { PROCESOS } from '@/contenido/recorrido';
import type { Pista } from './plato';
import { CLAVES_RECORRIDO, PASOS, puntoEn, type ClavePaso } from './recorrido';

const pistas = datos as unknown as Record<ClavePaso, Pista>;

describe('el recorrido de la pieza', () => {
  it('cada proceso arranca y termina donde dice, sin ir para atrás', () => {
    for (const { clave } of PROCESOS) {
      const { desde, hasta, dura } = PASOS[clave], puntos = Array.from({ length: 40 }, (_, i) => puntoEn(clave, (i / 39) * dura));
      expect(puntos[0]).toBeCloseTo(desde); expect(puntos.at(-1)).toBeCloseTo(hasta);
      expect(puntoEn(clave, dura * 3)).toBeCloseTo(hasta);
      expect([...puntos].sort((a, b) => a - b)).toEqual(puntos);
    }
  });

  it('la cámara tiene una clave al principio y al final de cada proceso', () => {
    const claves = CLAVES_RECORRIDO.map((c) => c.t);
    for (const { clave } of PROCESOS) expect(claves).toEqual(expect.arrayContaining([PASOS[clave].desde, PASOS[clave].hasta]));
  });

  // Si falla: cambió la duración de un proceso y falta volver a filmar (`scripts/filmar.mjs` y `scripts/entregar.mjs`).
  it('la pista de sonido dura lo mismo que el proceso', () => {
    for (const { clave } of PROCESOS) { const p = pistas[clave]; expect(p.estado.length * p.cada).toBeCloseTo(PASOS[clave].dura, 1); }
  });
});
