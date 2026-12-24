'use client';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Cine } from '@/cine/cine';
import { LARGO, TOMAS, acotar } from '@/cine/medidas';
import { sonido } from '@/cine/sonido';
import { COLORES } from '@/lib/datos';
import { irA } from '@/lib/desplazamiento';
import { guardar, recordar } from '@/lib/memoria';
import { Boton } from './boton';
import { Enlace, WhatsApp } from './enlace';
import { Imagen } from './imagen';
import { Flecha } from './marca';
import { Saltar } from './saltar';
import s from './pelicula.module.css';

const COPIAS = [
  { clave: 'corte', marca: 'Corte', titulo: 'Corte', linea: 'Láser CNC, plasma CNC y guillotina.', render: 'corte-laser', alt: 'Un cabezal láser corta un contorno sobre una chapa de acero' },
  { clave: 'punzonado', marca: 'Punzonado', titulo: 'Punzonado', linea: 'Punzonado CNC y balancinado para lo que se repite.', render: 'punzonado', alt: 'Una chapa con filas de agujeros bajo los punzones' },
  { clave: 'plegado', marca: 'Plegado', titulo: 'Plegado', linea: 'Plegadoras CNC, pliegue por pliegue.', render: 'plegado', alt: 'Una plegadora dobla una chapa sobre la matriz' },
  { clave: 'cilindrado', marca: 'Curvado', titulo: 'Curvado, cilindrado y rolado', linea: 'Chapa, tubos y perfiles toman su radio.', render: 'cilindrado', alt: 'Una chapa sale curvada de entre tres rodillos' },
  { clave: 'soldadura', marca: 'Soldadura', titulo: 'Soldadura', linea: 'MIG, TIG y por punto.', render: 'soldadura', alt: 'Un arco de soldadura cierra la unión de dos piezas' },
  { clave: 'pintura', marca: 'Pintura', titulo: 'Pintura a horno', linea: 'Elegí el color.', render: 'pintura-a-horno', alt: 'Una pieza de chapa recién pintada, colgada frente al horno' },
] as const;

const centro = (clave: string) => { const t = TOMAS.find((x) => x.clave === clave)!; return (t.desde + t.hasta) / 2; };
type Claro = 'oscuro' | 'claro';

