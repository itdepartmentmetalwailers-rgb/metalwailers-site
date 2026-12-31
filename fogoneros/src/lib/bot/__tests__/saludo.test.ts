import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pulir } from '../pulir';
import { DESDE, enFecha, espera, HASTA, pausaAlAzar, queHacer, textoDelSaludo, type ParaSaludar } from '../saludo-regla';
import { crearDoble, type Doble } from './doble-supabase';

const h = vi.hoisted(() => ({ doble: null as unknown, enviar: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin: () => h.doble }));
vi.mock('@/lib/enviar', () => ({ enviarMediaDelBot: h.enviar }));

import { esperanSaludo, pasadaSaludo } from '../saludo';

const T0 = new Date(DESDE);
const mas = (ms: number) => new Date(DESDE + ms);
const MIN = 60_000;
let d: Doble;
const dormir = vi.fn().mockResolvedValue(undefined);
const saludo = (chat_id: unknown, over = {}) => {
  const f = { chat_id, orden: d.tablas.fg_saludos.length, armado_at: '2027-01-01T00:00:00Z', estado: 'pendiente', tomado_at: null, pausa_s: null, motivo: null, ...over };
  d.tablas.fg_saludos.push(f);
  return f;
};

beforeEach(() => {
  vi.clearAllMocks();
  h.enviar.mockResolvedValue({ ok: true, id: 'm' });
  d = crearDoble();
  d.tablas.fg_saludos = [];
  h.doble = d;
  vi.stubEnv('APP_URL', 'https://x.app/');
});

describe('la regla', () => {
  it('sale desde las 9 del 1/1, nunca de noche, y se termina el 2', () => {
    expect(T0.toISOString()).toBe('2027-01-01T12:00:00.000Z');
    expect(enFecha(mas(-1))).toBe(false);
    expect(enFecha(T0)).toBe(true);
    expect(enFecha(new Date('2027-01-01T21:59:00-03:00'))).toBe(true);
    expect(enFecha(new Date('2027-01-01T22:00:00-03:00'))).toBe(false);
    expect(enFecha(new Date('2027-01-02T08:59:00-03:00'))).toBe(false);
    expect(enFecha(new Date('2027-01-02T09:00:00-03:00'))).toBe(true);
    expect(enFecha(new Date(HASTA))).toBe(false);
    expect(enFecha(new Date('2028-01-01T12:00:00Z'))).toBe(false);
  });
  it('deja de 2 a 5 minutos entre uno y otro', () => {
    expect([pausaAlAzar(0), pausaAlAzar(1)]).toEqual([120, 300]);
    expect(espera(null, T0)).toBe(0);
    expect(espera({ tomado_at: T0.toISOString(), pausa_s: 180 }, mas(MIN))).toBe(2 * MIN);
    expect(espera({ tomado_at: T0.toISOString(), pausa_s: 180 }, mas(9 * MIN))).toBe(0);
  });
  it('no le sale a quien compró o dijo que no, y no corta una charla viva', () => {
    const c = { id: 'c', etiqueta: 'interesado', etiquetas: [], venta_at: null, pendiente: false, ultimo_at: '2026-12-20T00:00:00Z', perdido_at: null } as unknown as ParaSaludar;
    const armado = '2027-01-01T00:00:00Z';
    const q = (o: Partial<ParaSaludar>) => queHacer({ ...c, ...o }, armado, T0);
    expect(q({})).toBe('mandar');
    expect(q({ venta_at: 'x' })).toEqual({ saltear: 'ya compró' });
    expect(q({ etiquetas: ['coordinando'] })).toEqual({ saltear: 'ya compró' });
    expect(q({ venta_sugerida_at: 'x' })).toEqual({ saltear: 'parece que ya compró' });
    expect(q({ venta_sugerida_at: 'x', venta_sugerida_no_at: 'y' })).toBe('mandar');
    expect(q({ perdido_at: '2027-01-01T11:00:00Z' })).toEqual({ saltear: 'dijo que no' });
    expect(q({ perdido_at: '2026-12-20T00:00:00Z' })).toBe('mandar');
    expect(q({ pendiente: true })).toBe('despues');
    expect(q({ ultimo_at: mas(-30 * MIN).toISOString() })).toBe('despues');
  });
  it('el texto varía y sale tal cual: sin punto final, signos de apertura ni emojis', () => {
    expect(new Set([0, 1, 2, 3].map(textoDelSaludo)).size).toBe(4);
    for (const i of [0, 1, 2, 3]) {
      expect(pulir(textoDelSaludo(i))).toBe(textoDelSaludo(i));
      expect(textoDelSaludo(i)).not.toMatch(/[¿¡]|\p{Extended_Pictographic}|\.$/mu);
    }
  });
});

