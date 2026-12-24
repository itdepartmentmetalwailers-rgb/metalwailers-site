'use client';
import { useEffect, useRef } from 'react';
import s from './camino.module.css';

const PASOS = [
  { nombre: 'Diseño', texto: 'Partimos de tu plano, de una foto o de una idea, y vemos juntos el material y el proceso.' },
  { nombre: 'Fabricación', texto: 'Corte, plegado, curvado, soldadura y pintura en el mismo taller, con máquinas CNC.' },
  { nombre: 'Control', texto: 'Verificamos medidas, material y terminación en cada etapa.' },
  { nombre: 'Entrega', texto: 'Una pieza o una serie completa, como la pediste.' },
];

export function Camino() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const e = ref.current!, pasos = [...e.querySelectorAll<HTMLElement>('li')];
    let pedido = 0;
    const leer = () => {
      pedido = 0;
      const r = e.getBoundingClientRect(), k = Math.min(1, Math.max(0, (innerHeight * 0.82 - r.top) / (r.height * 0.86)));
      e.style.setProperty('--k', k.toFixed(4));
      pasos.forEach((p, i) => { p.dataset.va = String(k > (i + 0.12) / pasos.length); });
    };
    const pedir = () => { pedido ||= requestAnimationFrame(leer); };
    leer(); addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir);
    return () => { cancelAnimationFrame(pedido); removeEventListener('scroll', pedir); removeEventListener('resize', pedir); };
  }, []);
  return (
    <section ref={ref} className={`oscuro seccion ${s.camino}`} data-tema="oscuro">
      <div className="caja">
        <h2 className="t2" data-aparece>Cómo trabajamos</h2>
        <div className={s.recorrido}>
          <div className={s.linea} aria-hidden="true"><i /><b /></div>
          <ol>{PASOS.map((p) => <li key={p.nombre} data-va="true"><h3 className="t3">{p.nombre}</h3><p>{p.texto}</p></li>)}</ol>
        </div>
      </div>
    </section>
  );
}
