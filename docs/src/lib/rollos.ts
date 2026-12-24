import type { Pista } from '@/cine/plato';
import type { ClavePaso } from '@/cine/recorrido';
import { sonido, type Sonora } from '@/cine/sonido';
import { PINTURA, PROCESOS } from '@/contenido/recorrido';
import { COLORES } from './datos';

export type Formato = '4x5' | '16x10';
const TIPOS = [['av1', 'video/mp4; codecs="av01.0.08M.10"'], ['hevc', 'video/mp4; codecs="hvc1.2.4.L120.B0"'], ['h264', 'video/mp4; codecs="avc1.640028"']] as const;
const QUIETO: Sonora['estado'] = { corte: 0, rodar: 0, plegar: 0, arco: 0, horno: 0, polvo: 0, luz: 0 };

export const conVideo = () => document.documentElement.dataset.video === 'si';
export const colorDe = (hex: string) => COLORES.find((c) => c.hex === hex) ?? COLORES[0];

// La foto de un proceso; la de pintura, en el color elegido.
export async function foto(i: number, formato: Formato, hex: string) {
  const color = colorDe(hex), base = `/recorrido/${PROCESOS[i].clave}${i === PINTURA && color !== COLORES[0] ? `-${color.slug}` : ''}-${formato}`, im = new Image();
  im.alt = '';
  for (const ext of ['avif', 'webp']) { im.src = `${base}.${ext}`; try { await im.decode(); break; } catch { /* Safari 15 no lee avif */ } }
  return im;
}

let tipo = -1;
const elegirTipo = () => { if (tipo < 0) { const v = document.createElement('video'); tipo = Math.max(0, TIPOS.findIndex(([, t]) => v.canPlayType(t))); } return tipo; };
// Tapado, el navegador puede no avisar que ya hay un cuadro: se espera poco, porque `play` recién resuelve cuando hay algo que mostrar.
const primerCuadro = (v: HTMLVideoElement) => new Promise<void>((si) => { if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(() => si()); setTimeout(si, 120); });

// Los videos abiertos de una sección. Guarda el que se ve y sus vecinos, y mientras uno corre mueve el sonido con su pista.
export class Rollos implements Sonora {
  private abiertos = new Map<number, HTMLVideoElement>(); private raf = 0;
  sonidos: Sonora['sonidos'] = {}; estado = { ...QUIETO };
  constructor(private formato: Formato) {}

  pedir(i: number) {
    let v = this.abiertos.get(i);
    if (v || !PROCESOS[i]) return v;
    v = document.createElement('video');
    // Safari mira los atributos, no las propiedades, para dejar correr un video que nadie tocó.
    v.muted = v.defaultMuted = v.playsInline = v.disablePictureInPicture = true; v.preload = 'auto'; v.tabIndex = -1;
    for (const a of ['muted', 'playsinline', 'disableremoteplayback']) v.setAttribute(a, ''); v.setAttribute('aria-hidden', 'true');
    const e = v, poner = () => { e.src = `/recorrido/${PROCESOS[i].clave}-${this.formato}.${TIPOS[mio][0]}.mp4`; };
    let mio = elegirTipo();
    // Hay equipos que dicen que sí a un formato y después no pueden: se prueba con el que sigue.
    e.addEventListener('error', () => { if (e.getAttribute('src') && mio < TIPOS.length - 1) { mio = Math.max(mio + 1, tipo); tipo = Math.max(tipo, mio); poner(); } });
    poner(); this.abiertos.set(i, e);
    return e;
  }
  soltarMenos(cuales: number[], antes?: (i: number) => void) { this.abiertos.forEach((v, i) => { if (cuales.includes(i)) return; antes?.(i); v.pause(); v.removeAttribute('src'); v.load(); this.abiertos.delete(i); }); }
  frenar() { this.abiertos.forEach((v) => v.pause()); this.callar(); }
  segundo(i: number) { return this.abiertos.get(i)?.currentTime ?? 0; }

  // Desde el principio. Devuelve false si el teléfono no deja (ahorro de batería), y null si se pidió otra cosa en el medio o no hay video.
  async rodar(i: number) {
    const v = this.pedir(i)!;
    this.abiertos.forEach((x) => { if (x !== v) x.pause(); });
    v.currentTime = 0;
    try { await v.play(); } catch (e) { return (e as DOMException).name === 'NotAllowedError' ? false : null; }
    await primerCuadro(v); void this.seguir(v, PROCESOS[i].clave);
    return true;
  }
  retomar(i: number) { const v = this.abiertos.get(i); if (v?.paused && !v.ended && v.currentTime > 0) v.play().then(() => this.seguir(v, PROCESOS[i].clave), () => {}); }

  private callar() { cancelAnimationFrame(this.raf); this.raf = 0; this.estado = { ...QUIETO }; sonido.seguir(); }
  private async seguir(v: HTMLVideoElement, clave: ClavePaso) {
    const pistas = (await import('@/contenido/pistas.json')).default as unknown as Partial<Record<ClavePaso, Pista>>, p = pistas[clave];
    this.callar();
    if (!p) return;
    let antes = v.currentTime - 0.001;
    const paso = () => {
      if (v.paused || v.ended) return this.callar();
      const ahora = v.currentTime, [corte, rodar, plegar, arco, horno, polvo] = p.estado[Math.min(p.estado.length - 1, Math.floor(ahora / p.cada))];
      this.estado = { corte, rodar, plegar, arco, horno, polvo, luz: 0 };
      p.golpes.forEach((g) => { if (g > antes && g <= ahora) this.sonidos.golpe?.(1); });
      if (p.fin > antes && p.fin <= ahora) this.sonidos.fin?.();
      antes = ahora; sonido.seguir(); this.raf = requestAnimationFrame(paso);
    };
    this.raf = requestAnimationFrame(paso);
  }
  soltar() { this.callar(); this.soltarMenos([]); }
}
