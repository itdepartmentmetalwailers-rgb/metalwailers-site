import type Lenis from 'lenis';

let lenis: Lenis | null = null;
export const usarLenis = (l: Lenis | null) => { lenis = l; };

export function irA(y: number, { yaMismo = false }: { yaMismo?: boolean } = {}) {
  const quieto = yaMismo || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (lenis) lenis.scrollTo(y, { immediate: quieto, duration: 1.1, force: true });
  else scrollTo({ top: y, behavior: quieto ? 'instant' : 'smooth' });
}
export function saltarA(id: string) {
  const destino = document.getElementById(id);
  if (!destino) return false;
  destino.setAttribute('tabindex', '-1'); destino.focus({ preventScroll: true });
  irA(destino.getBoundingClientRect().top + scrollY, { yaMismo: true });
  return true;
}
export const frenar = (si: boolean) => { if (si) lenis?.stop(); else lenis?.start(); };
