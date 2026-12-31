'use server';

import { z } from 'zod';
import { consultarVinculacion, desvincular, estadoVinculacion, iniciarVinculacion } from '@/lib/vinculacion';
import { conectarNumero } from '@/lib/meta/alta';
import { exigirEquipo } from '@/lib/sesion';
import type { EstadoWhatsapp } from '@/lib/tipos';
import type { Resultado } from '../acciones';

type Vinculo = { estado: EstadoWhatsapp; qr: string | null; numero: string | null };

const SIN_RESPUESTA = 'No pudimos comunicarnos con WhatsApp. Probá de nuevo en un rato.';

const DatosDeMeta = z.object({ code: z.string().min(10).max(2000), waba: z.string().regex(/^\d{5,25}$/).nullable() });

export async function conectarConMeta(datos: { code: string; waba: string | null }): Promise<Resultado<{ numero: string }>> {
  const leidos = DatosDeMeta.safeParse(datos);
  if (!leidos.success) return { ok: false, error: 'Meta no terminó la conexión. Probá de nuevo.' };
  const sesion = await exigirEquipo();
  if (!sesion.ok) return sesion;
  try {
    return await conectarNumero(leidos.data.code, leidos.data.waba);
  } catch {
    return { ok: false, error: SIN_RESPUESTA };
  }
}

export async function generarQr(): Promise<Resultado<Vinculo>> {
  const sesion = await exigirEquipo();
  if (!sesion.ok) return sesion;
  try {
    const r = await iniciarVinculacion();
    return { ok: true, ...r };
  } catch {
    return { ok: false, error: SIN_RESPUESTA };
  }
}

export async function consultarQr(): Promise<Resultado<Vinculo>> {
  const sesion = await exigirEquipo();
  if (!sesion.ok) return sesion;
  try {
    const r = await consultarVinculacion();
    return { ok: true, ...r };
  } catch {
    return { ok: false, error: SIN_RESPUESTA };
  }
}

export async function revisarEstado(): Promise<Resultado<{ estado: EstadoWhatsapp; numero: string | null }>> {
  const sesion = await exigirEquipo();
  if (!sesion.ok) return sesion;
  try {
    const r = await estadoVinculacion();
    return { ok: true, ...r };
  } catch {
    return { ok: false, error: SIN_RESPUESTA };
  }
}

export async function quitarVinculo(): Promise<Resultado> {
  const sesion = await exigirEquipo();
  if (!sesion.ok) return sesion;
  try {
    await desvincular();
    return { ok: true };
  } catch {
    return { ok: false, error: SIN_RESPUESTA };
  }
}
