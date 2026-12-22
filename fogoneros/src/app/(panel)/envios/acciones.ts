'use server';

import { z } from 'zod';
import type { Resultado } from '@/app/(panel)/acciones';
import { MEDIDAS, type EnvioReal } from '@/lib/envios/calculo';
import { hoyAR } from '@/lib/periodo';
import { exigirEquipo } from '@/lib/sesion';
import { supabaseAdmin } from '@/lib/supabase/admin';

const Nuevo = z.object({
  id: z.uuid(),
  localidad: z.string().trim().min(2).max(120),
  provincia: z.string().trim().min(2).max(60),
  km: z.number().int().min(0).max(5000),
  medida: z.enum(MEDIDAS as [EnvioReal['medida'] & string, ...(EnvioReal['medida'] & string)[]]).nullable(),
  via: z.enum(['propio', 'andreani']),
  monto: z.number().int().min(1000).max(5_000_000),
  fecha: z.iso.date(),
});

export async function anotarEnvio(datos: EnvioReal): Promise<Resultado> {
  const valor = Nuevo.safeParse(datos);
  if (!valor.success || valor.data.fecha > hoyAR()) return { ok: false, error: 'Revisá el monto y el día.' };
  const sesion = await exigirEquipo();
  if (!sesion.ok) return sesion;
  const { error } = await supabaseAdmin().from('fg_envios').insert({ ...valor.data, autor: sesion.nombre });
  return error ? { ok: false, error: 'No se pudo anotar. Probá de nuevo.' } : { ok: true };
}

export async function borrarEnvio(id: string): Promise<Resultado> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: 'No entendimos el pedido.' };
  const sesion = await exigirEquipo();
  if (!sesion.ok) return sesion;
  const { error } = await supabaseAdmin().from('fg_envios').delete().eq('id', id);
  return error ? { ok: false, error: 'No se pudo borrar. Probá de nuevo.' } : { ok: true };
}
