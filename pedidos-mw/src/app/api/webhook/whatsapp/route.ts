import { timingSafeEqual } from 'node:crypto';
import { clasificar } from '@/lib/clasificador';
import { almacen } from '@/lib/entrada-base';
import { procesar } from '@/lib/procesar';
import { hoyEnArgentina } from '@/lib/pedidos';
import { transcribir } from '@/lib/transcribir';
import { descargarMedia } from '@/lib/whatsapp';

export const maxDuration = 60;

function autorizado(req: Request): boolean {
  const esperado = process.env.MW_WA_WEBHOOK_TOKEN ?? '';
  const recibido = req.headers.get('x-mw-token') ?? '';
  if (esperado.length < 32 || recibido.length !== esperado.length) return false;
  return timingSafeEqual(Buffer.from(recibido), Buffer.from(esperado));
}

export async function POST(req: Request) {
  if (!autorizado(req)) return new Response(null, { status: 401 });
  let cuerpo: unknown;
  try {
    cuerpo = await req.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  try {
    await procesar(cuerpo, {
      almacen,
      clasificar,
      descargar: descargarMedia,
      transcribir,
      ahora: () => new Date(),
      id: () => crypto.randomUUID(),
      hoy: hoyEnArgentina,
    });
    return Response.json({ ok: true });
  } catch (e) {
    console.error('[webhook whatsapp]', e instanceof Error ? e.message : e);
    return new Response(null, { status: 500 });
  }
}
