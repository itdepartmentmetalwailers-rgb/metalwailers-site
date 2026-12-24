import { sonido } from '@/cine/sonido';
import { PINTURA } from '@/contenido/recorrido';
import { COLORES } from '@/lib/datos';
import { Pantalla } from '@/lib/pantalla';
import { pintura } from '@/lib/pintura';
import { Rollos, conVideo, foto } from '@/lib/rollos';

export type Motor = { ir: (i: number) => void; pintar: (hex: string) => void; soltar: () => void };
// `alTrabarse`: el teléfono no deja correr videos solos (ahorro de batería) y hay que ofrecer el botón.
export type Avisos = { alCambiar: (i: number) => void; alTrabarse: (si: boolean) => void };

// Celular: una fila de tarjetas que se recorre con el dedo. La que queda al centro corre su video una vez y se detiene en el final.
export function galeria(fila: HTMLElement, { alCambiar, alTrabarse }: Avisos): Motor {
  const tarjetas = [...fila.children] as HTMLElement[], cuadros = tarjetas.map((t) => t.querySelector<HTMLElement>('[data-cuadro]')!), pantallas = cuadros.map((c) => new Pantalla(c)), rollos = new Rollos('4x5');
  let activo = 0, empezo = false, adentro = false, trabada = false, rumbo = -1, turno = 0;

  const mostrarColor = async (hex: string) => {
    const mio = ++turno, im = await foto(PINTURA, '4x5', hex);
    if (mio !== turno) return;
    rollos.frenar(); pantallas[PINTURA].tapar(im); pantallas[PINTURA].abrir('cambia');
  };
  const correr = async (i: number) => {
    // Ya pintada de otro color: el video la pintaría de óxido.
    if (i === PINTURA && pintura.color() !== COLORES[0].hex) return void mostrarColor(pintura.color());
    if (!conVideo()) return;
    const mio = ++turno, p = pantallas[i];
    p.tapar(rollos.pedir(i)!);
    const va = await rollos.rodar(i);
    if (mio !== turno) return;
    if (va) p.abrir();
    if (va !== null) alTrabarse((trabada = !va));
    rollos.pedir(i + 1); rollos.soltarMenos([i - 1, i, i + 1], (j) => pantallas[j].descansar());
  };
  const activar = (i: number) => { empezo = true; rumbo = -1; activo = i; alCambiar(i); void correr(i); };

  const visto = new Map<Element, number>();
  const mirar = new IntersectionObserver((es) => {
    es.forEach((e) => visto.set(e.target, e.intersectionRatio));
    const cuanto = cuadros.map((c) => visto.get(c) ?? 0), r = Math.max(...cuanto), i = cuanto.indexOf(r);
    if (r >= 0.6) {
      if (!adentro) { adentro = true; if (conVideo()) sonido.conectar(rollos); if (empezo && i === activo) rollos.retomar(i); }
      if ((!empezo || i !== activo) && (rumbo < 0 || rumbo === i)) activar(i);
    } else if (r < 0.25 && adentro) { adentro = false; rollos.frenar(); sonido.conectar(null); }
  }, { threshold: [0, 0.25, 0.6, 0.9, 1] });
  cuadros.forEach((c) => mirar.observe(c));
  const cerca = new IntersectionObserver(([e]) => { if (e.isIntersecting) { cerca.disconnect(); if (conVideo()) rollos.pedir(0); } }, { rootMargin: '25% 0px' });
  cerca.observe(fila);
  // El dedo manda: si agarra la fila mientras iba sola hacia una tarjeta, gana el dedo.
  const agarra = () => { rumbo = -1; };
  fila.addEventListener('pointerdown', agarra, { passive: true });

  return {
    ir(i) {
      sonido.retomar();
      if (i === activo && empezo) return void correr(i);
      const t = tarjetas[i];
      // Si el teléfono sólo deja correr un video cuando lo tocan, tiene que arrancar en este toque.
      if (trabada) activar(i);
      rumbo = i;
      fila.scrollTo({ left: t.offsetLeft - (fila.clientWidth - t.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    },
    pintar(hex) { void mostrarColor(hex); },
    soltar() { turno++; mirar.disconnect(); cerca.disconnect(); fila.removeEventListener('pointerdown', agarra); sonido.conectar(null); rollos.soltar(); pantallas.forEach((p) => p.soltar()); },
  };
}
