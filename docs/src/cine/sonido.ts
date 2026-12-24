import { enElEquipo } from '@/lib/memoria';
import type { Cine } from './cine';

// Todo el sonido se sintetiza acá: no hay archivos que bajar y sólo existe si la persona lo prende.
type Capa = { g: GainNode; tope: number };
// Lo que puede sonar: la escena en vivo o un video con su pista.
export type Sonora = Pick<Cine, 'sonidos' | 'estado'>;

class Taller {
  private ctx: AudioContext;
  private salida: GainNode; private sala: ConvolverNode; private ruido: AudioBuffer; private chispeo: AudioBuffer;
  private capas: Record<'corte' | 'rodar' | 'plegar' | 'arco' | 'horno' | 'polvo' | 'fondo', Capa>;

  constructor() {
    const c = (this.ctx = new AudioContext());
    this.salida = c.createGain(); this.salida.gain.value = 0;
    const tope = c.createDynamicsCompressor(); tope.threshold.value = -16; tope.ratio.value = 6;
    this.salida.connect(tope).connect(c.destination);
    const largo = c.sampleRate * 2;
    this.ruido = c.createBuffer(1, largo, c.sampleRate); this.chispeo = c.createBuffer(1, largo, c.sampleRate);
    const a = this.ruido.getChannelData(0), b = this.chispeo.getChannelData(0);
    for (let i = 0; i < largo; i++) a[i] = Math.random() * 2 - 1;
    for (let i = 0, v = 0; i < largo; i++) { if (Math.random() < 90 / c.sampleRate) v = 0.5 + Math.random() * 0.5; v *= 0.9965; b[i] = (Math.random() * 2 - 1) * v; }
    this.sala = c.createConvolver();
    const ir = c.createBuffer(2, c.sampleRate * 1.1, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.4; }
    this.sala.buffer = ir;
    const humedo = c.createGain(); humedo.gain.value = 0.16; this.sala.connect(humedo).connect(this.salida);

    const capa = (tope: number, ...n: AudioNode[]): Capa => { const g = c.createGain(); g.gain.value = 0; n.forEach((x) => x.connect(g)); g.connect(this.salida); g.connect(this.sala); return { g, tope }; };
    const loop = (buf: AudioBuffer, tipo: BiquadFilterType, f: number, q = 0.7, ritmo = 1) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = ritmo; const l = c.createBiquadFilter(); l.type = tipo; l.frequency.value = f; l.Q.value = q; s.connect(l); s.start(); return l; };
    const tono = (tipo: OscillatorType, f: number, v: number) => { const o = c.createOscillator(); o.type = tipo; o.frequency.value = f; const g = c.createGain(); g.gain.value = v; o.connect(g); o.start(); return g; };
    this.capas = {
      corte: capa(0.5, tono('sine', 55, 0.7), tono('triangle', 110, 0.16), loop(this.ruido, 'bandpass', 7400, 0.9)),
      rodar: capa(0.75, loop(this.ruido, 'lowpass', 150, 2.2, 0.5), tono('sine', 41, 0.35)),
      plegar: capa(0.8, loop(this.chispeo, 'bandpass', 210, 3, 0.4), loop(this.ruido, 'lowpass', 120, 1, 0.4)),
      arco: capa(0.5, loop(this.chispeo, 'highpass', 1700, 0.6), tono('sawtooth', 100, 0.09), loop(this.ruido, 'bandpass', 4200, 0.6)),
      horno: capa(0.5, loop(this.ruido, 'lowpass', 260, 0.8, 0.7)),
      polvo: capa(0.16, loop(this.ruido, 'bandpass', 3000, 0.5)),
      fondo: capa(0.09, loop(this.ruido, 'lowpass', 90, 0.8, 0.5)),
    };
    this.capas.fondo.g.gain.value = this.capas.fondo.tope;
  }

  volumen(v: number, en = 0.25) { const g = this.salida.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, en / 3); }
  async despertar() { if (this.ctx.state !== 'running') await this.ctx.resume(); }
  dormir() { void this.ctx.suspend(); }

  seguir(e: Cine['estado']) {
    const t = this.ctx.currentTime;
    for (const k of ['corte', 'rodar', 'plegar', 'arco', 'horno', 'polvo'] as const) this.capas[k].g.gain.setTargetAtTime(this.capas[k].tope * e[k], t, 0.05);
  }

  private nota(f0: number, f1: number, dur: number, v: number, tipo: OscillatorType = 'sine') {
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.6);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.salida); g.connect(this.sala); o.start(t); o.stop(t + dur);
  }
  private clic(f: number, dur: number, v: number) {
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.ruido; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = 1.2;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(l).connect(g); g.connect(this.salida); g.connect(this.sala); s.start(t, Math.random()); s.stop(t + dur);
  }
  golpe() { this.nota(90, 40, 0.16, 0.9); this.clic(2600, 0.03, 0.5); }
  fin() { [196, 541, 1060, 1752, 2620].forEach((f, i) => this.nota(f, f * 0.999, 1.8 - i * 0.26, 0.2 / (i + 1.2))); }
}

const oyentes = new Set<() => void>();
let taller: Taller | null = null, fuente: Sonora | null = null, prendido = false;
const avisar = () => oyentes.forEach((o) => o());

export const sonido = {
  suscribir: (o: () => void) => { oyentes.add(o); return () => { oyentes.delete(o); }; },
  estado: () => (fuente ? (prendido ? 'si' : 'no') : 'nada') as 'si' | 'no' | 'nada',
  conectar(s: Sonora | null) {
    if (s === fuente) return;
    if (fuente) fuente.sonidos = {};
    fuente = s;
    if (s) s.sonidos = { golpe: () => sonido.golpe(), fin: () => prendido && taller?.fin() };
    else taller?.seguir({ corte: 0, rodar: 0, plegar: 0, arco: 0, horno: 0, polvo: 0, luz: 0 });
    // Sin nada a la vista tampoco está el botón para apagarlo: no puede quedar sonando.
    if (prendido) taller?.volumen(s ? 0.42 : 0);
    avisar();
  },
  async alternar() {
    prendido = !prendido; enElEquipo.guardar('mw-sonido', prendido ? 'si' : 'no');
    if (prendido) { taller ??= new Taller(); await taller.despertar(); taller.volumen(0.42); } else taller?.volumen(0);
    avisar();
  },
  // El que lo dejó prendido la otra vez lo recupera, pero recién cuando toca algo: el navegador no deja sonar antes.
  retomar() { if (!prendido && enElEquipo.recordar('mw-sonido') === 'si') void sonido.alternar(); },
  golpe() { if (prendido) taller?.golpe(); },
  seguir: () => { if (prendido && taller && fuente) taller.seguir(fuente.estado); },
};

if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
  if (!taller || !prendido) return;
  if (document.hidden) { taller.volumen(0, 0.05); setTimeout(() => document.hidden && taller?.dormir(), 200); } else void taller.despertar().then(() => taller?.volumen(fuente ? 0.42 : 0));
});
