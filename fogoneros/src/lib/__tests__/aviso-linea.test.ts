import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enviarAviso } from '@/lib/evolution';

const pedido = vi.fn();
const envios = () => pedido.mock.calls.filter((c) => String(c[0]).includes('/message/sendText/')).length;
const conEstado = (estado: () => Promise<Response>) =>
  pedido.mockImplementation((url: string) => (url.includes('/instance/connectionState/avisos') ? estado() : Promise.resolve(Response.json({ key: { id: 'x' } }))));

beforeEach(() => {
  pedido.mockReset();
  vi.stubGlobal('fetch', pedido);
  vi.stubEnv('EVOLUTION_API_URL', 'https://gateway.test');
  vi.stubEnv('AVISOS_INSTANCE', 'avisos');
  vi.stubEnv('AVISOS_API_KEY', 'prueba');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('enviarAviso', () => {
  it.each(['close', 'connecting'])('con la línea en %s falla sin intentar el envío', async (state) => {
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
