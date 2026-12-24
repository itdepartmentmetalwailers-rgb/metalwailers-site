'use client';
import { useEffect, useRef } from 'react';
import { SERVICIOS, porFamilia } from '@/contenido/servicios';
import { Enlace } from './enlace';
import { Imagen } from './imagen';
import { Flecha } from './marca';
import s from './lista-servicios.module.css';

export function ListaServicios() {
  const zona = useRef<HTMLDivElement>(null), vuelo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const z = zona.current!, v = vuelo.current!;
    if (!matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)').matches) return;
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, actual = '';
    const paso = () => {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      v.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      raf = actual || Math.abs(tx - x) + Math.abs(ty - y) > 0.4 ? requestAnimationFrame(paso) : 0;
    };
    const mostrar = (slug: string) => { if (slug === actual) return; actual = slug; v.querySelectorAll<HTMLElement>('[data-slug]').forEach((e) => { e.dataset.va = String(e.dataset.slug === slug); }); };
    const mover = (e: PointerEvent) => {
      const r = z.getBoundingClientRect(), fila = (e.target as Element).closest<HTMLElement>('[data-fila]');
      tx = Math.min(e.clientX - r.left + 40, r.width - 320); ty = e.clientY - r.top - 190;
      if (!actual) { x = tx; y = ty; }
      mostrar(fila?.dataset.fila ?? ''); raf ||= requestAnimationFrame(paso);
    };
    const salir = () => mostrar('');
    z.addEventListener('pointermove', mover); z.addEventListener('pointerleave', salir); addEventListener('scroll', salir, { passive: true });
    return () => { cancelAnimationFrame(raf); z.removeEventListener('pointermove', mover); z.removeEventListener('pointerleave', salir); removeEventListener('scroll', salir); };
  }, []);

  return (
    <div ref={zona} className={s.zona}>
      {porFamilia.map((f) => (
        <section key={f.familia} className={`grilla ${s.familia}`} aria-labelledby={`familia-${f.familia}`} data-aparece>
          <h3 id={`familia-${f.familia}`} className={s.titulo}>{f.familia}</h3>
          <ul className={s.filas}>
            {f.servicios.map((x) => (
              <li key={x.slug}>
                <Enlace href={`/servicios/${x.slug}`} className={s.fila} data-fila={x.slug}>
                  <Imagen slug={x.slug} formato="4x5" alt="" sizes="56px" className={s.mini} />
                  <span className={s.nombre}>{x.nombre}</span><span className={s.linea}>{x.linea}</span>
                  <span className={s.circulo}><Flecha /></span>
                </Enlace>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div ref={vuelo} className={s.vuelo} aria-hidden="true">
        {SERVICIOS.map((x) => <div key={x.slug} data-slug={x.slug} data-va="false"><Imagen slug={x.slug} formato="4x5" alt="" sizes="300px" /></div>)}
      </div>
    </div>
  );
}
