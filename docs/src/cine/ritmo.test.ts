import { expect, it } from 'vitest';
import { MINIMA, Ritmo, menosEscala } from './ritmo';

const cuantos = (dt: number) => { const r = new Ritmo(); for (let i = 1; i < 500; i++) { const m = r.sumar(dt); if (m !== null) return { i, m }; } return null; };

it('a 60 por segundo decide a los cincuenta cuadros', () => expect(cuantos(1 / 60)).toEqual({ i: 50, m: 1 / 60 }));
it('a 8 o a 3 por segundo no espera más de dos segundos', () => {
  expect(cuantos(1 / 8)).toEqual({ i: 16, m: 1 / 8 });
  expect(cuantos(1 / 3)!.i).toBeLessThanOrEqual(7);
});
it('volver de otra pestaña no cuenta como equipo lento', () => {
  const r = new Ritmo();
  expect(r.sumar(40)).toBeNull();
  for (let i = 1; i < 50; i++) expect(r.sumar(1 / 60)).toBeNull();
  expect(r.sumar(1 / 60)).toBeCloseTo(1 / 60);
});
it('al que va muy lento lo baja de una', () => {
  expect(menosEscala(1, 1 / 30)).toBeCloseTo(0.82);
  expect(menosEscala(1, 1 / 6)).toBe(MINIMA);
});
