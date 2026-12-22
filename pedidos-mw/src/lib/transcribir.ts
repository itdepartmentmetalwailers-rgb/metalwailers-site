import 'server-only';

// Sólo llegan audios de un chat que ya tiene un pedido abierto: los de familia y amigos no salen del gateway.
export async function transcribir(audio: { base64: string; mimetype: string }): Promise<string | null> {
  const clave = process.env.GROQ_API_KEY;
  if (!clave) return null;
  // El tope diario de Groq es por modelo: con el primero agotado, el turbo sigue andando.
  for (const modelo of ['whisper-large-v3', 'whisper-large-v3-turbo']) {
    try {
      const cuerpo = new FormData();
      cuerpo.append('file', new Blob([Buffer.from(audio.base64, 'base64')], { type: audio.mimetype.split(';')[0].trim() || 'audio/ogg' }), 'audio.ogg');
      cuerpo.append('model', modelo);
      cuerpo.append('language', 'es');
      cuerpo.append('response_format', 'json');
      const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${clave}` }, body: cuerpo, signal: AbortSignal.timeout(15_000) });
      if (r.ok) return ((await r.json()) as { text?: string }).text?.trim() || null;
      console.error('[transcribir] Groq respondió', r.status, modelo);
    } catch (e) {
      console.error('[transcribir]', modelo, e instanceof Error ? e.message : e);
    }
  }
  return null;
}
