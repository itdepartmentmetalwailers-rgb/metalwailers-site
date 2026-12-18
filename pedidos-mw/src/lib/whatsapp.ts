import 'server-only';
import { almacen, olvidarConexion, ultimaConexion } from './entrada-base';

// El gateway es compartido con otros números en producción: todo lo de acá va atado a una sola
// instancia y la clave (MW_WA_KEY) sólo tiene alcance sobre ella. De acá no sale ningún mensaje:
// este archivo no tiene ni debe tener una función de envío, el número de Santi sólo escucha.

export type EstadoWa = 'sin_configurar' | 'sin_vincular' | 'conectando' | 'conectado' | 'caida';
export type Vinculo = { estado: EstadoWa; numero: string | null; qr: string | null; codigo: string | null };

const INSTANCIA = process.env.MW_WA_INSTANCIA || 'metalwailers-santi';

class ErrorGateway extends Error {
  constructor(readonly status: number) {
    super(`El gateway respondió ${status}`);
  }
}

function configurado(): boolean {
  return Boolean(process.env.MW_WA_URL && process.env.MW_WA_KEY);
}

async function wa(ruta: string, method: 'GET' | 'POST' | 'DELETE' = 'GET', body?: unknown): Promise<unknown> {
  const base = (process.env.MW_WA_URL ?? '').replace(/\/+$/, '');
  const r = await fetch(`${base}${ruta}`, {
    method,
    headers: { apikey: process.env.MW_WA_KEY ?? '', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
    cache: 'no-store',
  });
  const crudo = await r.text();
  if (!r.ok) throw new ErrorGateway(r.status);
  try {
    return crudo ? JSON.parse(crudo) : null;
  } catch {
    return null;
  }
}

async function conexion(): Promise<'open' | 'connecting' | 'close' | 'inexistente'> {
  try {
    const c = (await wa(`/instance/connectionState/${INSTANCIA}`)) as { instance?: { state?: unknown } } | null;
    const e = c?.instance?.state;
    return e === 'open' || e === 'connecting' ? e : 'close';
  } catch (error) {
    if (error instanceof ErrorGateway && error.status === 404) return 'inexistente';
    throw error;
  }
}

async function numero(): Promise<string | null> {
  try {
    const c = await wa(`/instance/fetchInstances?instanceName=${INSTANCIA}`);
    const primera = (Array.isArray(c) ? c[0] : null) as { ownerJid?: unknown; instance?: { owner?: unknown } } | null;
    const d = String(primera?.ownerJid ?? primera?.instance?.owner ?? '').split('@')[0].split(':')[0].replace(/\D/g, '');
    return d ? `+${d}` : null;
  } catch {
    return null;
  }
}

function leer(cuerpo: unknown): { qr: string | null; codigo: string | null } {
  const raiz = (cuerpo ?? {}) as { qrcode?: { base64?: unknown }; base64?: unknown; pairingCode?: unknown };
  const b64 = raiz.qrcode?.base64 ?? raiz.base64;
  const qr = typeof b64 === 'string' && b64.trim() ? (b64.startsWith('data:') ? b64 : `data:image/png;base64,${b64}`) : null;
  return { qr, codigo: typeof raiz.pairingCode === 'string' && raiz.pairingCode ? raiz.pairingCode : null };
}

const URL_WEBHOOK = process.env.MW_WEBHOOK_URL || 'https://crm.metalwailers.com/api/webhook/whatsapp';
let webhookAl = 0;

// El gateway guarda el webhook por instancia; si se perdió o cambió la URL se vuelve a registrar.
// Sólo escucha los mensajes entrantes y la conexión, y sin media en el cuerpo: el archivo se pide después, y sólo si el chat es trabajo.
async function registrarWebhook(): Promise<void> {
  const token = process.env.MW_WA_WEBHOOK_TOKEN;
  if (!token || Date.now() - webhookAl < 10 * 60_000) return;
  try {
    const actual = (await wa(`/webhook/find/${INSTANCIA}`).catch(() => null)) as { enabled?: unknown; url?: unknown } | null;
    if (!(actual?.enabled === true && actual.url === URL_WEBHOOK)) {
      await wa(`/webhook/set/${INSTANCIA}`, 'POST', {
        webhook: {
          enabled: true,
          url: URL_WEBHOOK,
          headers: { 'x-mw-token': token },
          webhookByEvents: false,
          byEvents: false,
          webhookBase64: false,
          base64: false,
          events: ['MESSAGES_UPSERT', 'CONNECTION_UPDATE'],
        },
      });
    }
    webhookAl = Date.now();
  } catch (e) {
    console.error('[whatsapp] no se pudo registrar el webhook', e instanceof Error ? e.message : e);
  }
}

// Lectura del archivo de un mensaje que ya se sabe que es trabajo. Es una consulta: no manda ni marca nada.
export async function descargarMedia(crudo: unknown): Promise<{ base64: string; mimetype: string } | null> {
  try {
    const r = (await wa(`/chat/getBase64FromMediaMessage/${INSTANCIA}`, 'POST', { message: crudo })) as { base64?: unknown; mimetype?: unknown } | null;
    if (typeof r?.base64 !== 'string' || !r.base64) return null;
    return { base64: r.base64.replace(/^data:[^,]*,/, ''), mimetype: typeof r.mimetype === 'string' ? r.mimetype : '' };
  } catch {
    return null;
  }
}

export async function estadoWhatsApp(): Promise<Vinculo> {
  if (!configurado()) return { estado: 'sin_configurar', numero: null, qr: null, codigo: null };
  const c = await conexion();
  if (c === 'open') {
    await registrarWebhook();
    const previa = await ultimaConexion().catch(() => null);
    if (previa?.estado !== 'open') await almacen.guardarConexion('open', null).catch(() => {});
    return { estado: 'conectado', numero: await numero(), qr: null, codigo: null };
  }
  // Una instancia que alguna vez estuvo conectada y ya no lo está es una conexión caída, no una nunca vinculada.
  const antes = await ultimaConexion().catch(() => null);
  if (antes && c !== 'inexistente') return { estado: 'caida', numero: null, qr: null, codigo: null };
  return { estado: 'sin_vincular', numero: null, qr: null, codigo: null };
}

// Con `telefono` devuelve además el código de 8 letras para vincular sin escanear: es la única
// forma cuando el panel está abierto en el mismo celular que tiene el WhatsApp.
export async function vincularWhatsApp(telefono?: string): Promise<Vinculo> {
  if (!configurado()) return { estado: 'sin_configurar', numero: null, qr: null, codigo: null };
  let c = await conexion();
  if (c === 'open') return { estado: 'conectado', numero: await numero(), qr: null, codigo: null };
  let cuerpo: unknown = null;
  if (c === 'inexistente') {
    cuerpo = await wa('/instance/create', 'POST', { instanceName: INSTANCIA, qrcode: true, integration: 'WHATSAPP-BAILEYS', groupsIgnore: true, syncFullHistory: false });
    c = 'connecting';
  }
  if (cuerpo === null || telefono) cuerpo = await wa(`/instance/connect/${INSTANCIA}${telefono ? `?number=${telefono}` : ''}`);
  await registrarWebhook();
  return { estado: 'conectando', numero: null, ...leer(cuerpo) };
}

export async function desvincularWhatsApp(): Promise<void> {
  if (!configurado()) return;
  await olvidarConexion().catch(() => {});
  try {
    await wa(`/instance/logout/${INSTANCIA}`, 'DELETE');
  } catch (error) {
    if (error instanceof ErrorGateway && (error.status === 404 || error.status === 400)) return;
    throw error;
  }
}
