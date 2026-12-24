'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { sonido } from '@/cine/sonido';
import { TALLER } from '@/lib/datos';
import { frenar } from '@/lib/desplazamiento';
import { tocoMenu } from '@/lib/medicion';
import { Boton } from './boton';
import { Enlace, WhatsApp } from './enlace';
import { BotonSonido } from './boton-sonido';
import { GlifoWhatsApp, Isotipo } from './marca';
import s from './encabezado.module.css';

const PAGINAS = [{ href: '/servicios', nombre: 'Servicios' }, { href: '/sobre-nosotros', nombre: 'Sobre nosotros' }, { href: '/contacto', nombre: 'Contacto' }];
// Las que arrancan en claro: sale así desde el servidor, si no el encabezado es blanco sobre blanco hasta que carga el JavaScript.
const CLARAS = ['/servicios', '/sobre-nosotros', '/contacto', '/privacidad'];

export function Encabezado() {
  const ruta = usePathname();
  const cab = useRef<HTMLElement>(null), menu = useRef<HTMLDialogElement>(null);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    const c = cab.current!;
    let antes = scrollY, pedido = 0;
    const leer = () => {
      pedido = 0;
      const y = scrollY, baja = y > antes + 4, sube = y < antes - 4;
      const zona = [...document.querySelectorAll<HTMLElement>('main [data-tema], footer[data-tema]')].find((e) => { const r = e.getBoundingClientRect(); return r.top <= 36 && r.bottom > 36; });
      // Escribir el mismo valor también despierta al observador de abajo: sin esta comparación se llama a sí mismo en cada cuadro.
      const tema = zona?.dataset.tema ?? 'claro'; if (c.dataset.tema !== tema) c.dataset.tema = tema;
      c.dataset.suelto = String(y < 24 || zona?.hasAttribute('data-suelto') || false);
      // Con el sonido prendido no se esconde: ahí está el botón para apagarlo. En la home está en el recorrido.
      if (y < 120 || (ruta !== '/' && sonido.estado() === 'si')) c.dataset.oculto = 'false'; else if (baja) c.dataset.oculto = 'true'; else if (sube) c.dataset.oculto = 'false';
      if (baja || sube) antes = y;
    };
    const pedir = () => { pedido ||= requestAnimationFrame(leer); };
    leer();
    const m = new MutationObserver(pedir);
    m.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-tema'] });
    addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir);
    const callar = sonido.suscribir(pedir);
    return () => { cancelAnimationFrame(pedido); m.disconnect(); callar(); removeEventListener('scroll', pedir); removeEventListener('resize', pedir); };
  }, [ruta]);

  // El menú suma una entrada al historial: el botón "atrás" del celular lo cierra en vez de irse de la página.
  const abrir = () => { menu.current?.showModal(); setAbierto(true); frenar(true); history.pushState({ ...history.state, menu: true }, ''); };
  const cerrar = (porHistorial = false) => {
    if (!menu.current?.open) return;
    menu.current.close(); setAbierto(false); frenar(false);
    if (!porHistorial && history.state?.menu) history.back();
  };
  useEffect(() => {
    const atras = () => { if (menu.current?.open) { menu.current.close(); setAbierto(false); frenar(false); } };
    addEventListener('popstate', atras);
    return () => removeEventListener('popstate', atras);
  }, []);

  return (
    <>
      <header ref={cab} className={s.cabeza} data-tema={CLARAS.includes(ruta) ? 'claro' : 'oscuro'} data-suelto="true" data-oculto="false" data-menu={abierto}>
        <div className={s.fila}>
          <Enlace href="/" className={s.marca} aria-label="Metalwailers, ir al inicio" onClick={() => tocoMenu('Inicio', 'header', '/')}><Isotipo className={s.iso} /><span>Metalwailers</span></Enlace>
          <nav className={s.nav} aria-label="Principal">
            {PAGINAS.map((p) => <Enlace key={p.href} href={p.href} aria-current={ruta === p.href || ruta.startsWith(`${p.href}/`) ? 'page' : undefined} onClick={() => tocoMenu(p.nombre, 'header', p.href)}>{p.nombre}</Enlace>)}
          </nav>
          <div className={s.acciones}>
            {ruta !== '/' && <BotonSonido />}
            {ruta !== '/contacto' && <Boton href="/contacto" chico className={s.pedir}>Pedir presupuesto</Boton>}
            <button className={s.abrir} onClick={abrir} aria-haspopup="dialog" aria-expanded={abierto} aria-label="Abrir el menú"><i /><i /></button>
          </div>
        </div>
      </header>
      <dialog ref={menu} className={s.menu} aria-label="Menú" data-lenis-prevent onCancel={(e) => { e.preventDefault(); cerrar(); }}>
        <div className={s.barra}>
          <span className={s.marca}><Isotipo className={s.iso} /><span>Metalwailers</span></span>
          <button className={s.cerrar} onClick={() => cerrar()} aria-label="Cerrar el menú"><i /><i /></button>
        </div>
        <nav aria-label="Menú">
          {[{ href: '/', nombre: 'Inicio' }, ...PAGINAS].map((p) => <Enlace key={p.href} href={p.href} replace aria-current={ruta === p.href ? 'page' : undefined} onClick={() => { tocoMenu(p.nombre, 'menu', p.href); cerrar(true); }}>{p.nombre}</Enlace>)}
        </nav>
        <WhatsApp lugar="header" className={s.wa} onClick={() => cerrar()}><GlifoWhatsApp className={s.glifo} />{TALLER.telefonoVisible}</WhatsApp>
      </dialog>
    </>
  );
}
