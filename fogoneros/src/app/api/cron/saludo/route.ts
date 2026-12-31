import { pasadaSaludo } from '@/lib/bot/saludo';
import { tokenValido } from '@/lib/bot/token';
import { detalleError } from '@/lib/evolution';

// Vercel lo llama cada minuto el 1 y el 2 de enero; fuera de la fecha (saludo-regla.ts) no hace nada.
export async function GET(request: Request) {
  const autorizacion = request.headers.get('authorization') ?? '';
  const token = autorizacion.startsWith('Bearer ') ? autorizacion.slice(7) : null;
  if (!tokenValido(token, process.env.CRON_SECRET)) {
    return Response.json({ error: 'no autorizado' }, { status: 401 });
  }
  try {
    const resultado = await pasadaSaludo();
    if (resultado === 'frenado') console.error('[saludo] frenado: fallaron varios seguidos');
    else console.log('[saludo]', resultado);
    return Response.json({ ok: true, resultado });
  } catch (error) {
    console.error('[saludo] falló la pasada', detalleError(error));
    return Response.json({ error: 'falló el saludo' }, { status: 500 });
  }
}
