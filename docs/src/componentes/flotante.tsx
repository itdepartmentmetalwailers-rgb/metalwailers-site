'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { WhatsApp } from './enlace';
import { GlifoWhatsApp } from './marca';
import s from './flotante.module.css';

export function Flotante() {
  const ruta = usePathname();
  const ref = useRef<HTMLAnchorElement>(null);
  const va = ruta !== '/contacto';

  useEffect(() => {
    const e = ref.current;
    if (!e) return;
    let antes = scrollY, bajando = false, pedido = 0;
    const cierre = document.querySelector('[data-cierre]') ?? document.querySelector('footer'), portada = document.querySelector('[data-portada]'), mandos = [...document.querySelectorAll('[data-aparta]')], filas = [...document.querySelectorAll('main li a, main summary')];
    const pisa = (m: Element, ancho = 84) => { const r = m.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth - ancho && r.bottom > innerHeight - 88 && r.top < innerHeight - 8; };
    const leer = () => {
      pedido = 0;
      const y = scrollY, alCierre = cierre ? cierre.getBoundingClientRect().top < innerHeight * 0.55 : false, sobreFila = filas.some((f) => pisa(f, 190));
      e.dataset.a = (portada ? portada.getBoundingClientRect().bottom < 60 : y > innerHeight * 0.6) && !alCierre && !mandos.some((m) => pisa(m)) ? 'si' : 'no';
      e.tabIndex = e.dataset.a === 'si' ? 0 : -1;
      if (Math.abs(y - antes) > 6) { bajando = y > antes; antes = y; }
      e.dataset.plegado = String(bajando || sobreFila);
    };
    const pedir = () => { pedido ||= requestAnimationFrame(leer); };
    const ancho = () => e.style.setProperty('--w', `${e.offsetWidth}px`);
    ancho(); leer();
    document.fonts?.ready.then(ancho);
    addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', ancho);
    const ro = new ResizeObserver(pedir); mandos.forEach((m) => ro.observe(m));
    return () => { cancelAnimationFrame(pedido); ro.disconnect(); removeEventListener('scroll', pedir); removeEventListener('resize', ancho); };
  }, [ruta]);

  if (!va) return null;
  return (
    <aside className={s.lugar} aria-label="Contacto por WhatsApp">
      <WhatsApp ref={ref} lugar="floating_button" className={s.boton} data-a="no" data-plegado="false" aria-label="Escribinos por WhatsApp">
        <span className={s.fondo} aria-hidden="true" /><span className={s.icono}><GlifoWhatsApp /></span><span className={s.texto} aria-hidden="true">Escribinos</span>
      </WhatsApp>
    </aside>
  );
}
