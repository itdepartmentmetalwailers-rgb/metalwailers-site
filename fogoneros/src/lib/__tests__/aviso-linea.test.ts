import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enviarAviso } from '@/lib/evolution';

const pedido = vi.fn();
const envios = () => pedido.mock.calls.filter((c) => String(c[0]).includes('/message/sendText/')).length;
const conEstado = (estado: () => Promise<Response>) =>
  pedido.mockImplementation((url: string) => (url.includes('/instance/connectionState/avisos') ? estado() : Promise.resolve(Response.json({ key: { id: 'x' } }))));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  pedido.mockReset();
  vi.stubGlobal('fetch', pedido);
  vi.stubEnv('EVOLUTION_API_URL', 'https://gateway.test');
  vi.stubEnv('AVISOS_INSTANCE', 'avisos');
  vi.stubEnv('AVISOS_API_KEY', 'prueba');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('enviarAviso', () => {
  it.each(['close', 'connecting'])('con la línea en %s sale por APEX y no por el gateway', async (state) => {
    vi.stubEnv('APEX_SENALES_CLAVE', 'clave-de-prueba');
    vi.setSystemTime(new Date('2026-12-22T08:01:00-03:00'));
    conEstado(async () => Response.json({ instance: { state } }));
    await enviarAviso('549', 'hola');
    expect(envios()).toBe(0);
    const [url, init] = pedido.mock.calls.at(-1)!;
    expect(url).toBe('https://manager.theapexweb.com/api/agencia/avisos');
    expect(JSON.parse(init.body)).toEqual({ cliente: 'fogoneros-mw', numero: '549', texto: 'hola' });
  });

  it('si APEX lo rechaza, falla para que el cron lo reintente', async () => {
    vi.stubEnv('APEX_SENALES_CLAVE', 'clave-de-prueba');
    vi.setSystemTime(new Date('2026-12-22T08:01:00-03:00'));
    pedido.mockImplementation(async (url: string) => (url.includes('connectionState') ? Response.json({ instance: { state: 'close' } }) : new Response('', { status: 502 })));
    await expect(enviarAviso('549', 'hola')).rejects.toMatchObject({ status: 502 });
  });

  it.each(['close', 'connecting'])('con la línea en %s, antes de la fecha de arranque no sale nada', async (state) => {
    vi.stubEnv('APEX_SENALES_CLAVE', 'clave-de-prueba');
    vi.setSystemTime(new Date('2026-12-22T01:00:00-03:00'));
    conEstado(async () => Response.json({ instance: { state } }));
    await expect(enviarAviso('549', 'hola')).rejects.toMatchObject({ name: 'LineaDeAvisosCaida' });
    expect(envios()).toBe(0);
  });

  it('con la línea abierta manda', async () => {
    conEstado(async () => Response.json({ instance: { state: 'open' } }));
    await enviarAviso('549', 'hola');
    expect(envios()).toBe(1);
  });

  it('si no se puede leer el estado, manda igual', async () => {
    conEstado(async () => new Response('', { status: 403 }));
    await enviarAviso('549', 'hola');
    expect(envios()).toBe(1);
  });
});
