import 'server-only';
import { SOLO_ESCUCHAR } from '@/lib/bot/modo';
import { enviarMediaDelBot } from '@/lib/enviar';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { enFecha, espera, FALLAS_PARA_FRENAR, pausaAlAzar, queHacer, textoDelSaludo, type ParaSaludar } from './saludo-regla';

/** Para que se vea en el panel. Al cliente se le manda la copia pública: 246 bajadas del bucket se comen la cuota gratis. */
const EN_EL_BUCKET = 'catalogo/anio-nuevo-2027.mp4';
const PUBLICO = '/anuncio/anio-nuevo-2027.mp4';
/** El cron pasa cada minuto: si falta más que esto, lo toma la pasada siguiente. */
const ESPERA_MAX_MS = 58_000;
const CANDIDATOS = 40;

export type Resultado = 'fuera de fecha' | 'sin línea' | 'por meta' | 'frenado' | 'todavía no' | 'nada para mandar' | 'enviado' | 'error';

const dormirDeVerdad = (ms: number) => new Promise<void>((listo) => setTimeout(listo, ms));

type Fila = { chat_id: string; orden: number; armado_at: string };

export async function pasadaSaludo(ahora = new Date(), dormir = dormirDeVerdad): Promise<Resultado> {
  if (SOLO_ESCUCHAR || !enFecha(ahora)) return 'fuera de fecha';
  const db = supabaseAdmin();
  const { data: config, error: errorConfig } = await db.from('fg_config').select('wa_estado, wa_via').eq('id', 1).single();
  if (errorConfig || !config) throw new Error(`No pude leer la config: ${errorConfig?.code}`);
  if (config.wa_estado !== 'conectado') return 'sin línea';
  // Por Meta, a quien no escribió en 24 h sólo le llega una plantilla paga: quedan pendientes.
  if (config.wa_via === 'meta') return 'por meta';

  const { data: ultimos, error: errorUltimos } = await db
    .from('fg_saludos')
    .select('estado, tomado_at, pausa_s')
    .not('tomado_at', 'is', null)
    .order('tomado_at', { ascending: false })
    .limit(FALLAS_PARA_FRENAR);
  if (errorUltimos) throw new Error(`No pude leer los últimos saludos: ${errorUltimos.code}`);
  if (ultimos.length === FALLAS_PARA_FRENAR && ultimos.every((u) => u.estado === 'error')) return 'frenado';

  const falta = espera(ultimos[0] ?? null, ahora);
  if (falta > ESPERA_MAX_MS) return 'todavía no';

  const { data: filas, error: errorFilas } = await db
    .from('fg_saludos')
    .select('chat_id, orden, armado_at')
    .eq('estado', 'pendiente')
    .order('orden', { ascending: true })
    .limit(CANDIDATOS);
  if (errorFilas) throw new Error(`No pude leer los saludos: ${errorFilas.code}`);
  if (!filas?.length) return 'nada para mandar';
  if (falta > 0) await dormir(falta);

  for (const fila of filas as Fila[]) {
    // Se lee recién acá: entre la espera y el envío pudo escribir o comprar.
    const { data, error } = await db
      .from('fg_chats')
      .select('id, jid, telefono, nombre, etiqueta, etiquetas, venta_at, venta_sugerida_at, venta_sugerida_no_at, perdido_at, pendiente, ultimo_at')
      .eq('id', fila.chat_id)
      .maybeSingle();
    if (error) throw new Error(`No pude leer el chat del saludo: ${error.code}`);
    const chat = data as ParaSaludar | null;
    const accion = chat ? queHacer(chat, fila.armado_at, new Date(ahora.getTime() + falta)) : { saltear: 'el chat ya no existe' };
    if (accion === 'despues') continue;
    if (accion !== 'mandar') {
      await db.from('fg_saludos').update({ estado: 'salteado', motivo: accion.saltear }).eq('chat_id', fila.chat_id).eq('estado', 'pendiente');
      continue;
    }
    // Se reclama antes de mandar. Si otra pasada lo ganó, esa ya manda el de este turno.
    const { data: tomado, error: errorToma } = await db
      .from('fg_saludos')
      .update({ estado: 'tomado', tomado_at: new Date(ahora.getTime() + falta).toISOString(), pausa_s: pausaAlAzar() })
      .eq('chat_id', fila.chat_id)
      .eq('estado', 'pendiente')
      .select('chat_id');
    if (errorToma) throw new Error(`No pude reclamar el saludo: ${errorToma.code}`);
    if (!tomado?.length) return 'todavía no';

    const base = (process.env.APP_URL ?? '').replace(/\/+$/, '');
    const r = await enviarMediaDelBot(
      chat!,
      { tipo: 'video', path: EN_EL_BUCKET, mime: 'video/mp4', caption: textoDelSaludo(fila.orden) },
      async () => `${base}${PUBLICO}`,
      0,
    );
    await db.from('fg_saludos').update(r.ok ? { estado: 'enviado' } : { estado: 'error', motivo: r.error }).eq('chat_id', fila.chat_id);
    return r.ok ? 'enviado' : 'error';
  }
  return 'nada para mandar';
}

/** Los que todavía esperan el saludo no reciben un seguimiento el mismo día. */
export async function esperanSaludo(ahora: Date): Promise<Set<string>> {
  if (!enFecha(ahora)) return new Set();
  const { data, error } = await supabaseAdmin().from('fg_saludos').select('chat_id').eq('estado', 'pendiente').limit(1000);
  if (error) throw new Error(`No pude leer quién espera el saludo: ${error.code}`);
  return new Set((data ?? []).map((f) => f.chat_id as string));
}
