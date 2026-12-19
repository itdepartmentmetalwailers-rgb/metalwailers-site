import { tokenValido } from '@/lib/bot/token';
import { detalleError } from '@/lib/evolution';
import { limpiarMedios } from '@/lib/limpieza';

export async function GET(request: Request) {
  const autorizacion = request.headers.get('authorization') ?? '';
  const token = autorizacion.startsWith('Bearer ') ? autorizacion.slice(7) : null;
  if (!tokenValido(token, process.env.CRON_SECRET)) {
    return Response.json({ error: 'no autorizado' }, { status: 401 });
  }

  try {
    const resumen = await limpiarMedios();
    console.log('[limpieza]', resumen);
    return Response.json({ ok: true, ...resumen });
  } catch (error) {
    console.error('[limpieza] falló', detalleError(error));
    return Response.json({ error: 'falló la limpieza' }, { status: 500 });
  }
}
