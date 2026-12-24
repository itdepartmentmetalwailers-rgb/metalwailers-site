import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { VACIO } from './pedido';

const CLAVE = 'mw-por-enviar', pedido = { ...VACIO, nombre: 'Marta', telefono: '11 2345-6789', detalle: 'Diez soportes' };
let guardado: Map<string, string>, red: ReturnType<typeof vi.fn>, envio: typeof import('./envio');
const pendientes = () => Object.keys(JSON.parse(guardado.get(CLAVE) ?? '{}'));
const idsMandados = () => red.mock.calls.map(([, o]) => JSON.parse(o.body).id);

beforeEach(async () => {
  vi.useFakeTimers(); vi.resetModules();
  guardado = new Map(); red = vi.fn(async () => ({ ok: true, status: 200 }));
  vi.stubGlobal('localStorage', { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => void guardado.set(k, v), removeItem: (k: string) => void guardado.delete(k) });
  vi.stubGlobal('location', { pathname: '/contacto' }); vi.stubGlobal('fetch', red);
  envio = await import('./envio');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('el que llega no deja nada pendiente', async () => {
  const p = envio.anotarPedido('a', pedido, ''); await vi.runAllTimersAsync();
  expect(await p).toBe(true); expect(pendientes()).toEqual([]); expect(guardado.has(CLAVE)).toBe(false);
});

it('sin conexión queda guardado y sale al volver', async () => {
  red.mockRejectedValue(new TypeError('Failed to fetch'));
  const p = envio.anotarPedido('a', pedido, ''); await vi.runAllTimersAsync();
  expect(await p).toBe(false); expect(red).toHaveBeenCalledTimes(4); expect(pendientes()).toEqual(['a']);
  red.mockReset().mockResolvedValue({ ok: true, status: 200 });
  envio.reintentarPendientes(); await vi.runAllTimersAsync();
  expect(idsMandados()).toEqual(['a']); expect(pendientes()).toEqual([]);
});

it('un pedido nuevo no pisa al que todavía no salió', async () => {
  red.mockRejectedValue(new TypeError('Failed to fetch'));
  void envio.anotarPedido('a', pedido, ''); void envio.anotarPedido('b', pedido, ''); await vi.runAllTimersAsync();
  expect(pendientes()).toEqual(['a', 'b']);
  red.mockReset().mockImplementation(async (_, o) => (JSON.parse(o.body).id === 'a' ? { ok: true, status: 200 } : { ok: false, status: 500 }));
  envio.reintentarPendientes(); await vi.runAllTimersAsync();
  expect(pendientes()).toEqual(['b']);
});

it('no manda dos veces a la vez el mismo pedido', async () => {
  const p = envio.anotarPedido('a', pedido, ''), otra = envio.retomarPedido('a'); envio.reintentarPendientes(); await vi.runAllTimersAsync();
  expect(await p).toBe(true); expect(await otra).toBe(true); expect(red).toHaveBeenCalledTimes(1);
});

it('el que el panel rechaza no se insiste', async () => {
  red.mockResolvedValue({ ok: false, status: 400 });
  const p = envio.anotarPedido('a', pedido, ''); await vi.runAllTimersAsync();
  expect(await p).toBe(false); expect(red).toHaveBeenCalledTimes(1); expect(pendientes()).toEqual([]);
});

it('a los dos días se descarta', async () => {
  guardado.set(CLAVE, JSON.stringify({ viejo: { cuerpo: '{}', desde: Date.now() - 3 * 86_400_000 } }));
  envio.reintentarPendientes(); await vi.runAllTimersAsync();
  expect(red).not.toHaveBeenCalled(); expect(pendientes()).toEqual([]);
});
