import type { Cine } from './cine';

// En la home hay una sola escena 3D en vivo, y sólo en compu: el lienzo se muda a la sección que se está mirando. Dos a la vez serían el
// doble de memoria de la placa para lo mismo. En el celular van videos, así que esto ni se baja.
export type Huesped = { caja: () => HTMLElement; entra: (c: Cine) => void; mide?: (c: Cine) => void; sale?: (c: Cine) => void; rota?: () => void };

let cine: Cine | null = null, lienzo: HTMLCanvasElement | null = null, actual: Huesped | null = null, turno = 0;
const cola: Huesped[] = [];

export const hayEscena = () => document.documentElement.dataset.cine === 'si' && matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)').matches;

const medir = () => { if (!cine || !lienzo?.isConnected) return; cine.medir(lienzo.clientWidth, lienzo.clientHeight); actual?.mide?.(cine); cine.despertar(); };
const tamano = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir);
const alOcultar = () => { if (document.hidden) cine?.pausar(); else if (actual) cine?.despertar(); };

function soltar() {
  turno++; tamano?.disconnect(); document.removeEventListener('visibilitychange', alOcultar);
  cine?.soltar(); lienzo?.remove(); cine = null; lienzo = null; actual = null;
}

// El equipo no da o la placa se cayó: de acá en más, imágenes y videos.
function romper() {
  document.documentElement.dataset.cine = 'no';
  const estaban = cola.splice(0); soltar(); estaban.forEach((h) => h.rota?.());
}

function entrar(h: Huesped, intento = 0) {
  if (actual !== h || !cine || !lienzo) return;
  cine.prendida = 1; cine.irYa(0); cine.dibujar(0);
  if (!cine.seVe()) { if (intento < 20) setTimeout(entrar, 120, h, intento + 1); else romper(); return; }
  const l = lienzo;
  h.entra(cine); cine.despertar();
  // Aparece recién con el primer cuadro dibujado en su lugar nuevo: antes mostraría el de la otra sección, estirado.
  requestAnimationFrame(() => requestAnimationFrame(() => { if (actual === h) l.dataset.va = 'si'; }));
}

function ubicar() {
  const h = cola.at(-1) ?? null;
  if (!cine?.listo || h === actual) return;
  if (actual) actual.sale?.(cine);
  actual = h; cine.alCuadro = undefined;
  if (!h) { cine.pausar(); return; }
  const l = lienzo!;
  tamano?.disconnect(); l.dataset.va = 'no'; h.caja().append(l); tamano?.observe(l);
  cine.mirar(0, 0); medir(); entrar(h);
}

async function armar() {
  const mio = ++turno, l = document.createElement('canvas');
  lienzo = l; l.setAttribute('aria-hidden', 'true');
  const { Cine: C } = await import('./cine');
  if (mio !== turno) return;
  const memoria = (navigator as { deviceMemory?: number }).deviceMemory ?? 8, c = new C({ lienzo: l, nivel: memoria >= 8 && navigator.hardwareConcurrency >= 6 ? 'alto' : 'medio', alLento: romper });
  cine = c; c.ahorra = true;
  l.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (mio === turno) romper(); });
  document.addEventListener('visibilitychange', alOcultar);
  c.medir(640, 400);
  if (await c.preparar()) ubicar();
}

export const escena = {
  get cine() { return cine?.listo ? cine : null; },
  es: (h: Huesped) => actual === h,
  // La arma antes de que haga falta, sin mostrarla.
  preparar() { if (!lienzo) armar().catch(romper); },
  // Se la queda el último que la pide, hasta que la devuelve.
  pedir(h: Huesped) { if (!cola.includes(h)) cola.push(h); if (!lienzo) armar().catch(romper); else ubicar(); },
  devolver(h: Huesped) { const i = cola.indexOf(h); if (i >= 0) cola.splice(i, 1); ubicar(); },
  // Al cambiar de página: si nadie más la pide en seguida, se suelta la placa.
  irse(h: Huesped) { escena.devolver(h); setTimeout(() => { if (!cola.length && lienzo) soltar(); }); },
};
