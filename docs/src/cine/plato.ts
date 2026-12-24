import type { Clave } from './camara';
import { Cine } from './cine';
import { Filmadora } from './filmadora';
import { CLAVES_RECORRIDO, PASOS, puntoEn, type ClavePaso } from './recorrido';

type Cuadro = { w: number; h: number; porPx: number };
type Logo = { x: number; y: number; alto: number; camara: number };
export type Toma = { cuadro: Cuadro; dura: number } & ({ portada: Logo; prendida: number } | { paso: ClavePaso; color?: string; quieta?: boolean } | { fija: Clave });
export type Pista = { cada: number; estado: number[][]; golpes: number[]; fin: number };

// El plató de filmación: arma cada toma con la escena del sitio y la entrega cuadro por cuadro. Lo usa sólo `scripts/filmar.mjs`.
class Plato {
  private filma?: Filmadora; instantes = 8;
  // Qué suena en cada cuadro, para que el video del celular lleve el mismo sonido que la escena en vivo.
  pista: Pista = { cada: 1 / 30, estado: [], golpes: [], fin: -1 };
  constructor(private c: Cine, private lienzo: HTMLCanvasElement) {}
  get medidas() { return { w: this.filma!.w, h: this.filma!.h }; }

  toma(t: Toma, fps: number) {
    const { c } = this, { w, h, porPx } = t.cuadro;
    c.pausar(); c.grano = 0; c.nivelDeFilmacion(porPx); c.orbita = [0, 0]; c.ventana = undefined; c.prendida = 1; c.titileo = 0;
    this.lienzo.style.width = `${w}px`; this.lienzo.style.height = `${h}px`;
    c.medir(w, h, porPx); this.filma?.soltar(); this.filma = new Filmadora(c, porPx);
    if ('portada' in t) return this.portada(t.portada, t.prendida);
    if ('fija' in t) { c.claves = [t.fija]; for (let i = 0; i < 40; i++) c.avanzar(1 / 60, 0); return () => this.filma!.cuadro(this.instantes, () => c.avanzar(0, 0)); }
    return this.paso(t.paso, fps, t.color, t.quieta);
  }

  private portada(logo: Logo, prendida: number) {
    const { c } = this;
    c.encuadrarLogo(logo); c.prendida = prendida;
    for (let i = 0; i < 40; i++) c.avanzar(1 / 60, 0);
    return () => this.filma!.cuadro(this.instantes, () => c.avanzar(0, 0));
  }

  // `quieta` es una foto: un solo instante, sin desenfoque de movimiento.
  private paso(clave: ClavePaso, fps: number, color?: string, quieta = false) {
    const { c } = this, corto = 1 / fps / 16, { desde } = PASOS[clave], en = (k: number) => puntoEn(clave, k * corto);
    const pista: Pista = (this.pista = { cada: 1 / fps, estado: [], golpes: [], fin: -1 });
    let n = 0;
    c.claves = CLAVES_RECORRIDO; c.titileo = 1; c.sonidos = {};
    if (color) { c.pintar(color); c.avanzar(1, desde); c.pintar(color); }
    // La escena llega andando: las luces en su lugar y las máquinas donde van.
    c.irYa(desde); for (let i = 0; i < 90; i++) c.avanzar(1 / 60, desde);
    c.sonidos = { golpe: () => pista.golpes.push(+(n / fps).toFixed(2)), fin: () => { pista.fin = +(n / fps).toFixed(2); } };
    let hecho = -1;
    return (cual: number) => {
      for (let k = hecho + 1; k < cual * 16; k++) { n = Math.floor(k / 16); c.avanzar(corto, en(k)); }
      n = cual;
      const listo = this.filma!.cuadro(this.instantes, (i) => (quieta ? c.avanzar(0, en(cual * 16)) : c.avanzar(corto, en(cual * 16 + i))));
      const { corte, rodar, plegar, arco, horno, polvo } = c.estado;
      pista.estado[cual] = [corte, rodar, plegar, arco, horno, polvo].map((v) => +v.toFixed(2));
      hecho = cual * 16 + this.instantes - 1;
      return listo;
    };
  }
}

export async function montar(lienzo: HTMLCanvasElement) {
  const c = new Cine({ lienzo, nivel: 'alto' });
  c.medir(400, 400, 1); await c.preparar();
  return new Plato(c, lienzo);
}
