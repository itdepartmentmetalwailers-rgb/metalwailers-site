import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ rpc: vi.fn(), remove: vi.fn(), firmar: vi.fn() }));
vi.mock('@/lib/supabase/admin', () => ({
  supabaseAdmin: () => ({ rpc: h.rpc, storage: { from: () => ({ remove: h.remove, createSignedUrl: h.firmar }) } }),
}));

import { firmarMaterial } from '../firmas';
import { limpiarMedios, OBJETIVO_BYTES, TOPE_BYTES } from '../limpieza';

beforeEach(() => {
  vi.clearAllMocks();
  h.remove.mockResolvedValue({ error: null });
});

describe('limpiarMedios', () => {
  it('el tope queda por debajo del GB del plan gratis', () => {
    expect(TOPE_BYTES).toBeLessThan(1_000_000_000);
    expect(OBJETIVO_BYTES).toBeLessThan(TOPE_BYTES);
  });

  it('borra en lotes lo que elige la base y resume', async () => {
    h.rpc.mockResolvedValue({ data: Array.from({ length: 130 }, (_, i) => ({ ruta: `media/${i}`, motivo: 'video', bytes: 10 })), error: null });
    expect(await limpiarMedios()).toEqual({ borrados: 130, bytes: 1300, motivos: { video: 130 } });
    expect(h.remove.mock.calls.map((c) => c[0].length)).toEqual([100, 30]);
  });

  it('sin nada que borrar no llama a Storage', async () => {
    h.rpc.mockResolvedValue({ data: [], error: null });
    expect((await limpiarMedios()).borrados).toBe(0);
    expect(h.remove).not.toHaveBeenCalled();
  });

  it('si Storage falla, la corrida falla', async () => {
    h.rpc.mockResolvedValue({ data: [{ ruta: 'media/a', motivo: 'video', bytes: 1 }], error: null });
    h.remove.mockResolvedValue({ error: { name: 'StorageError' } });
    await expect(limpiarMedios()).rejects.toThrow('Storage');
  });
});

describe('firmarMaterial', () => {
  it('repite la URL durante 12 horas y después firma otra', async () => {
    h.firmar.mockResolvedValueOnce({ data: { signedUrl: 'u1' }, error: null }).mockResolvedValueOnce({ data: { signedUrl: 'u2' }, error: null });
    expect(await firmarMaterial('catalogo/a.jpg', 0)).toBe('u1');
    expect(await firmarMaterial('catalogo/a.jpg', 11 * 3_600_000)).toBe('u1');
    expect(await firmarMaterial('catalogo/a.jpg', 13 * 3_600_000)).toBe('u2');
  });

  it('un error no queda guardado', async () => {
    h.firmar.mockResolvedValueOnce({ data: null, error: { name: 'x' } }).mockResolvedValueOnce({ data: { signedUrl: 'ok' }, error: null });
    expect(await firmarMaterial('catalogo/b.jpg')).toBeNull();
    expect(await firmarMaterial('catalogo/b.jpg')).toBe('ok');
  });
});