export function Pelicula({ portada }: { portada: ReactNode }) {
  const seccion = useRef<HTMLElement>(null), lienzo = useRef<HTMLCanvasElement>(null), cine = useRef<Cine | null>(null);
  const [color, setColor] = useState<string>(COLORES[0].hex);

  useEffect(() => {
    const sec = seccion.current!, l = lienzo.current!, html = document.documentElement;
    if (html.dataset.cine !== 'si') return;
    let vivo = true, arriba = 0, alto = 1, T = 0, pedido = 0, afuera = false;
    const copias = [...sec.querySelectorAll<HTMLElement>('[data-copia]')], marcas = [...sec.querySelectorAll<HTMLElement>('[data-marca]')];

    const mostrar = () => {
      if (html.dataset.cine !== 'si') return;
      const t = TOMAS.find((x) => T >= x.desde && T <= x.hasta)?.clave ?? (T < 0.42 ? 'portada' : T > TOMAS[6].hasta ? 'final' : '');
      copias.forEach((c) => { const si = c.dataset.copia === t; if (c.dataset.activa !== String(si)) c.dataset.activa = String(si); if (c.inert === si) c.inert = !si; });
      const paso = TOMAS.findLastIndex((x) => T >= x.desde);
      marcas.forEach((m, i) => { m.dataset.estado = i === paso ? 'va' : i < paso ? 'hecha' : 'falta'; if (i === paso) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current'); });
      sec.dataset.rodando = String(T > 0.42 && T < 7.44);
      const tema: Claro = T > 7.5 ? 'claro' : 'oscuro';
      if (sec.dataset.tema !== tema) sec.dataset.tema = tema;
    };
    const leer = () => { pedido = 0; const k = acotar((scrollY - arriba) / alto); T = k * LARGO; cine.current?.irA(T); mostrar(); };
    const alScroll = () => { pedido ||= requestAnimationFrame(leer); };
    // Al cambiar de página el observador avisa una vez más con el lienzo ya afuera, en cero.
    const medir = () => { if (!l.isConnected) return; arriba = sec.offsetTop; alto = Math.max(1, sec.offsetHeight - l.clientHeight); cine.current?.medir(l.clientWidth, l.clientHeight); leer(); };

    const rendirse = () => {
      if (html.dataset.cine === 'no') return;
      const fin = sec.getBoundingClientRect().bottom;
      html.dataset.cine = 'no'; sec.dataset.tema = 'oscuro'; sec.dataset.rodando = 'false';
      copias.forEach((c) => { c.inert = false; });
      cine.current?.soltar(); cine.current = null; sonido.conectar(null);
      // La sección pasa a medir la quinta parte. Safari no acomoda el desplazamiento solo: al que ya pasó de largo se le iría la página.
      if (fin < 0 && !CSS.supports('overflow-anchor', 'auto')) scrollBy({ top: sec.getBoundingClientRect().bottom - fin, behavior: 'instant' });
    };
    const cargar = async () => {
      const { Cine } = await import('@/cine/cine');
      if (!vivo) return;
      const fino = matchMedia('(pointer: fine)').matches, memoria = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
      const primera = !recordar('mw-vista') && scrollY < 40;
      const c = new Cine({ lienzo: l, nivel: fino ? (memoria >= 8 && navigator.hardwareConcurrency >= 6 ? 'alto' : 'medio') : 'bajo', intro: primera, alLento: rendirse });
      c.alCuadro = sonido.seguir;
      cine.current = c; if (!afuera) sonido.conectar(c);
      medir(); c.irYa(T);
      if (!(await c.preparar()) || !vivo) return;
      c.irYa(T);
      sec.dataset.lista = 'si';
      guardar('mw-vista', '1');
      if (!afuera && !document.hidden) c.correr();
    };
    const alEsconder = () => { if (document.hidden || afuera) cine.current?.pausar(); else if (cine.current?.listo) cine.current.correr(); };
    const visible = new IntersectionObserver(([e]) => { afuera = !e.isIntersecting; sonido.conectar(afuera ? null : cine.current); alEsconder(); });
    const apurar = () => cine.current?.apurarIntro();
    const mover = (e: PointerEvent) => { if (e.pointerType === 'mouse') cine.current?.mirar((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); };
    const perdido = (e: Event) => { e.preventDefault(); rendirse(); };

    medir();
    const ro = new ResizeObserver(medir); ro.observe(sec); ro.observe(l);
    visible.observe(sec);
    l.addEventListener('webglcontextlost', perdido);
    addEventListener('scroll', alScroll, { passive: true }); addEventListener('pointermove', mover, { passive: true });
    addEventListener('pointerdown', apurar, { passive: true }); addEventListener('wheel', apurar, { passive: true }); addEventListener('keydown', apurar);
    document.addEventListener('visibilitychange', alEsconder);
    // Safari no trae requestIdleCallback.
    const ocioso = 'requestIdleCallback' in window, arrancar = () => void cargar().catch(rendirse);
    const espera = ocioso ? requestIdleCallback(arrancar, { timeout: 900 }) : Number(setTimeout(arrancar, 200));
    return () => {
      vivo = false; cancelAnimationFrame(pedido); if (ocioso) cancelIdleCallback(espera); else clearTimeout(espera);
      ro.disconnect(); visible.disconnect(); l.removeEventListener('webglcontextlost', perdido);
      removeEventListener('scroll', alScroll); removeEventListener('pointermove', mover); removeEventListener('pointerdown', apurar); removeEventListener('wheel', apurar); removeEventListener('keydown', apurar);
      document.removeEventListener('visibilitychange', alEsconder); sonido.conectar(null); cine.current?.soltar(); cine.current = null;
    };
  }, []);

  const saltarA = useCallback((T: number) => { const sec = seccion.current!; irA(sec.offsetTop + (T / LARGO) * (sec.offsetHeight - lienzo.current!.clientHeight)); }, []);
  const pintar = (hex: string) => { setColor(hex); cine.current?.pintar(hex); };

  return (
    <section ref={seccion} className={`oscuro ${s.pelicula}`} data-tema="oscuro" data-suelto aria-label="De la chapa a la pieza terminada">
      <div className={s.fija}>
        <div className={s.poster} aria-hidden="true" />
        <canvas ref={lienzo} className={s.lienzo} aria-hidden="true" />
        <div className={s.sombra} aria-hidden="true" />
        <div className={s.capa}>
          <div className={`${s.copia} ${s.portada}`} data-copia="portada" data-activa="true">{portada}</div>
          {COPIAS.map((c) => (
            <article key={c.clave} className={s.copia} data-copia={c.clave} data-activa="false">
              <Imagen slug={c.render} formato="4x5" alt={c.alt} sizes="(min-width: 900px) 560px, 100vw" className={s.render} />
              <div className={s.letra}>
                <h2 className="t2"><span className={s.linea}>{c.titulo}</span></h2>
                <p className={`bajada ${s.bajada}`}><span className={s.linea}>{c.linea}</span></p>
                {c.clave === 'pintura' && (
                  <div className={s.colores} data-aparta>
                    <div role="radiogroup" aria-label="Color de la pieza" className={s.chapitas}>
                      {COLORES.map((x, i) => (
                        <button
                          key={x.hex} role="radio" aria-checked={color === x.hex} aria-label={x.nombre} tabIndex={color === x.hex ? 0 : -1} style={{ '--color': x.hex } as React.CSSProperties} onClick={() => pintar(x.hex)}
                          onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const j = (i + d + COLORES.length) % COLORES.length; pintar(COLORES[j].hex); (e.currentTarget.parentElement!.children[j] as HTMLElement).focus(); }}
                        ><i /></button>
                      ))}
                    </div>
                    <p className={s.otro}><span aria-live="polite">{COLORES.find((x) => x.hex === color)!.nombre}.</span> ¿Otro color? <WhatsApp lugar="color" texto="Hola, quiero consultar por un color para pintura a horno.">Consultanos.</WhatsApp></p>
                  </div>
                )}
              </div>
            </article>
          ))}
          <div className={`${s.copia} ${s.final}`} data-copia="final" data-activa="false">
            <p className="t2"><span className={s.linea}>De la chapa a la pieza terminada, sin salir del taller.</span></p>
            <Boton href="/contacto">Pedir presupuesto</Boton>
          </div>
        </div>
        <nav className={s.riel} aria-label="Etapas del recorrido">
          {COPIAS.map((c) => <button key={c.clave} data-marca onClick={() => saltarA(centro(c.clave))}><span className="mono">{c.marca}</span><i aria-hidden="true" /></button>)}
        </nav>
        <Saltar a="servicios" className={s.saltar}>Saltar recorrido</Saltar>
      </div>
    </section>
  );
}

export const Portada = () => (
  <>
    <h1 className={`t1 ${s.h1}`}><span className={s.renglon}>Fabricamos piezas</span> <span className={s.renglon}>y estructuras</span> <span className={s.renglon}>de metal a medida.</span></h1>
    <p className={`bajada ${s.bajada}`}>Corte, plegado, soldadura y pintura a horno en un mismo taller de El Talar, Tigre. Más de 30 años de oficio.</p>
    <div className={s.botones}><Boton href="/contacto" luz>Pedir presupuesto</Boton><Enlace href="/servicios" className="enlace"><span>Ver servicios</span><Flecha /></Enlace></div>
  </>
);
