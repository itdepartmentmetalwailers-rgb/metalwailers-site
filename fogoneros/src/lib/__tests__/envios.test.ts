import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buscarLocalidad, estimar, kiloQueSeCobra, kmDesdeBenavidez, mostradorAndreani, textoCliente, type EnvioReal, type Localidad } from '@/lib/envios/calculo';

const todas = (JSON.parse(readFileSync('public/localidades.json', 'utf8')) as [string, string, string, number, number][]).map(([nombre, partido, provincia, lat, lon]): Localidad => ({ nombre, partido, provincia, lat, lon }));
const buscar = (q: string) => buscarLocalidad(q, todas)[0];
const real = (l: Localidad, monto: number, mas: Partial<EnvioReal> = {}): EnvioReal => ({ id: `${l.nombre}${monto}`, localidad: l.nombre, provincia: l.provincia, km: kmDesdeBenavidez(l), medida: 'p80', via: 'propio', monto, fecha: '2026-12-10', ...mas });

describe('tarifa de Andreani', () => {
  // Cotizado a mano en andreani.com el 21/12/2026, desde el 1621 y a domicilio.
  it.each([
    ['La Plata', 'p80', 78_525],
    ['Rosario', 'p80', 120_737],
    ['Mar del Plata', 'p80', 120_737],
    ['Mendoza', 'p80', 148_698],
    ['Corrientes', 'p80', 148_698],
    ['Viedma', 'p80', 148_698],
    ['Salta', 'p80', 181_280],
    ['Ushuaia', 'p80', 181_280],
  ] as const)('%s cae en su escalón', (lugar, medida, precio) => {
    expect(Math.abs(mostradorAndreani(medida, kmDesdeBenavidez(buscar(lugar))) / precio - 1)).toBeLessThan(0.02);
  });

  it('el volumen manda sobre los kilos', () => {
    expect(kiloQueSeCobra('p80')).toBeCloseTo(89.6);
    expect(kiloQueSeCobra('campero100')).toBeCloseTo(327.6);
    expect(mostradorAndreani('p120', 612)).toBeGreaterThan(mostradorAndreani('p60', 612));
  });
});

describe('estimar', () => {
  const pilar = buscar('Pilar');
  it('cerca lo lleva Gustavo y lejos va por Andreani', () => {
    expect(estimar('p80', pilar, []).via).toBe('propio');
    expect(estimar('p80', buscar('Cordoba'), []).via).toBe('andreani');
  });
  it('si ya se cobró un envío ahí, manda ese precio', () => {
    expect(estimar('p80', pilar, [real(pilar, 50_000), real(pilar, 60_000, { fecha: '2026-12-20' })]).monto).toBe(60_000);
  });
  it('aprende de los parecidos sin irse detrás de uno raro', () => {
    const sin = estimar('p80', pilar, []).monto;
    const caros = ['San Miguel', 'Moreno', 'Tigre'].map((n) => real(buscar(n), 160_000));
    const con = estimar('p80', pilar, caros).monto;
    expect(con).toBeGreaterThan(sin);
    expect(con).toBeLessThan(160_000);
  });
  it('por Andreani nunca pasa el precio de mostrador', () => {
    const cba = buscar('Cordoba');
    const caros = ['Rosario', 'Mendoza', 'Salta'].map((n) => real(buscar(n), 900_000, { via: 'andreani' }));
    const e = estimar('p80', cba, caros);
    expect(e.monto).toBeLessThanOrEqual(e.mostrador);
  });
  it('siempre redondo a 5.000 y dentro del rango', () => {
    for (const l of todas.filter((_, i) => i % 97 === 0)) {
      const e = estimar('carreton120', l, []);
      expect(e.monto % 5_000).toBe(0);
      expect(e.desde).toBeLessThanOrEqual(e.monto);
      expect(e.hasta).toBeGreaterThanOrEqual(e.monto);
    }
  });
});

describe('buscarLocalidad', () => {
  it('entiende los lugares como los nombra la gente', () => {
    expect(buscar('capital')?.nombre).toBe('Ciudad de Buenos Aires');
    expect(buscar('CABA')?.provincia).toBe('CABA');
    expect(buscar('la boca')?.nombre).toBe('Boca');
    expect(buscar('bariloche')?.provincia).toBe('Río Negro');
    expect(buscar('san martin')?.partido).toBe('General San Martín');
    for (const q of ['nordelta', 'parque leloir', 'mar de las pampas']) expect(buscar(q)?.provincia).toBe('Buenos Aires');
  });

  it('ignora tildes y pone primero la que más se usa', () => {
    expect(buscar('cordoba')).toMatchObject({ nombre: 'Córdoba', provincia: 'Córdoba' });
    expect(buscar('moron')).toMatchObject({ partido: 'Morón' });
    expect(buscar('ituz')).toMatchObject({ nombre: 'Ituzaingó', provincia: 'Buenos Aires' });
    expect(buscar('bariloche')?.nombre).toContain('Bariloche');
  });
  it('acepta localidad y provincia juntas', () => {
    expect(buscar('mercedes corrientes')).toMatchObject({ nombre: 'Mercedes', provincia: 'Corrientes' });
  });
  it('no busca con una letra ni inventa', () => {
    expect(buscarLocalidad('a', todas)).toEqual([]);
    expect(buscarLocalidad('zzzz', todas)).toEqual([]);
  });
});

it('el texto para el cliente dice que es aproximado y no lleva punto final', () => {
  const l = buscar('Rosario');
  const e = estimar('p100', l, []);
  const t = textoCliente('p100', l, e, true);
  expect(t).toContain('alrededor de');
  expect(t).toContain((e.monto / 2).toLocaleString('es-AR'));
  expect(t.endsWith('.')).toBe(false);
});
