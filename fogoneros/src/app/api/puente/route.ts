import { supabaseAdmin } from '@/lib/supabase/admin';

const ANUNCIOS = ['medidas', 'errores', 'cinco', 'fabrica'];
const EVENTOS = ['vista', 'toque', 'otra'];

// Cuenta quién llega a public/anuncio y quién toca el botón: es lo que muestra si la gente se
// pierde antes o después de WhatsApp. Es pública, así que sólo suma y sólo acepta lo conocido.
export async function POST(request: Request) {
  const q = new URL(request.url).searchParams;
  const anuncio = q.get('a') ?? '';
  const evento = q.get('e') ?? '';
  if (!ANUNCIOS.includes(anuncio) || !EVENTOS.includes(evento)) return new Response(null, { status: 400 });
  const { error } = await supabaseAdmin().rpc('fg_contar_puente', { p_anuncio: anuncio, p_evento: evento });
  if (error) console.error('[puente] no pude contar', { codigo: error.code });
  return new Response(null, { status: 204 });
}
