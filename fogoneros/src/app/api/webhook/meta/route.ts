import { after } from 'next/server';
import { ejecutarTarea, registrarEntrante, type Tarea } from '@/lib/bot/entrada';
import { tokenValido } from '@/lib/bot/token';
import { detalleError } from '@/lib/evolution';
import { conexionActiva } from '@/lib/meta/conexion';
import { avisarBaja, marcarFallas } from '@/lib/meta/novedades';
import { firmaValida, leerEventos } from '@/lib/meta/parseo';

export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  if (p.get('hub.mode') !== 'subscribe' || !tokenValido(p.get('hub.verify_token'), process.env.META_WA_VERIFY_TOKEN)) {
    return new Response('no autorizado', { status: 403 });
  }
  return new Response(p.get('hub.challenge') ?? '', { headers: { 'content-type': 'text/plain' } });
}

export async function POST(request: Request) {
  const inicioMs = Date.now();
  const crudo = await request.text();
  if (!firmaValida(crudo, request.headers.get('x-hub-signature-256'), process.env.META_WA_APP_SECRET?.trim())) {
    return Response.json({ error: 'no autorizado' }, { status: 401 });
  }

  try {
    const conexion = await conexionActiva();
    if (!conexion) return Response.json({ ok: true });
    const eventos = leerEventos(JSON.parse(crudo), conexion.phoneNumberId, inicioMs);
    const tareas: Tarea[] = [];
    for (const mensaje of eventos.mensajes) {
      const tarea = await registrarEntrante(mensaje, inicioMs);
      if (tarea) tareas.push(tarea);
    }
    await marcarFallas(eventos.fallas);
    for (const baja of eventos.bajas) {
      // Meta reintenta hasta 7 días: una baja vieja no puede apagar una conexión nueva.
      const vieja = baja.atMs !== null && baja.atMs < Date.parse(conexion.conectadoAt);
      if (baja.wabaId === conexion.wabaId && !vieja) await avisarBaja(baja.motivo);
    }
    if (tareas.length > 0) after(() => Promise.all(tareas.map(ejecutarTarea)));
  } catch (error) {
    // Con un 500 Meta reintenta, y guardar es idempotente por wa_id.
    console.error('[webhook meta] no pude registrar el evento', detalleError(error));
    return Response.json({ error: 'reintentar' }, { status: 500 });
  }
  return Response.json({ ok: true });
}
