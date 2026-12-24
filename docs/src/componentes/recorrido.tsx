'use client';
import { useEffect, useRef, useState } from 'react';
import { PINTURA, PROCESOS } from '@/contenido/recorrido';
import { COLORES } from '@/lib/datos';
import { pintura, useColor } from '@/lib/pintura';
import { colorDe, type Formato } from '@/lib/rollos';
import { BotonSonido } from './boton-sonido';
import { WhatsApp } from './enlace';
import { escenario } from './recorrido-escenario';
import { galeria, type Motor } from './recorrido-galeria';
import s from './recorrido.module.css';

const MEDIDAS = { '4x5': [864, 1080], '16x10': [1320, 825] } as const;
const Foto = ({ clave, formato, alt }: { clave: string; formato: Formato; alt: string }) => (
  <picture><source type="image/avif" srcSet={`/recorrido/${clave}-${formato}.avif`} /><img src={`/recorrido/${clave}-${formato}.webp`} alt={alt} width={MEDIDAS[formato][0]} height={MEDIDAS[formato][1]} loading="lazy" decoding="async" /></picture>
);

export function Recorrido() {
  const fila = useRef<HTMLOListElement>(null), lugar = useRef<HTMLDivElement>(null), motor = useRef<Motor | null>(null);
  const [activo, setActivo] = useState(0), [trabada, setTrabada] = useState(false), color = useColor();

  useEffect(() => {
    const ancho = matchMedia('(min-width: 900px)'), avisos = { alCambiar: setActivo, alTrabarse: setTrabada };
    const armar = () => { motor.current?.soltar(); setActivo(0); setTrabada(false); motor.current = ancho.matches ? escenario(lugar.current!, avisos) : galeria(fila.current!, avisos); };
    armar(); ancho.addEventListener('change', armar);
    return () => { ancho.removeEventListener('change', armar); motor.current?.soltar(); motor.current = null; };
  }, []);

  const pintar = (hex: string) => { pintura.elegir(hex); motor.current?.pintar(hex); };
  const flechas = (e: React.KeyboardEvent, i: number) => {
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], j = i + (d ?? 0);
    if (!d || !PROCESOS[j] || !matchMedia('(min-width: 900px)').matches) return;
    e.preventDefault(); motor.current?.ir(j); fila.current!.children[j].querySelector('button')!.focus();
  };

  return (
    <section id="recorrido" className={`oscuro seccion ${s.recorrido}`} data-tema="oscuro" aria-labelledby="titulo-del-recorrido">
      <div className={`caja ${s.zona}`} data-trabada={trabada || undefined}>
        <h2 id="titulo-del-recorrido" className={`t2 ${s.titulo}`} data-aparece>De la chapa a la pieza terminada, sin salir del taller.</h2>
        <div className={s.marco}>
          <ol ref={fila} role="list" aria-label="El recorrido de una pieza" className={s.fila}>
            {PROCESOS.map((p, i) => (
              <li key={p.clave} className={s.paso} data-activo={i === activo}>
                <div className={s.cuadro} data-cuadro><Foto clave={p.clave} formato="4x5" alt={p.alt} /></div>
                <div className={s.letra}>
                  <h3 className={s.nombre}><button aria-current={i === activo || undefined} aria-describedby={`linea-${p.clave}`} onClick={() => motor.current?.ir(i)} onKeyDown={(e) => flechas(e, i)}>{p.nombre}</button></h3>
                  <p id={`linea-${p.clave}`} className={s.linea}>{p.linea}</p>
                </div>
                <span className={s.reproducir} aria-hidden="true">Reproducir</span>
                {i === PINTURA && (
                  <div className={s.colores} data-aparta>
                    <div role="radiogroup" aria-label="Color de la pieza" className={s.chapitas}>
                      {COLORES.map((x, k) => (
                        <button
                          key={x.hex} role="radio" aria-checked={color === x.hex} aria-label={`Pintar de ${x.nombre.toLowerCase()}`} tabIndex={color === x.hex ? 0 : -1} style={{ '--color': x.hex } as React.CSSProperties} onClick={() => pintar(x.hex)}
                          onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const j = (k + d + COLORES.length) % COLORES.length; pintar(COLORES[j].hex); (e.currentTarget.parentElement!.children[j] as HTMLElement).focus(); }}
                        ><i /></button>
                      ))}
                    </div>
                    <p className={s.otro}><span aria-live="polite">{colorDe(color).nombre}.</span> ¿Otro color? <WhatsApp lugar="color" texto="Hola, quiero consultar por un color para pintura a horno.">Consultanos.</WhatsApp></p>
                  </div>
                )}
              </li>
            ))}
          </ol>
          <div className={s.lugar} ref={lugar} role="img" aria-label={activo === PINTURA ? `La pieza terminada, pintada en ${colorDe(color).nombre.toLowerCase()}.` : PROCESOS[activo].alt}><Foto clave="corte" formato="16x10" alt="" /></div>
          <div className={s.mandos} data-aparta>
            <button className={s.otraVez} onClick={() => motor.current?.ir(activo)}>Reproducir</button>
            <div className={s.segmentos} aria-hidden="true">{PROCESOS.map((p, i) => <button key={p.clave} tabIndex={-1} data-va={i === activo} onClick={() => motor.current?.ir(i)}><i /></button>)}</div>
            <div className={s.sonido}><BotonSonido chapa /></div>
          </div>
        </div>
      </div>
    </section>
  );
}
