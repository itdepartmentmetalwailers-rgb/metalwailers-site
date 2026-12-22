import 'server-only';
import { detalleError } from '@/lib/evolution';

// El tope diario de Groq es por modelo: con el primero agotado, el turbo sigue andando.
const MODELOS = [
  { modelo: 'whisper-large-v3', timeoutMs: 30_000 },
  { modelo: 'whisper-large-v3-turbo', timeoutMs: 15_000 },
];

export async function transcribirAudio(audio: Buffer, mime: string | null): Promise<string | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) {
    console.error('[transcribir] falta GROQ_API_KEY');
    return null;
  }
  for (const { modelo, timeoutMs } of MODELOS) {
    try {
      const form = new FormData();
      form.append('file', new Blob([new Uint8Array(audio)], { type: mime ?? 'audio/ogg' }), 'audio.ogg');
      form.append('model', modelo);
      form.append('language', 'es');
      form.append('response_format', 'json');
      const respuesta = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}` },
        body: form,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (respuesta.ok) return ((await respuesta.json()) as { text?: string }).text?.trim() || null;
      console.error('[transcribir] Groq rechazó el audio', { modelo, status: respuesta.status });
    } catch (error) {
      console.error('[transcribir] falló', { modelo, ...detalleError(error) });
    }
  }
  return null;
}
