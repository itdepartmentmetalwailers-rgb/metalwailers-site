'use client';
import { useEffect, useRef } from 'react';
import type { Cine } from '@/cine/cine';
import { ENCUADRE } from '@/cine/encuadre';
import { escena, hayEscena, type Huesped } from '@/cine/escena';
import { sonido } from '@/cine/sonido';
import { guardar } from '@/lib/memoria';
import s from './logo-encendido.module.css';

const A = ENCUADRE.apaisada;

// El logo cortado en la chapa, con la luz de atrás que prende como un tubo la primera vez. Son tres imágenes de la misma toma (apagada,
// plena y pasada de luz) que sólo cambian de opacidad: prende igual en un teléfono en ahorro de batería, que no deja correr un video.
// En compu, apenas se mueve el mouse, encima entra la escena en vivo con el mismo encuadre.
export function LogoEncendido() {
  const caja = useRef<HTMLDivElement>(null), vivo = useRef<HTMLDivElement>(null), destello = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const e = caja.current!, h = document.documentElement;
    const lista = () => { h.dataset.luz = 'si'; guardar('mw-luz', '1'); };
    // En un teléfono lento la luz termina de prender antes de que cargue esto: por eso se le pregunta a la animación y no se espera su aviso.
    const esperar = () => { void Promise.all(e.querySelector('[data-plena]')!.getAnimations().map((a) => a.finished)).then(lista, () => {}); };
    // En la primera carga la dispara el script de `Portada`, sin esperar a React; al volver desde otra página, esto.
    if (h.dataset.luz === 'no') void e.querySelector('img')!.decode().catch(() => {}).then(() => { if (h.dataset.luz === 'no') h.dataset.luz = 'prende'; esperar(); });
    else if (h.dataset.luz === 'prende') esperar();
    const apurar = () => { if (h.dataset.luz === 'prende') lista(); };
    addEventListener('pointerdown', apurar, { passive: true }); addEventListener('keydown', apurar);
    return () => { removeEventListener('pointerdown', apurar); removeEventListener('keydown', apurar); };
  }, []);

  useEffect(() => {
    const e = caja.current!, sec = e.closest('section')!;
    const chispazo = (x: PointerEvent) => {
      const h = document.documentElement;
      if (h.dataset.luz !== 'si' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const r = e.getBoundingClientRect(), forma = r.width > r.height ? A : ENCUADRE.vertical, k = r.height / forma.h;
      const cerca = Math.abs(x.clientX - r.left - forma.x * k) < forma.alto * k * 0.5 && Math.abs(x.clientY - r.top - forma.y * k) < forma.alto * k * 0.56;
      if (!cerca || (x.target as Element).closest('a, button')) return;
      sonido.golpe(); destello.current!.dataset.pedido = '';
      destello.current!.animate([{ opacity: 0 }, { opacity: 0.62, offset: 0.14 }, { opacity: 0.12, offset: 0.3 }, { opacity: 0.4, offset: 0.4 }, { opacity: 0 }], { duration: 600, easing: 'ease-out' });
    };
    sec.addEventListener('click', chispazo as EventListener);
    // La imagen del destello se trae cuando ya no compite con la portada, así el primer toque responde.
    const traer = setTimeout(() => { if (destello.current && document.documentElement.dataset.video === 'si') destello.current.dataset.pedido = ''; }, 3500);
    const soltar = () => { clearTimeout(traer); sec.removeEventListener('click', chispazo as EventListener); };

    if (!hayEscena()) return soltar;
    const encuadrar = (c: Cine) => { const k = vivo.current!.clientHeight / A.h; c.encuadrarLogo({ x: A.x * k, y: A.y * k, alto: A.alto * k, camara: A.camara }); };
    const huesped: Huesped = { caja: () => vivo.current!, mide: encuadrar, entra: (c) => { c.prendida = 1; c.titileo = 0; c.grano = 0.3; c.orbita = [1.5, 1.2]; c.irYa(0); encuadrar(c); } };
    let aLaVista = false, pidio = false;
    const visible = new IntersectionObserver(([x]) => { aLaVista = x.intersectionRatio >= 0.4; if (!aLaVista && pidio) { pidio = false; escena.devolver(huesped); } }, { threshold: [0, 0.4, 0.8] });
    const mover = (x: PointerEvent) => {
      if (x.pointerType !== 'mouse' || !aLaVista || document.documentElement.dataset.luz !== 'si') return;
      if (!pidio) { pidio = true; escena.pedir(huesped); }
      if (escena.es(huesped)) { const r = sec.getBoundingClientRect(); escena.cine?.mirar(((x.clientX - r.left) / r.width) * 2 - 1, ((x.clientY - r.top) / r.height) * 2 - 1); escena.cine?.despertar(); }
    };
    visible.observe(sec); addEventListener('pointermove', mover, { passive: true });
    return () => { visible.disconnect(); removeEventListener('pointermove', mover); soltar(); escena.irse(huesped); };
  }, []);

  return (
    <div className={s.hueco}><div ref={caja} className={s.toma}>
      <div className={s.apagada} aria-hidden="true" />
      <picture className={s.plena} data-plena>
        <source media="(min-width: 900px)" type="image/avif" srcSet="/cine/encendida-apaisada.avif" /><source type="image/avif" srcSet="/cine/encendida-vertical.avif" />
        <source media="(min-width: 900px)" srcSet="/cine/encendida-apaisada.webp" />
        <img src="/cine/encendida-vertical.webp" alt="Logo de Metalwailers cortado en una chapa de acero, con luz cálida detrás." width={ENCUADRE.vertical.w} height={ENCUADRE.vertical.h} fetchPriority="high" decoding="async" />
      </picture>
      <div ref={destello} className={s.destello} aria-hidden="true" />
      <div ref={vivo} className={s.vivo} aria-hidden="true" />
    </div></div>
  );
}
