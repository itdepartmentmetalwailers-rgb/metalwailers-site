import 'server-only';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { BUCKET } from '@/lib/tipos';

const VIDA_MATERIAL_S = 24 * 60 * 60;
const REUSO_MATERIAL_MS = 12 * 60 * 60 * 1000;
const material = new Map<string, { url: string; hasta: number }>();

// Flyers, catálogo y audio de bienvenida: es lo que el bot le manda a todo el mundo.
export function esMaterial(path: string): boolean {
  return path.startsWith('catalogo/') || path.startsWith('bienvenida/');
}

// Una URL firmada nueva es otra URL para el navegador y el CDN: baja el archivo entero otra vez.
// El plan gratis da 5 GB de bajada por mes, así que el material repite la misma URL. Lo que
// mandan los clientes no pasa por acá: sigue con firmas de 15 minutos.
export async function firmarMaterial(path: string, ahoraMs = Date.now()): Promise<string | null> {
  const guardada = material.get(path);
  if (guardada && guardada.hasta > ahoraMs) return guardada.url;
  const { data, error } = await supabaseAdmin().storage.from(BUCKET).createSignedUrl(path, VIDA_MATERIAL_S);
  if (error || !data?.signedUrl) return null;
  material.set(path, { url: data.signedUrl, hasta: ahoraMs + REUSO_MATERIAL_MS });
  return data.signedUrl;
}
