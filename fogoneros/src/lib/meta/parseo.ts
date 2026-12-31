import { createHmac, timingSafeEqual } from 'node:crypto';
import type { MensajeEntrante } from '@/lib/bot/parseo';
import { recortar } from '@/lib/bot/salida';
import { anuncioDirecto } from '@/lib/pauta/directo';
import type { TipoMensaje } from '@/lib/tipos';

export type FallaDeEntrega = { waId: string; codigo: number | null };
export type EventosMeta = { mensajes: MensajeEntrante[]; fallas: FallaDeEntrega[]; bajas: { wabaId: string; motivo: string; atMs: number | null }[] };

type Objeto = Record<string, unknown>;

const ATRASADO_MS = 10 * 60 * 1000;
const USUARIO = /^[A-Z]{2}\.(?:ENT\.)?[A-Za-z0-9]{1,128}$/;
const SIN_CONTENIDO = new Set(['reaction', 'system', 'edit', 'revoke', 'request_welcome']);
// El primer mensaje de un anuncio puede llegar primero así, vacío, y enseguida de nuevo completo.
const LLEGA_DE_NUEVO = 131060;
const MEDIOS: Record<string, TipoMensaje> = { audio: 'audio', voice: 'audio', image: 'imagen', video: 'video', document: 'documento', sticker: 'sticker' };

export function firmaValida(crudo: string, firma: string | null, secreto: string | undefined): boolean {
  if (!secreto || !firma?.startsWith('sha256=')) return false;
  const esperada = createHmac('sha256', secreto).update(crudo, 'utf8').digest();
  const recibida = Buffer.from(firma.slice(7), 'hex');
  return recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
}

const objeto = (v: unknown): Objeto => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Objeto) : {});
const lista = (v: unknown): Objeto[] => (Array.isArray(v) ? v.map(objeto) : []);
const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);
const digitos = (v: unknown): string | null => (/^\d{6,20}$/.test(String(v ?? '')) ? String(v) : null);
const usuario = (v: unknown): string | null => (typeof v === 'string' && USUARIO.test(v) ? v : null);

type Contenido = Pick<MensajeEntrante, 'tipo' | 'texto' | 'mime' | 'nombreArchivo' | 'tamano'> & { mediaId?: string };

function contenidoDe(m: Objeto): Contenido | null {
  const tipo = String(m.type ?? '');
  const nada = { mime: null, nombreArchivo: null, tamano: null };
  if (!tipo || SIN_CONTENIDO.has(tipo)) return null;
  if (tipo === 'text') {
    const cuerpo = texto(objeto(m.text).body);
    return cuerpo ? { tipo: 'texto', texto: cuerpo, ...nada } : null;
  }
  if (tipo === 'button' || tipo === 'interactive') {
    const i = objeto(m.interactive);
    const elegido = texto(objeto(m.button).text) ?? texto(objeto(i.button_reply).title) ?? texto(objeto(i.list_reply).title);
    return elegido ? { tipo: 'texto', texto: elegido, ...nada } : { tipo: 'otro', texto: null, ...nada };
  }
  const medio = objeto(m[tipo]);
  if (MEDIOS[tipo] && texto(medio.id)) {
    return { tipo: MEDIOS[tipo], texto: texto(medio.caption), mime: texto(medio.mime_type), nombreArchivo: texto(medio.filename), tamano: null, mediaId: String(medio.id) };
  }
  if (tipo === 'unsupported' && lista(m.errors).some((e) => Number(e.code) === LLEGA_DE_NUEVO)) return null;
  return { tipo: 'otro', texto: null, ...nada };
}

function anuncioDe(m: Objeto): { origen: string | null; anuncioId: string | null; ctwaClid: string | null } {
  const r = objeto(m.referral);
  const id = String(r.source_id ?? '').trim();
  const clid = texto(r.ctwa_clid)?.trim() ?? null;
  return {
    origen: Object.keys(r).length > 0 ? 'instagram' : null,
    anuncioId: r.source_type === 'ad' && /^\d{5,25}$/.test(id) ? id : null,
    ctwaClid: clid && clid.length <= 512 ? clid : null,
  };
}