describe('la pasada', () => {
  it('manda uno solo y el siguiente espera su pausa', async () => {
    const [a, b] = [d.chat({ ultimo_at: null }), d.chat({ ultimo_at: null })];
    const [fa, fb] = [saludo(a.id), saludo(b.id)];
    expect(await pasadaSaludo(T0, dormir)).toBe('enviado');
    expect(fa.estado).toBe('enviado');
    expect(fb.estado).toBe('pendiente');
    expect(await h.enviar.mock.calls[0][2]()).toBe('https://x.app/anuncio/anio-nuevo-2027.mp4');
    expect(await pasadaSaludo(mas(30_000), dormir)).toBe('todavía no');
    expect(await pasadaSaludo(mas(5 * MIN), dormir)).toBe('enviado');
    expect(h.enviar).toHaveBeenCalledTimes(2);
    expect(await pasadaSaludo(mas(15 * MIN), dormir)).toBe('nada para mandar');
  });
  it('si falta menos de un minuto lo espera y lo manda', async () => {
    saludo('viejo', { estado: 'enviado', tomado_at: T0.toISOString(), pausa_s: 150 });
    saludo(d.chat({ ultimo_at: null }).id);
    expect(await pasadaSaludo(mas(2 * MIN), dormir)).toBe('enviado');
    expect(dormir).toHaveBeenCalledWith(30_000);
  });
  it('dos pasadas a la vez no mandan dos', async () => {
    saludo(d.chat({ ultimo_at: null }).id);
    await Promise.all([pasadaSaludo(T0, dormir), pasadaSaludo(T0, dormir)]);
    expect(h.enviar).toHaveBeenCalledTimes(1);
  });
  it('saltea a quien compró y sigue con el próximo', async () => {
    const f = saludo(d.chat({ venta_at: '2026-12-31T00:00:00Z' }).id);
    saludo(d.chat({ ultimo_at: null }).id);
    expect(await pasadaSaludo(T0, dormir)).toBe('enviado');
    expect(f).toMatchObject({ estado: 'salteado', motivo: 'ya compró' });
  });
  it('no manda sin línea, por Meta ni antes de hora, y no gasta a nadie', async () => {
    const f = saludo(d.chat({ ultimo_at: null }).id);
    expect(await pasadaSaludo(mas(-1), dormir)).toBe('fuera de fecha');
    d.config().wa_via = 'meta';
    expect(await pasadaSaludo(T0, dormir)).toBe('por meta');
    d.config().wa_estado = 'desconectado';
    expect(await pasadaSaludo(T0, dormir)).toBe('sin línea');
    expect(f.estado).toBe('pendiente');
    expect(h.enviar).not.toHaveBeenCalled();
  });
  it('se frena con cuatro fallas seguidas', async () => {
    h.enviar.mockResolvedValue({ ok: false, error: 'no salió' });
    for (let i = 0; i < 6; i++) saludo(d.chat({ ultimo_at: null }).id);
    const r = [];
    for (let i = 0; i < 6; i++) r.push(await pasadaSaludo(mas(i * 6 * MIN), dormir));
    expect(r).toEqual(['error', 'error', 'error', 'error', 'frenado', 'frenado']);
  });
  it('quien espera el saludo no recibe seguimiento ese día', async () => {
    saludo('c1');
    saludo('c2', { estado: 'enviado' });
    expect([...(await esperanSaludo(T0))]).toEqual(['c1']);
    expect((await esperanSaludo(mas(-MIN))).size).toBe(0);
  });
});
