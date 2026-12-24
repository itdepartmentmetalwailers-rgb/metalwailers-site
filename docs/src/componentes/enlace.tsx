'use client';
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { tocoWhatsApp } from '@/lib/medicion';
import { SALUDO, enlaceWhatsApp } from '@/lib/datos';

// Todo enlace interno pasa por acá: el tipo "corte" es lo que dispara la transición diagonal entre páginas.
export const Enlace = (p: ComponentProps<typeof Link>) => <Link transitionTypes={['corte']} {...p} />;

export function WhatsApp({ texto = SALUDO, lugar, ...p }: { texto?: string; lugar: string } & Omit<ComponentProps<'a'>, 'href'>) {
  return <a {...p} href={enlaceWhatsApp(texto)} target="_blank" rel="noopener" onClick={(e) => { tocoWhatsApp(lugar); p.onClick?.(e); }} />;
}
