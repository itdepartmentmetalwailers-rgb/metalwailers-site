import type { ReactNode } from 'react';
import { Imagen } from './imagen';
import s from './tapa.module.css';

export const Tapa = ({ slug, alt, children }: { slug: string; alt: string; children: ReactNode }) => (
  <section className={`oscuro ${s.tapa}`} data-tema="oscuro" data-suelto>
    <Imagen slug={slug} formato="16x9" celu="4x5" alt={alt} sizes="100vw" prioridad className={s.foto} />
    <div className={`caja ${s.letra}`}>{children}</div>
  </section>
);
