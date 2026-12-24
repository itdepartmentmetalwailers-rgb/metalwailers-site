'use client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { usarLenis } from '@/lib/desplazamiento';
import { reintentarPendientes } from '@/lib/envio';

// Una sola pieza en el layout: desplazamiento suave (sólo mouse), entrada de los bloques y pedidos que quedaron sin salir.
export function Ambiente() {
  const ruta = usePathname();

  useEffect(() => {
    window.__mw = true;
    reintentarPendientes();
    addEventListener('online', reintentarPendientes);
    return () => removeEventListener('online', reintentarPendientes);
  }, []);

  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let l: import('lenis').default | null = null, vivo = true;
    import('lenis').then(({ default: Lenis }) => { if (vivo) { l = new Lenis({ lerp: 0.1, autoRaf: true, stopInertiaOnNavigate: true }); usarLenis(l); } });
    return () => { vivo = false; usarLenis(null); l?.destroy(); };
  }, []);

  useEffect(() => {
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.setAttribute('data-visto', ''); o.unobserve(e.target); } }), { rootMargin: '0px 0px -9% 0px', threshold: 0.01 });
    const mirar = () => document.querySelectorAll('[data-aparece]:not([data-visto])').forEach((e) => o.observe(e));
    mirar();
    const m = new MutationObserver(mirar);
    m.observe(document.body, { childList: true, subtree: true });
    return () => { o.disconnect(); m.disconnect(); };
  }, [ruta]);

  return <i className="filo-de-corte" aria-hidden="true" />;
}
