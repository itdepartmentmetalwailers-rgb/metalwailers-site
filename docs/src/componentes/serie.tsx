'use client';
import { useEffect, useRef, useState } from 'react';
import type { Serie as Escena } from '@/cine/serie';
import { pintura } from '@/lib/pintura';
import { Imagen } from './imagen';
import s from './serie.module.css';

const aCantidad = (v: number, tope: number) => Math.round(tope ** (v / 100));

export function Serie() {
  const seccion = useRef<HTMLElement>(null), lienzo = useRef<HTMLCanvasElement>(null), escena = useRef<Escena | null>(null), tocada = useRef(false);
  const [tope, setTope] = useState(400), [valor, setValor] = useState(0);
  const n = aCantidad(valor, tope);

  useEffect(() => {
    if (document.documentElement.dataset.cine !== 'si') return;
    const sec = seccion.current!, l = lienzo.current!;
    let vivo = true, adentro = false, pidio = false, frente = false, mostro = false, marcha = 0;
    const celu = !matchMedia('(pointer: fine)').matches, max = celu ? 100 : 400;
    const medir = () => { if (l.isConnected) escena.current?.medir(l.clientWidth, l.clientHeight); };
    const demo = () => {
      if (mostro || !frente || !escena.current?.listo) return;
      mostro = true;
      const t0 = performance.now();
      const paso = (t: number) => { if (tocada.current || !vivo) return; const k = Math.min(1, (t - t0) / 2600), v = 62 * (1 - (1 - k) ** 3); setValor(v); escena.current?.cantidad(aCantidad(v, max)); if (k < 1) marcha = requestAnimationFrame(paso); };
      marcha = requestAnimationFrame(paso);
    };
    const cargar = async () => {
      const { Serie: E } = await import('@/cine/serie');
      if (!vivo) return;
      const e = new E(l, celu ? 'bajo' : (navigator.hardwareConcurrency ?? 4) >= 6 ? 'alto' : 'medio', max);
      escena.current = e; setTope(max); medir(); e.pintar(pintura.color());
      if (!(await e.preparar()) || !vivo) return;
      sec.dataset.lista = 'si';
      if (adentro) e.correr();
      demo();
    };
    const cerca = new IntersectionObserver(([e]) => { if (e.isIntersecting && !pidio) { pidio = true; void cargar().catch(rendirse); } }, { rootMargin: '70% 0px' });
    const visible = new IntersectionObserver(([e]) => { adentro = e.isIntersecting; if (!adentro) escena.current?.pausar(); else if (escena.current?.listo) escena.current.correr(); });
    const llega = new IntersectionObserver(([e]) => { frente = e.isIntersecting; demo(); }, { threshold: 0.45 });
    const mover = (e: PointerEvent) => { if (e.pointerType === 'mouse') { const r = sec.getBoundingClientRect(); escena.current?.mirar(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1); } };
    const rendirse = () => { escena.current?.soltar(); escena.current = null; sec.dataset.lista = 'no'; };
    const perdido = (e: Event) => { e.preventDefault(); rendirse(); };
    cerca.observe(sec); visible.observe(sec); llega.observe(l);
    const ro = new ResizeObserver(medir); ro.observe(l);
    // Las piezas salen del color que se eligió en el recorrido.
    const despintar = pintura.suscribir(() => escena.current?.pintar(pintura.color()));
    sec.addEventListener('pointermove', mover, { passive: true }); l.addEventListener('webglcontextlost', perdido);
    return () => { vivo = false; despintar(); cancelAnimationFrame(marcha); [cerca, visible, llega].forEach((o) => o.disconnect()); ro.disconnect(); sec.removeEventListener('pointermove', mover); l.removeEventListener('webglcontextlost', perdido); escena.current?.soltar(); escena.current = null; };
  }, []);

  return (
    <section ref={seccion} className={`oscuro ${s.serie}`} data-tema="oscuro">
      <Imagen slug="familia-de-piezas" formato="16x9" celu="4x5" alt="Varias piezas de chapa cortadas, plegadas y pintadas, una al lado de la otra" sizes="100vw" className={s.fija} />
      <canvas ref={lienzo} className={s.lienzo} aria-hidden="true" />
      <div className={`caja ${s.letra}`}>
        <div data-aparece><h2 className="t2">De una pieza a una serie.</h2><p className={`bajada ${s.bajada}`}>Controlamos medidas, material y terminación en cada etapa.</p></div>
        <div className={s.control} data-aparta>
          <output className={s.cuenta} htmlFor="cantidad-de-piezas"><b>{n}</b> {n === 1 ? 'pieza' : 'piezas'}</output>
          <input id="cantidad-de-piezas" type="range" min={0} max={100} step={0.5} value={valor} aria-label="Cantidad de piezas" aria-valuetext={`${n} ${n === 1 ? 'pieza' : 'piezas'}`} style={{ '--v': `${valor}%` } as React.CSSProperties}
            onPointerDown={() => { tocada.current = true; }} onKeyDown={() => { tocada.current = true; }} onChange={(e) => { tocada.current = true; const v = Number(e.target.value); setValor(v); escena.current?.cantidad(aCantidad(v, tope)); }} />
        </div>
      </div>
    </section>
  );
}
