'use client';
import { useEffect, useRef } from 'react';

export function Banco() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let soltar: (() => void) | undefined;
    const p = new URLSearchParams(location.search), nivel = (p.get('nivel') as 'alto') ?? 'alto', lienzo = ref.current!;
    void (async () => {
      if (p.get('escena') === 'serie') {
        const { Serie } = await import('@/cine/serie'), s = new Serie(lienzo, nivel, Number(p.get('tope') ?? 400));
        soltar = () => s.soltar(); s.medir(innerWidth, innerHeight); await s.preparar(); s.congelar(Number(p.get('n') ?? 1)); Object.assign(window, { serie: s });
      } else {
        const { Cine } = await import('@/cine/cine'), c = new Cine({ lienzo, nivel, intro: p.get('intro') === '1' });
        soltar = () => c.soltar(); c.medir(innerWidth, innerHeight, Number(p.get('dpr') ?? 1)); await c.preparar(); Object.assign(window, { cine: c });
        if (p.get('vivo') === '1') c.correr(); else c.congelar(Number(p.get('t') ?? 0));
      }
      document.title = 'listo';
    })().catch((e) => { document.title = 'error'; console.error(e); });
    return () => soltar?.();
  }, []);
  return <canvas ref={ref} style={{ position: 'fixed', inset: 0, zIndex: 99, width: '100vw', height: '100vh' }} />;
}
