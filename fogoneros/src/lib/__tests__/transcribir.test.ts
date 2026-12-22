import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { transcribirAudio } from '@/lib/transcribir';

const pedido = vi.fn();
const modelos = () => pedido.mock.calls.map((c) => (c[1].body as FormData).get('model'));

beforeEach(() => {
  pedido.mockReset();
  vi.stubGlobal('fetch', pedido);
  vi.stubEnv('GROQ_API_KEY', 'prueba');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('transcribirAudio', () => {
  it('con el modelo principal andando no toca el de respaldo', async () => {
    pedido.mockResolvedValue(Response.json({ text: ' hola ' }));
    expect(await transcribirAudio(Buffer.from('a'), 'audio/ogg')).toBe('hola');
    expect(modelos()).toEqual(['whisper-large-v3']);
  });

  it('con el tope del principal agotado, transcribe con el de respaldo', async () => {
    pedido.mockResolvedValueOnce(new Response('', { status: 429 })).mockResolvedValueOnce(Response.json({ text: 'quiero el de 80' }));
    expect(await transcribirAudio(Buffer.from('a'), null)).toBe('quiero el de 80');
    expect(modelos()).toEqual(['whisper-large-v3', 'whisper-large-v3-turbo']);
  });

  it('si fallan los dos, devuelve null', async () => {
    pedido.mockRejectedValueOnce(new Error('sin red')).mockResolvedValueOnce(new Response('', { status: 429 }));
    expect(await transcribirAudio(Buffer.from('a'), null)).toBeNull();
    expect(pedido).toHaveBeenCalledTimes(2);
  });
});
