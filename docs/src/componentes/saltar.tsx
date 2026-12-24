'use client';
import type { ComponentProps } from 'react';
import { saltarA } from '@/lib/desplazamiento';

// Un ancla común deja en el historial una entrada que Next no sabe volver a mostrar: después de tocar un enlace, "atrás"
// cambia la dirección y la página sigue siendo la otra.
export const Saltar = ({ a, ...p }: { a: string } & Omit<ComponentProps<'a'>, 'href' | 'onClick'>) => <a {...p} href={`#${a}`} onClick={(e) => { if (saltarA(a)) e.preventDefault(); }} />;
