'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { FAMILIAS, SERVICIOS } from '@/contenido/servicios';
import { Enlace } from './enlace';
import { Imagen } from './imagen';
import { Flecha } from './marca';
import s from './catalogo.module.css';

const TODOS = 'Todos';

export function Catalogo() {
  const lista = useRef<HTMLUListElement>(null), antes = useRef(new Map<string, DOMRect>());
  const [familia, setFamilia] = useState<string>(TODOS);
  const va = (f: string) => familia === TODOS || familia === f;
  const filas = () => [...lista.current!.querySelectorAll<HTMLElement>('li')];

  const elegir = (f: string) => {
    if (f === familia) return;
    antes.current = new Map(filas().filter((e) => !e.hidden).map((e) => [e.dataset.slug!, e.getBoundingClientRect()]));
    setFamilia(f);
  };
  useLayoutEffect(() => {
    if (!antes.current.size || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const e of filas()) {
      if (e.hidden) continue;
      const a = antes.current.get(e.dataset.slug!), b = e.getBoundingClientRect();
      if (b.top > innerHeight * 1.6 && (!a || a.top > innerHeight)) continue;
      const op = { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' };
      if (a) e.animate({ transform: [`translateY(${a.top - b.top}px)`, 'none'] }, op);
      else e.animate({ opacity: [0, 1], transform: ['translateY(16px)', 'none'] }, op);
    }
  }, [familia]);

  return (
    <>
      <div className={s.filtro} role="group" aria-label="Filtrar por tipo de proceso">
        {[TODOS, ...FAMILIAS].map((f) => <button key={f} aria-pressed={familia === f} onClick={() => elegir(f)}>{f}</button>)}
      </div>
      <p className="solo-lector" role="status">{SERVICIOS.filter((x) => va(x.familia)).length} servicios</p>
      <ul ref={lista} className={s.lista}>
        {SERVICIOS.map((x, i) => (
          <li key={x.slug} data-slug={x.slug} hidden={!va(x.familia)}>
            <Enlace href={`/servicios/${x.slug}`} className={s.fila}>
              <Imagen slug={x.slug} formato="4x5" alt="" sizes="(min-width: 900px) 220px, 112px" className={s.foto} prioridad={i < 2} />
              <span className={s.letra}><h2 className={s.nombre}>{x.nombre}</h2><span className={s.linea}>{x.linea}</span></span>
              <span className={s.ideal}>{x.ideal.map((y) => <span key={y}>{y}</span>)}</span>
              <span className={s.circulo}><Flecha /></span>
            </Enlace>
          </li>
        ))}
      </ul>
    </>
  );
}
