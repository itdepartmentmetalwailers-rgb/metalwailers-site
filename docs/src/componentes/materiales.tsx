'use client';
import { useEffect, useRef, useState } from 'react';
import type { Placa } from '@/cine/placa';
import { WhatsApp } from './enlace';
import { Imagen } from './imagen';
import { Flecha } from './marca';
import s from './materiales.module.css';

const TIPOS = ['Hierro', 'Acero inoxidable'] as const;

export function Materiales() {
  const seccion = useRef<HTMLElement>(null), lienzo = useRef<HTMLCanvasElement>(null), placa = useRef<Placa | null>(null);
  const [tipo, setTipo] = useState(0);
  const elegir = (i: number) => { setTipo(i); placa.current?.tipo(i); };

  useEffect(() => {
    const sec = seccion.current!, l = lienzo.current!;
    let vivo = true;
    const cerca = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      cerca.disconnect();
      void Promise.all([import('@/cine/placa'), document.fonts.ready]).then(([{ Placa: P }]) => {
        if (!vivo) return;
        placa.current = new P(l, [...TIPOS], getComputedStyle(document.documentElement).getPropertyValue('--f-titulo')); sec.dataset.lista = 'si';
      }).catch(() => { sec.dataset.lista = 'no'; });
    }, { rootMargin: '40% 0px' });
    cerca.observe(sec);
    const mover = (e: PointerEvent) => { const r = l.getBoundingClientRect(); placa.current?.mirar((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height); };
    // En el celular no hay puntero: el brillo lo mueve el desplazamiento.
    const rodar = () => { if (matchMedia('(hover: hover)').matches) return; const r = l.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const k = 1 - (r.top + r.height / 2) / innerHeight; placa.current?.mirar(0.12 + k * 0.76, 0.62); };
    const perdido = () => { placa.current?.soltar(); placa.current = null; sec.dataset.lista = 'no'; };
    const ro = new ResizeObserver(() => placa.current?.medir()); ro.observe(l);
    l.addEventListener('webglcontextlost', perdido);
    sec.addEventListener('pointermove', mover, { passive: true }); addEventListener('scroll', rodar, { passive: true });
    return () => { vivo = false; cerca.disconnect(); ro.disconnect(); sec.removeEventListener('pointermove', mover); removeEventListener('scroll', rodar); l.removeEventListener('webglcontextlost', perdido); placa.current?.soltar(); placa.current = null; };
  }, []);

  return (
    <section ref={seccion} className={`claro seccion ${s.materiales}`} data-tema="claro">
      <div className={`caja grilla ${s.grilla}`}>
        <div className={s.letra} data-aparece>
          <h2 className="t2">Hierro, acero inoxidable y otros metales.</h2>
          <div className={s.tipos} role="radiogroup" aria-label="Material" data-i={tipo}>
            {TIPOS.map((t, i) => (
              <button key={t} role="radio" aria-checked={tipo === i} tabIndex={tipo === i ? 0 : -1} onClick={() => elegir(i)}
                onKeyDown={(e) => { if (!/^Arrow/.test(e.key)) return; e.preventDefault(); elegir(1 - i); (e.currentTarget.parentElement!.querySelectorAll('button')[1 - i] as HTMLElement).focus(); }}>{t}</button>
            ))}
          </div>
          <WhatsApp lugar="materiales" texto="Hola, quiero consultar por una pieza en otro material." className="enlace"><span>Consultar por otro material</span><Flecha /></WhatsApp>
        </div>
        <div className={s.muestra} data-aparece style={{ '--i': 1 } as React.CSSProperties}>
          <canvas ref={lienzo} className={s.lienzo} role="img" aria-label={`Muestra de chapa de ${TIPOS[tipo].toLowerCase()}`} />
          <Imagen slug="materiales" formato="16x9" alt="Muestras de chapa de hierro y de acero inoxidable" sizes="(min-width: 900px) 720px, 100vw" className={s.fija} />
        </div>
      </div>
    </section>
  );
}
