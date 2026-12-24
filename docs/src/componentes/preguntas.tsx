'use client';
import type { MouseEvent } from 'react';
import type { Pregunta } from '@/contenido/servicios';
import s from './preguntas.module.css';

const ENTRA = 'cubic-bezier(.22,1,.36,1)';

function mover(d: HTMLDetailsElement, abrir: boolean) {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, resumen = d.querySelector('summary')!, desde = d.offsetHeight;
  d.getAnimations().forEach((a) => a.cancel());
  if (quieto) { d.open = abrir; d.dataset.abierta = String(abrir); return; }
  if (abrir) d.open = true;
  d.dataset.abierta = String(abrir);
  const hasta = abrir ? d.scrollHeight + 2 : resumen.offsetHeight + 2;
  d.style.overflow = 'clip';
  const a = d.animate({ height: [`${desde}px`, `${hasta}px`] }, { duration: abrir ? 450 : 380, easing: ENTRA });
  a.onfinish = () => { d.open = abrir; d.style.overflow = ''; };
}

// El buscador del navegador abre la tarjeta por su cuenta cuando la palabra está adentro: sin esto la respuesta queda invisible.
function seAbrioSola(d: HTMLDetailsElement) { if (d.open && d.dataset.abierta !== 'true' && !d.getAnimations().length) d.dataset.abierta = 'true'; }

export function Preguntas({ lista }: { lista: Pregunta[] }) {
  const tocar = (e: MouseEvent<HTMLDetailsElement>) => {
    const d = e.currentTarget, t = e.target as Element;
    if (t.closest('a')) return;
    e.preventDefault();
    if (getSelection()?.toString()) return;
    mover(d, d.dataset.abierta !== 'true');
  };
  return (
    <div className={s.lista}>
      {lista.map((x) => (
        <details key={x.p} className={s.tarjeta} data-abierta="false" onClick={tocar} onToggle={(e) => seAbrioSola(e.currentTarget)} data-aparece>
          <summary><h3>{x.p}</h3><span className={s.circulo} aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square"><path d="M5 8l5 5 5-5" /></svg></span></summary>
          <p className={s.respuesta}>{x.r}</p>
        </details>
      ))}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: lista.map((x) => ({ '@type': 'Question', name: x.p, acceptedAnswer: { '@type': 'Answer', text: x.r } })) }) }} />
    </div>
  );
}
