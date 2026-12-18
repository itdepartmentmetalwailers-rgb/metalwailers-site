import 'server-only';

// El gateway es compartido con otros números en producción: todo lo de acá va atado a una sola
// instancia y la clave (MW_WA_KEY) sólo tiene alcance sobre ella. De acá no sale ningún mensaje:
// este archivo no tiene ni debe tener una función de envío, el número de Santi sólo escucha.

export type EstadoWa = 'sin_configurar' | 'sin_vincular' | 'conectando' | 'conectado';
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

export async function estadoWhatsApp(): Promise<Vinculo> {
  if (!configurado()) return { estado: 'sin_configurar', numero: null, qr: null, codigo: null };
  const c = await conexion();
  if (c === 'open') return { estado: 'conectado', numero: await numero(), qr: null, codigo: null };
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
  return { estado: 'conectando', numero: null, ...leer(cuerpo) };
}

export async function desvincularWhatsApp(): Promise<void> {
  if (!configurado()) return;
  try {
    await wa(`/instance/logout/${INSTANCIA}`, 'DELETE');
  } catch (error) {
    if (error instanceof ErrorGateway && (error.status === 404 || error.status === 400)) return;
    throw error;
  }
}
