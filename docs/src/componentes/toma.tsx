'use client';
import { useEffect, useRef, useState } from 'react';
import type { Cine } from '@/cine/cine';
import type { ClaveToma } from '@/cine/medidas';
import { sonido } from '@/cine/sonido';
import s from './toma.module.css';

const DURA = 5600;
const parejo = (k: number) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

export function Toma({ clave, texto }: { clave: ClaveToma; texto: string }) {
  const seccion = useRef<HTMLElement>(null), lienzo = useRef<HTMLCanvasElement>(null), cine = useRef<Cine | null>(null), marcha = useRef(0);
  const [k, setK] = useState(0);
  const frenar = () => { cancelAnimationFrame(marcha.current); marcha.current = 0; };
  const llevar = (v: number) => { setK(v); cine.current?.irAvance(v); };

  useEffect(() => {
    if (document.documentElement.dataset.cine !== 'si') return;
    const sec = seccion.current!, l = lienzo.current!;
    let vivo = true, adentro = false, enfocada = false, pidio = false, salio = false;
    const medir = () => { if (l.isConnected) cine.current?.medir(l.clientWidth, l.clientHeight); };
    const rodar = () => {
      if (salio || !cine.current?.listo) return;
      salio = true;
      const t0 = performance.now();
      const paso = (t: number) => { const v = Math.min(1, Math.max(0, (t - t0) / DURA)); setK(v); cine.current?.irAvance(parejo(v)); marcha.current = v < 1 ? requestAnimationFrame(paso) : 0; };
      marcha.current = requestAnimationFrame(paso);
    };
    const cargar = async () => {
      const { Cine: C } = await import('@/cine/cine');
      if (!vivo) return;
      const c = new C({ lienzo: l, nivel: matchMedia('(pointer: fine)').matches ? 'medio' : 'bajo', toma: clave, alLento: rendirse });
      cine.current = c; c.alCuadro = sonido.seguir; medir();
      if (!(await c.preparar()) || !vivo) return;
      sec.dataset.lista = 'si';
      if (adentro) { sonido.conectar(c); c.correr(); }
      if (enfocada) rodar();
    };
    const cerca = new IntersectionObserver(([e]) => { if (e.isIntersecting && !pidio) { pidio = true; void cargar().catch(rendirse); } }, { rootMargin: '60% 0px' });
    const visible = new IntersectionObserver(([e]) => {
      adentro = e.isIntersecting; const c = cine.current; if (!c?.listo) return;
      if (adentro) { sonido.conectar(c); c.correr(); } else { c.pausar(); sonido.conectar(null); }
    });
    const centro = new IntersectionObserver(([e]) => { enfocada = e.isIntersecting; if (enfocada) rodar(); }, { threshold: 0.55 });
    const mover = (e: PointerEvent) => { if (e.pointerType === 'mouse') { const r = l.getBoundingClientRect(); cine.current?.mirar(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1); } };
    const rendirse = () => { cancelAnimationFrame(marcha.current); sonido.conectar(null); cine.current?.soltar(); cine.current = null; sec.dataset.lista = 'no'; };
    const perdido = (e: Event) => { e.preventDefault(); rendirse(); };
    [cerca, visible].forEach((o) => o.observe(sec)); centro.observe(l);
    const ro = new ResizeObserver(medir); ro.observe(l);
    sec.addEventListener('pointermove', mover, { passive: true }); l.addEventListener('webglcontextlost', perdido);
    return () => { vivo = false; cancelAnimationFrame(marcha.current); [cerca, visible, centro].forEach((o) => o.disconnect()); ro.disconnect(); sec.removeEventListener('pointermove', mover); l.removeEventListener('webglcontextlost', perdido); sonido.conectar(null); cine.current?.soltar(); cine.current = null; };
  }, [clave]);

  return (
    <section ref={seccion} className={`oscuro ${s.toma}`} data-tema="oscuro" aria-label="El proceso, paso a paso">
      <canvas ref={lienzo} className={s.lienzo} aria-hidden="true" />
      <div className={`caja ${s.letra}`}>
        <p className="t3">{texto}</p>
        <input data-aparta type="range" min={0} max={1} step={0.002} value={k} aria-label="Avance del proceso" aria-valuetext={`${Math.round(k * 100)} por ciento`} style={{ '--v': `${k * 100}%` } as React.CSSProperties} className={s.mando}
          onPointerDown={frenar} onKeyDown={frenar} onChange={(e) => { frenar(); llevar(Number(e.target.value)); }} />
      </div>
    </section>
  );
}
