import type { Chat } from '@/lib/tipos';

// El saludo de Año Nuevo (Manuel, 31/12/2026): desde el 1/1 a las 9:00, de a uno y con 2 a 5
// minutos entre cada uno, porque sale por la conexión de QR. Las decisiones, sin base ni red.

export const DESDE = Date.parse('2027-01-01T09:00:00-03:00');
export const HASTA = Date.parse('2027-01-02T22:00:00-03:00');
const HORA_DESDE = 9;
const HORA_HASTA = 22;

const PAUSA_MIN_S = 120;
const PAUSA_MAX_S = 300;
/** Con tantos envíos fallidos seguidos el problema es la línea: insistir la quema más. */
export const FALLAS_PARA_FRENAR = 4;
/** No se corta una charla que está pasando ahora: queda para más tarde. */
const CHARLA_VIVA_MS = 60 * 60 * 1000;

const TEXTOS = [
  'Feliz año nuevo! Que este 2027 el fuego se prenda en tu casa\n\nSi querés arrancar el año con tu fogonero, respondeme y elegimos el tuyo',
  'Feliz 2027! Te deseamos un año de buenos asados con los tuyos\n\nCuando quieras elegir tu fogonero respondeme por acá y lo vemos',
  'Feliz año! Que el 2027 te encuentre con buena compañía y buen fuego\n\nSi seguís con ganas de tu fogonero, respondeme y te ayudo a elegirlo',
  'Muy feliz año nuevo! Gracias por escribirnos este año\n\nSi querés que el próximo asado sea en tu fogonero, respondeme y elegimos el tuyo',
];
export const textoDelSaludo = (orden: number) => TEXTOS[orden % TEXTOS.length];

export const pausaAlAzar = (azar = Math.random()) => Math.round(PAUSA_MIN_S + azar * (PAUSA_MAX_S - PAUSA_MIN_S));

export function enFecha(ahora: Date): boolean {
  const ms = ahora.getTime();
  // Argentina es UTC-3 todo el año.
  const hora = new Date(ms - 3 * 60 * 60 * 1000).getUTCHours();
  return ms >= DESDE && ms < HASTA && hora >= HORA_DESDE && hora < HORA_HASTA;
}

/** Cuánto falta para el próximo, contando desde que arrancó el último. */
export function espera(ultimo: { tomado_at: string | null; pausa_s: number | null } | null, ahora: Date): number {
  if (!ultimo?.tomado_at) return 0;
  return Math.max(0, Date.parse(ultimo.tomado_at) + (ultimo.pausa_s ?? PAUSA_MAX_S) * 1000 - ahora.getTime());
}

export type ParaSaludar = Pick<
  Chat,
  'id' | 'jid' | 'telefono' | 'nombre' | 'etiqueta' | 'etiquetas' | 'venta_at' | 'venta_sugerida_at' | 'venta_sugerida_no_at' | 'perdido_at' | 'pendiente' | 'ultimo_at'
>;

/** La lista se armó la noche anterior: acá se mira lo que cambió. */
export function queHacer(chat: ParaSaludar, armadoAt: string, ahora: Date): 'mandar' | 'despues' | { saltear: string } {
  const tiene = (e: 'vendido' | 'coordinando' | 'descartado') => chat.etiqueta === e || (chat.etiquetas ?? []).includes(e);
  if (chat.venta_at || tiene('vendido') || tiene('coordinando')) return { saltear: 'ya compró' };
  if (chat.venta_sugerida_at && !chat.venta_sugerida_no_at) return { saltear: 'parece que ya compró' };
  // Los que se cerraron solos por no contestar siguen en la lista: cuenta sólo lo que pasó después de armarla.
  if (chat.perdido_at && Date.parse(chat.perdido_at) > Date.parse(armadoAt)) return { saltear: 'dijo que no' };
  if (chat.pendiente) return 'despues';
  if (chat.ultimo_at && ahora.getTime() - Date.parse(chat.ultimo_at) < CHARLA_VIVA_MS) return 'despues';
  return 'mandar';
}
