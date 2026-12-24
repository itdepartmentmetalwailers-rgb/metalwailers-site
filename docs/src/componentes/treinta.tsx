'use client';
import { useEffect, useRef } from 'react';
import s from './portada-resto.module.css';

export function Treinta() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const e = ref.current!;
    let x = 30, tx = 30, raf = 0;
    const paso = () => { x += (tx - x) * 0.1; e.style.setProperty('--x', `${x.toFixed(1)}%`); raf = Math.abs(tx - x) > 0.1 ? requestAnimationFrame(paso) : 0; };
    const ir = (v: number) => { tx = v; raf ||= requestAnimationFrame(paso); };
    const mover = (p: PointerEvent) => { if (p.pointerType !== 'mouse') return; const r = e.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) ir(((p.clientX - r.left) / r.width) * 100); };
    const rodar = () => { const r = e.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) ir(110 - ((r.top + r.height / 2) / innerHeight) * 120); };
    addEventListener('pointermove', mover, { passive: true }); addEventListener('scroll', rodar, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', mover); removeEventListener('scroll', rodar); };
  }, []);
  return <div ref={ref} className={s.treinta} aria-hidden="true">30</div>;
}
