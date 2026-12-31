import 'server-only';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { supabaseAdmin } from '@/lib/supabase/admin';

export type ConexionMeta = { wabaId: string; phoneNumberId: string; token: string; conectadoAt: string };

// Meta deja escribir libre hasta 24 h después del último mensaje de la persona. El margen evita
// empezar un envío que llega del otro lado con la ventana recién cerrada.
const VENTANA_MS = 24 * 60 * 60 * 1000 - 5 * 60 * 1000;
export const MOTIVO_VENTANA = 'Pasaron más de 24 horas desde su último mensaje. Escribile desde el WhatsApp del celular';

function clave(): Buffer {
  const hex = process.env.META_WA_CLAVE?.trim() ?? '';
  if (!/^[0-9a-f]{64}$/i.test(hex)) throw new Error('Falta META_WA_CLAVE');
  return Buffer.from(hex, 'hex');
}

export function cifrar(texto: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', clave(), iv);
  const cuerpo = Buffer.concat([c.update(texto, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), cuerpo].map((b) => b.toString('base64')).join('.');
}

export function descifrar(guardado: string): string {
  const [iv, sello, cuerpo] = guardado.split('.').map((p) => Buffer.from(p, 'base64'));
  const d = createDecipheriv('aes-256-gcm', clave(), iv, { authTagLength: 16 });
  d.setAuthTag(sello);
  return Buffer.concat([d.update(cuerpo), d.final()]).toString('utf8');
}

// Con la conexión activa todo sale por Meta; null quiere decir que sigue la del código QR.
// Si la base falla se corta: mandar por la conexión equivocada es peor que reintentar.
export async function conexionActiva(): Promise<(Omit<ConexionMeta, 'token'> & { tokenCifrado: string }) | null> {
  const { data, error } = await supabaseAdmin()
    .from('fg_meta_wa')
    .select('waba_id, phone_number_id, token_cifrado, conectado_at')
    .eq('id', 1)
    .eq('activo', true)
    .maybeSingle();
  if (error) throw new Error(`No pude leer la conexión de Meta: ${error.code}`);
  if (!data) return null;
  return {
    wabaId: String(data.waba_id),
    phoneNumberId: String(data.phone_number_id),
    tokenCifrado: String(data.token_cifrado),
    conectadoAt: String(data.conectado_at),
  };
}

export async function conexionMeta(): Promise<ConexionMeta | null> {
  const c = await conexionActiva();
  if (!c) return null;
  const { tokenCifrado, ...resto } = c;
  return { ...resto, token: descifrar(tokenCifrado) };
}


export async function guardarConexion(c: { wabaId: string; phoneNumberId: string; token: string }): Promise<void> {
  const db = supabaseAdmin();
  const ahora = new Date().toISOString();
  const { error } = await db.from('fg_meta_wa').upsert(
    {
      id: 1,
      activo: true,
      waba_id: c.wabaId,
      phone_number_id: c.phoneNumberId,
      token_cifrado: cifrar(c.token),
      conectado_at: ahora,
      desconectado_at: null,
      motivo: null,
    },
    { onConflict: 'id' },
  );
  if (error) throw new Error(`No pude guardar la conexión de Meta: ${error.code}`);
}

export async function mostrarConectado(numero: string): Promise<void> {
  const ahora = new Date().toISOString();
  const { error } = await supabaseAdmin()
    .from('fg_config')
    .update({ wa_via: 'meta', wa_estado: 'conectado', wa_numero: `+${numero}`, wa_estado_at: ahora, vinculado_at: ahora })
    .eq('id', 1);
  if (error) throw new Error(`No pude guardar el estado de WhatsApp: ${error.code}`);
}

// Devuelve si estaba activa: el webhook puede repetir la baja y el aviso sale una sola vez.
export async function apagarConexion(motivo: string, estado: 'desconectado' | 'sin_vincular'): Promise<boolean> {
  const db = supabaseAdmin();
  const ahora = new Date().toISOString();
  const { data, error } = await db
    .from('fg_meta_wa')
    .update({ activo: false, token_cifrado: null, desconectado_at: ahora, motivo })
    .eq('id', 1)
    .eq('activo', true)
    .select('id');
  if (error) throw new Error(`No pude apagar la conexión de Meta: ${error.code}`);
  if (!data?.length) return false;
  const { error: errorConfig } = await db
    .from('fg_config')
    .update({ wa_via: 'qr', wa_estado: estado, wa_estado_at: ahora, ...(estado === 'sin_vincular' ? { wa_numero: null } : {}) })
    .eq('id', 1);
  if (errorConfig) throw new Error(`No pude guardar el estado de WhatsApp: ${errorConfig.code}`);
  return true;
}

// Lo que escribió antes de conectar entró por el QR y para Meta no abre la ventana.
async function abierta(chatId: string, conectadoAt: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin()
    .from('fg_mensajes')
    .select('creado, wa_at')
    .eq('chat_id', chatId)
    .eq('autor', 'cliente')
    .gte('creado', conectadoAt)
    .order('creado', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`No pude leer la ventana del chat: ${error.code}`);
  if (!data) return false;
  return Date.now() - Date.parse(String(data.wa_at ?? data.creado)) < VENTANA_MS;
}

export async function ventanaCerrada(chatId: string): Promise<boolean> {
  const c = await conexionActiva();
  return c ? !(await abierta(chatId, c.conectadoAt)) : false;
}
