import 'server-only';
import { MAX_ADJUNTO_BYTES } from '@/lib/adjuntos';
import { formatoDeAudio } from '@/lib/audio-formato';
import { GRAPH_VERSION } from './app';
import { MOTIVO_VENTANA, type ConexionMeta } from './conexion';
import { webmAOgg } from './webm-a-ogg';

const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;
const TIMEOUT_MS = 20_000;
const TIMEOUT_ARCHIVO_MS = 45_000;
const MAX_IMAGEN_BYTES = 5 * 1024 * 1024;
const AUDIOS = new Set(['audio/ogg', 'audio/mp4', 'audio/aac', 'audio/mpeg', 'audio/amr']);
export const SUFIJO_USUARIO = '@usuario';

export class MetaError extends Error {
  constructor(
    readonly status: number,
    readonly codigo: number | null,
    detalle: string,
  ) {
    super(detalle);
    this.name = 'MetaError';
  }
}

export function motivoDeMeta(codigo: number | null): string {
  switch (codigo) {
    case 131047:
      return MOTIVO_VENTANA;
    case 131026:
      return 'Ese número no puede recibir el mensaje';
    case 131051:
    case 131052:
    case 131053:
      return 'WhatsApp no aceptó ese archivo';
    case 190:
      return 'WhatsApp se desconectó. Hay que volver a conectarlo';
    case 130429:
    case 131048:
    case 131056:
      return 'WhatsApp pidió esperar un rato antes de mandar más mensajes';
    default:
      return `WhatsApp no pudo enviar el mensaje${codigo ? ` (error ${codigo})` : ''}`;
  }
}

type Pedido = { method?: 'GET' | 'POST' | 'DELETE'; json?: unknown; form?: FormData | URLSearchParams; timeoutMs?: number };

export async function graph<T>(ruta: string, token: string | null, { method = 'GET', json, form, timeoutMs = TIMEOUT_MS }: Pedido = {}): Promise<T> {
  const respuesta = await fetch(`${GRAPH}/${ruta}`, {
    method,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(json === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: json === undefined ? form : JSON.stringify(json),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const cuerpo = (await respuesta.json().catch(() => null)) as { error?: { code?: number; message?: string; error_data?: { details?: string } } } | null;
  if (!respuesta.ok || cuerpo?.error) {
    const e = cuerpo?.error;
    throw new MetaError(respuesta.status, e?.code ?? null, e?.error_data?.details ?? e?.message ?? `Meta respondió ${respuesta.status}`);
  }
  return cuerpo as T;
}

const esperar = (ms: number) => new Promise((listo) => setTimeout(listo, ms));

function destinatario(numero: string): Record<string, string> {
  if (numero.endsWith(SUFIJO_USUARIO)) return { recipient: numero.slice(0, -SUFIJO_USUARIO.length) };
  return { to: numero.split('@')[0].replace(/\D/g, '') };
}

async function mandar(c: ConexionMeta, numero: string, mensaje: Record<string, unknown>): Promise<string | null> {
  const r = await graph<{ messages?: { id?: string }[] }>(`${c.phoneNumberId}/messages`, c.token, {
    method: 'POST',
    json: { messaging_product: 'whatsapp', recipient_type: 'individual', ...destinatario(numero), ...mensaje },
  });
  return r.messages?.[0]?.id ?? null;
}

export async function textoPorMeta(c: ConexionMeta, numero: string, texto: string, delayMs: number): Promise<string | null> {
  if (delayMs) await esperar(delayMs);
  return mandar(c, numero, { type: 'text', text: { body: texto, preview_url: true } });
}

export async function audioPorMeta(c: ConexionMeta, numero: string, base64: string, delayMs: number): Promise<string | null> {
  let contenido: Buffer = Buffer.from(base64, 'base64');
  let formato = formatoDeAudio(contenido, '');
  if (formato?.mime === 'audio/webm') {
    const ogg = webmAOgg(contenido);
    if (ogg) {
      contenido = ogg;
      formato = { mime: 'audio/ogg', extension: 'ogg' };
    }
  }
  if (!formato || !AUDIOS.has(formato.mime)) throw new MetaError(400, 131053, 'Formato de audio sin soporte');

  const form = new FormData();
  form.set('messaging_product', 'whatsapp');
  form.set('type', formato.mime);
  form.set('file', new Blob([new Uint8Array(contenido)], { type: formato.mime }), `audio.${formato.extension}`);
  const [subido] = await Promise.all([
    graph<{ id: string }>(`${c.phoneNumberId}/media`, c.token, { method: 'POST', form, timeoutMs: TIMEOUT_ARCHIVO_MS }),
    esperar(delayMs),
  ]);
  return mandar(c, numero, { type: 'audio', audio: { id: subido.id, ...(formato.mime === 'audio/ogg' ? { voice: true } : {}) } });
}

type Media = { tipo: 'image' | 'video' | 'document'; url: string; mime: string; nombre: string; caption?: string; tamano?: number };

// Lo que Meta no muestra como foto o video sale como documento, que sí llega.
export function tipoParaMeta(m: Pick<Media, 'tipo' | 'mime' | 'tamano'>): Media['tipo'] {
  if (m.tipo === 'image') return ['image/jpeg', 'image/png'].includes(m.mime) && (m.tamano ?? 0) <= MAX_IMAGEN_BYTES ? 'image' : 'document';
  if (m.tipo === 'video') return ['video/mp4', 'video/3gpp'].includes(m.mime) ? 'video' : 'document';
  return 'document';
}

export async function mediaPorMeta(c: ConexionMeta, numero: string, media: Media, delayMs: number): Promise<string | null> {
  if (delayMs) await esperar(delayMs);
  const tipo = tipoParaMeta(media);
  return mandar(c, numero, {
    type: tipo,
    [tipo]: {
      link: media.url,
      ...(media.caption ? { caption: media.caption } : {}),
      ...(tipo === 'document' ? { filename: media.nombre } : {}),
    },
  });
}

export async function bajarDeMeta(c: ConexionMeta, mediaId: string, timeoutMs = TIMEOUT_ARCHIVO_MS): Promise<{ base64: string; mimetype: string | null } | null> {
  const { url, mime_type, file_size } = await graph<{ url?: string; mime_type?: string; file_size?: number }>(encodeURIComponent(mediaId), c.token);
  // El token viaja en este pedido: sólo a los servidores de Meta.
  const host = url ? new URL(url).hostname : '';
  if (!url || !/(^|\.)(facebook\.com|fbcdn\.net|fbsbx\.com|whatsapp\.net)$/.test(host)) return null;
  if (Number(file_size) > MAX_ADJUNTO_BYTES) throw new Error('Archivo por encima del tope');
  const r = await fetch(url, { headers: { authorization: `Bearer ${c.token}` }, signal: AbortSignal.timeout(timeoutMs) });
  if (!r.ok) throw new MetaError(r.status, null, 'No pude bajar el archivo de Meta');
  if (Number(r.headers.get('content-length')) > MAX_ADJUNTO_BYTES) {
    await r.body?.cancel();
    throw new Error('Archivo por encima del tope');
  }
  return { base64: Buffer.from(await r.arrayBuffer()).toString('base64'), mimetype: mime_type ?? null };
}