function leerMensaje(m: Objeto, fromMe: boolean, contacto: Objeto, ahoraMs: number): MensajeEntrante | null {
  const waId = texto(m.id);
  const contenido = contenidoDe(m);
  if (!waId || !contenido) return null;

  const telefono = digitos(fromMe ? m.to : m.from) ?? digitos(contacto.wa_id);
  const waUsuario = usuario(fromMe ? m.to_user_id : m.from_user_id) ?? usuario(contacto.user_id);
  if (!telefono && !waUsuario) return null;

  const segundos = Number(m.timestamp);
  const enviadoMs = Number.isFinite(segundos) && segundos > 0 ? segundos * 1000 : null;
  const anuncio = anuncioDe(m);
  const directo = anuncio.anuncioId ? null : anuncioDirecto({ fromMe, texto: contenido.texto });
  const { mediaId, ...resto } = contenido;
  return {
    waId,
    fromMe,
    jid: telefono ? `${telefono}@s.whatsapp.net` : `${waUsuario}@usuario`,
    lid: null,
    waUsuario,
    telefono,
    nombre: fromMe ? null : (texto(objeto(contacto.profile).name)?.trim() ?? null),
    ...anuncio,
    ...(directo ? { anuncioId: directo, origen: anuncio.origen ?? 'instagram' } : {}),
    atrasado: enviadoMs !== null && ahoraMs - enviadoMs > ATRASADO_MS,
    enviadoAt: enviadoMs === null ? null : new Date(enviadoMs).toISOString(),
    crudo: mediaId ? { metaMediaId: mediaId } : {},
    ...resto,
    texto: fromMe || !resto.texto ? resto.texto : recortar(resto.texto),
  };
}

// `phoneNumberId` es el del número conectado: la app puede recibir los de otras cuentas.
export function leerEventos(body: unknown, phoneNumberId: string, ahoraMs: number): EventosMeta {
  const r: EventosMeta = { mensajes: [], fallas: [], bajas: [] };
  const raiz = objeto(body);
  if (raiz.object !== 'whatsapp_business_account') return r;
  for (const entrada of lista(raiz.entry)) {
    for (const cambio of lista(entrada.changes)) {
      const v = objeto(cambio.value);
      if (cambio.field === 'account_update') {
        const segundos = Number(entrada.time);
        if (v.event === 'PARTNER_REMOVED') {
          r.bajas.push({
            wabaId: String(objeto(v.waba_info).waba_id ?? entrada.id ?? ''),
            motivo: texto(objeto(v.disconnection_info).reason) ?? 'PARTNER_REMOVED',
            atMs: segundos > 0 ? segundos * 1000 : null,
          });
        }
        continue;
      }
      if (String(objeto(v.metadata).phone_number_id ?? '') !== phoneNumberId) continue;
      const contactos = lista(v.contacts);
      const suContacto = (m: Objeto) => contactos.find((c) => (c.wa_id && c.wa_id === m.from) || (c.user_id && c.user_id === m.from_user_id)) ?? {};
      if (cambio.field === 'messages') {
        r.mensajes.push(...lista(v.messages).map((m) => leerMensaje(m, false, suContacto(m), ahoraMs)).filter((m) => m !== null));
        for (const s of lista(v.statuses)) {
          if (s.status === 'failed' && texto(s.id)) r.fallas.push({ waId: String(s.id), codigo: Number(lista(s.errors)[0]?.code) || null });
        }
      }
      if (cambio.field === 'smb_message_echoes') {
        r.mensajes.push(...lista(v.message_echoes).map((m) => leerMensaje(m, true, {}, ahoraMs)).filter((m) => m !== null));
      }
    }
  }
  return r;
}
