import 'server-only';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { BUCKET } from '@/lib/tipos';

// El plan gratis de Supabase corta en 1 GB de archivos.
const MB = 1024 * 1024;
export const TOPE_BYTES = 850 * MB;
export const OBJETIVO_BYTES = 750 * MB;
const POR_VUELTA = 500;
const POR_BORRADO = 100;

export type Limpieza = { borrados: number; bytes: number; motivos: Record<string, number> };

export async function limpiarMedios(): Promise<Limpieza> {
  const db = supabaseAdmin();
  const { data, error } = await db.rpc('fg_vencer_medios', { p_tope: TOPE_BYTES, p_objetivo: OBJETIVO_BYTES, p_limite: POR_VUELTA });
  if (error) throw new Error(`No pude elegir qué limpiar: ${error.code}`);

  const filas = (data ?? []) as { ruta: string; motivo: string; bytes: number }[];
  const resumen: Limpieza = { borrados: 0, bytes: 0, motivos: {} };
  for (let i = 0; i < filas.length; i += POR_BORRADO) {
    const lote = filas.slice(i, i + POR_BORRADO);
    const { error: falla } = await db.storage.from(BUCKET).remove(lote.map((f) => f.ruta));
    if (falla) throw new Error(`Storage no borró un lote: ${falla.name}`);
    for (const f of lote) {
      resumen.borrados += 1;
      resumen.bytes += Number(f.bytes);
      resumen.motivos[f.motivo] = (resumen.motivos[f.motivo] ?? 0) + 1;
    }
  }
  return resumen;
}
