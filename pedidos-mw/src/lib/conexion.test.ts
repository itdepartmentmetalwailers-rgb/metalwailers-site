import { beforeEach, describe, expect, it, vi } from 'vitest';

const fila = vi.hoisted(() => ({ actual: null as { estado: string } | null }));

vi.mock('server-only', () => ({}));
vi.mock('./base', () => ({
  base: () => ({
    from: () => ({
      upsert: async (f: { estado: string }) => {
        fila.actual = f;
        return { error: null };
      },
      update: (f: { estado: string }) => ({
        eq: async () => {
          if (fila.actual) fila.actual = f;
          return { error: null };
        },
      }),
    }),
  }),
}));

const { almacen } = await import('./entrada-base');

describe('el estado de la conexión de WhatsApp', () => {
  beforeEach(() => {
    fila.actual = null;
  });

  it('un QR que venció sin escanear no cuenta como conexión caída', async () => {
    await almacen.guardarConexion('connecting', null);
    await almacen.guardarConexion('close', '500');
    expect(fila.actual).toBeNull();
  });

  it('si estuvo conectado y se cortó, sí', async () => {
    await almacen.guardarConexion('open', null);
    await almacen.guardarConexion('close', '401');
    expect(fila.actual).toMatchObject({ estado: 'close' });
  });
});
