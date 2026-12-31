import 'server-only';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { marcarAtencionYAvisar, numerosDe, PANEL_URL } from '@/lib/bot/leads';
import { detalleError, enviarAviso } from '@/lib/evolution';
import { motivoDeMeta } from './api';
import { apagarConexion } from './conexion';
import type { FallaDeEntrega } from './parseo';

// Meta acepta el envío y recién después avisa que no llegó.
export async function marcarFallas(fallas: FallaDeEntrega[]): Promise<void> {
  for (const { waId, codigo } of fallas) {
    const motivo = motivoDeMeta(codigo);
    const { data, error } = await supabaseAdmin()
      .from('fg_mensajes')
      .update({ estado: 'error', error: motivo })
      .eq('wa_id', waId)
      .eq('estado', 'ok')
      .neq('autor', 'cliente')
      .select('chat_id');
    if (error) throw new Error(`No pude marcar la falla de entrega: ${error.code}`);
    if (data?.length) await marcarAtencionYAvisar(data[0].chat_id, `No le llegó un mensaje: ${motivo}`);
  }
}

export async function avisarBaja(motivo: string): Promise<void> {
  if (!(await apagarConexion(motivo, 'desconectado'))) return;
  const texto = `🔌 *Se desconectó el WhatsApp de Fogoneros*\n\nEl bot no está contestando. Para volver a conectarlo entrá acá:\n${PANEL_URL}/whatsapp`;
  const resultados = await Promise.allSettled(numerosDe(process.env.AVISOS_ATENCION_A).map((n) => enviarAviso(n, texto)));
  resultados.forEach((r) => {
    if (r.status === 'rejected') console.error('[meta] no salió el aviso de desconexión', detalleError(r.reason));
  });
}
