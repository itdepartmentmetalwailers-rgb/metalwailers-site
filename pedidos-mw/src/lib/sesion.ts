import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE = 'mw_pedidos';
const UN_MES = 60 * 60 * 24 * 30;

function firma(): string {
  const clave = process.env.MW_PEDIDOS_CLAVE;
  const secreto = process.env.MW_PEDIDOS_SECRETO;
  if (!clave || !secreto) throw new Error('Faltan MW_PEDIDOS_CLAVE o MW_PEDIDOS_SECRETO');
  return createHmac('sha256', secreto).update(clave).digest('hex');
}

function iguales(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function claveCorrecta(intento: string): boolean {
  const clave = process.env.MW_PEDIDOS_CLAVE ?? '';
  const limpio = intento.trim().toLowerCase();
  return clave.length > 0 && iguales(createHmac('sha256', 'c').update(limpio).digest('hex'), createHmac('sha256', 'c').update(clave.toLowerCase()).digest('hex'));
}

export async function haySesion(): Promise<boolean> {
  const valor = (await cookies()).get(COOKIE)?.value;
  return valor != null && iguales(valor, firma());
}

export async function abrirSesion(): Promise<void> {
  (await cookies()).set(COOKIE, firma(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: UN_MES });
}

export async function cerrarSesion(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
