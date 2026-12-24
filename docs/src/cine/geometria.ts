import { BufferAttribute, BufferGeometry, Float32BufferAttribute, LatheGeometry, ShapeUtils, Vector2 } from 'three';
import { L_PLIEGUE, T, type P } from './medidas';

const areaCon = (c: P[]) => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const antihorario = (c: P[]) => (areaCon(c) > 0 ? c : [...c].reverse());
const horario = (c: P[]) => (areaCon(c) < 0 ? c : [...c].reverse());

export function circulo(x: number, y: number, r: number, n = 48): P[] {
  return Array.from({ length: n }, (_, i): P => [x + r * Math.cos((i / n) * Math.PI * 2), y + r * Math.sin((i / n) * Math.PI * 2)]);
}

class Malla {
  pos: number[] = []; nor: number[] = []; hoja: number[] = []; canto: number[] = []; alto: number[] = []; idx: number[] = [];
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, canto: number, alto: number) {
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.hoja.push(x, y); this.canto.push(canto); this.alto.push(alto);
    return this.pos.length / 3 - 1;
  }
  geometria() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3));
    g.setAttribute('hoja', new Float32BufferAttribute(this.hoja, 2));
    g.setAttribute('canto', new Float32BufferAttribute(this.canto, 1));
    g.setAttribute('alto', new Float32BufferAttribute(this.alto, 1));
    g.setIndex(this.idx);
    return g;
  }
}

type Extrusion = { contorno: P[]; agujeros?: P[][]; t?: number; bisel?: number; sinBorde?: (a: P, b: P) => boolean };

// ExtrudeGeometry bisela todos los bordes por igual; acá el que se une a un pliegue va sin bisel ni pared
// (si no, aparece una costura justo donde la chapa tiene que verse continua).
export function extruir({ contorno, agujeros = [], t = T, bisel = 0.007, sinBorde = () => false }: Extrusion) {
  const m = new Malla();
  const h = t / 2;
  const contornos = [antihorario(contorno), ...agujeros.map(horario)];
  const datos = contornos.map((c) => {
    const n = c.length;
    const borde = c.map((p, i) => {
      const q = c[(i + 1) % n];
      const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
      return { nx: -dy / l, ny: dx / l, libre: !sinBorde(p, q) };
    });
    const adentro = c.map((p, i): P => {
      const a = borde[(i + n - 1) % n], b = borde[i];
      const da = a.libre ? bisel : 0, db = b.libre ? bisel : 0;
      const det = a.nx * b.ny - a.ny * b.nx;
      if (Math.abs(det) < 1e-3) return [p[0] + a.nx * Math.max(da, db), p[1] + a.ny * Math.max(da, db)];
      return [p[0] + (da * b.ny - db * a.ny) / det, p[1] + (a.nx * db - b.nx * da) / det];
    });
    return { c, borde, adentro };
  });
  const tri = ShapeUtils.triangulateShape(
    datos[0].adentro.map((p) => new Vector2(...p)),
    datos.slice(1).map((d) => d.adentro.map((p) => new Vector2(...p))),
  );
  const planos = datos.flatMap((d) => d.adentro);
  const arriba = planos.map((p) => m.v(p[0], p[1], h, 0, 0, 1, 0, 1));
  const abajo = planos.map((p) => m.v(p[0], p[1], -h, 0, 0, -1, 0, 0));
  for (const [i, j, k] of tri) {
    m.idx.push(arriba[i], arriba[j], arriba[k]);
    m.idx.push(abajo[k], abajo[j], abajo[i]);
  }
  for (const { c, borde, adentro } of datos) {
    const n = c.length;
    for (let i = 0; i < n; i++) {
      const e = borde[i];
      if (!e.libre) continue;
      const j = (i + 1) % n;
      const normalEn = (k: number, otro: { nx: number; ny: number }) => {
        const s = e.nx * otro.nx + e.ny * otro.ny;
        if (s < 0.82) return [-e.nx, -e.ny];
        const x = -(e.nx + otro.nx), y = -(e.ny + otro.ny), l = Math.hypot(x, y);
        return [x / l, y / l];
      };
      const na = normalEn(i, borde[(i + n - 1) % n]), nb = normalEn(j, borde[j]);
      const franja = (p0: P, p1: P, z0: number, q0: P, q1: P, z1: number, nz: number, canto: number, a0: number, a1: number) => {
        const k = nz ? Math.SQRT1_2 : 1;
        const v0 = m.v(p0[0], p0[1], z0, na[0] * k, na[1] * k, nz * k, canto, a0);
        const v1 = m.v(p1[0], p1[1], z0, nb[0] * k, nb[1] * k, nz * k, canto, a0);
        const v2 = m.v(q1[0], q1[1], z1, nb[0] * k, nb[1] * k, nz * k, canto, a1);
        const v3 = m.v(q0[0], q0[1], z1, na[0] * k, na[1] * k, nz * k, canto, a1);
        m.idx.push(v0, v1, v2, v0, v2, v3);
      };
      franja(c[i], c[j], h - bisel, adentro[i], adentro[j], h, 1, 0.5, 1, 1);
      franja(c[i], c[j], -h + bisel, c[i], c[j], h - bisel, 0, 1, 0, 1);
      franja(adentro[i], adentro[j], -h, c[i], c[j], -h + bisel, -1, 0.5, 0, 0);
    }
  }
  return m.geometria();
}

const N_PLIEGUE = 20;

// Pliegue de largo constante: el radio se cierra a medida que el ángulo crece, como en el plegado al aire.
export class Pliegue {
  geo = new BufferGeometry();
  private pos: BufferAttribute;
  private nor: BufferAttribute;
  constructor(private lado: 1 | -1, private x0: number, private medio: number, private t = T) {
    const caras = 2 * (N_PLIEGUE + 1) * 2 + 2 * (N_PLIEGUE + 1) * 2;
    this.pos = new BufferAttribute(new Float32Array(caras * 3), 3);
    this.nor = new BufferAttribute(new Float32Array(caras * 3), 3);
    const hoja = new Float32Array(caras * 2), canto = new Float32Array(caras), alto = new Float32Array(caras), idx: number[] = [];
    const fila = (N_PLIEGUE + 1) * 2;
    for (let cara = 0; cara < 4; cara++) for (let k = 0; k <= N_PLIEGUE; k++) for (let e = 0; e < 2; e++) {
      const i = cara * fila + k * 2 + e;
      const s = (k / N_PLIEGUE) * L_PLIEGUE;
      hoja[i * 2] = lado * (x0 + s);
      hoja[i * 2 + 1] = cara < 2 ? (e ? medio : -medio) : cara === 2 ? medio : -medio;
      canto[i] = cara < 2 ? 0 : 1;
      alto[i] = cara === 0 ? 1 : cara === 1 ? 0 : e;
      if (k < N_PLIEGUE) {
        const j = i;
        if (e === 0) {
          const afuera = (cara === 0 || cara === 3) === (lado === 1);
          if (afuera) idx.push(j, j + 2, j + 3, j, j + 3, j + 1);
          else idx.push(j, j + 3, j + 2, j, j + 1, j + 3);
        }
      }
    }
    this.geo.setAttribute('position', this.pos);
    this.geo.setAttribute('normal', this.nor);
    this.geo.setAttribute('hoja', new BufferAttribute(hoja, 2));
    this.geo.setAttribute('canto', new BufferAttribute(canto, 1));
    this.geo.setAttribute('alto', new BufferAttribute(alto, 1));
    this.geo.setIndex(idx);
    this.doblar(0);
  }
  punta(ang: number) {
    if (ang < 1e-4) return { x: this.x0 + L_PLIEGUE, z: 0 };
    const r = L_PLIEGUE / ang;
    return { x: this.x0 + r * Math.sin(ang), z: -r * (1 - Math.cos(ang)) };
  }
  doblar(ang: number) {
    const h = this.t / 2, fila = (N_PLIEGUE + 1) * 2;
    for (let k = 0; k <= N_PLIEGUE; k++) {
      const s = (k / N_PLIEGUE) * L_PLIEGUE, f = (ang * k) / N_PLIEGUE;
      const r = ang < 1e-4 ? 0 : L_PLIEGUE / ang;
      const x = ang < 1e-4 ? this.x0 + s : this.x0 + r * Math.sin(f);
      const z = ang < 1e-4 ? 0 : -r * (1 - Math.cos(f));
      const nx = Math.sin(f), nz = Math.cos(f);
      for (let e = 0; e < 2; e++) {
        const y = e ? this.medio : -this.medio;
        const i = k * 2 + e;
        this.pos.setXYZ(i, this.lado * (x + nx * h), y, z + nz * h);
        this.nor.setXYZ(i, this.lado * nx, 0, nz);
        this.pos.setXYZ(fila + i, this.lado * (x - nx * h), y, z - nz * h);
        this.nor.setXYZ(fila + i, -this.lado * nx, 0, -nz);
        const g = e ? h : -h;
        for (const [c, sy] of [[2, 1], [3, -1]] as const) {
          this.pos.setXYZ(c * fila + i, this.lado * (x + nx * g), sy * this.medio, z + nz * g);
          this.nor.setXYZ(c * fila + i, 0, sy, 0);
        }
      }
    }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
    this.geo.computeBoundingSphere();
  }
}

type Perfil = { p: P[]; n: P[]; canto: number[] };

export const perfilPlanchuela = (ancho: number, t: number): Perfil => {
  const a = ancho / 2, h = t / 2, b = 0.007, k = Math.SQRT1_2;
  const p: P[] = [], n: P[] = [], canto: number[] = [];
  const lado = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, c: number) => {
    p.push([x0, y0], [x1, y1]); n.push([nx, ny], [nx, ny]); canto.push(c, c);
  };
  lado(-a + b, h, a - b, h, 0, 1, 0); lado(a - b, h, a, h - b, k, k, 0.5); lado(a, h - b, a, -h + b, 1, 0, 1); lado(a, -h + b, a - b, -h, k, -k, 0.5);
  lado(a - b, -h, -a + b, -h, 0, -1, 0); lado(-a + b, -h, -a, -h + b, -k, -k, 0.5); lado(-a, -h + b, -a, h - b, -1, 0, 1); lado(-a, h - b, -a + b, h, -k, k, 0.5);
  return { p, n, canto };
};

export const perfilTubo = (r: number, n = 28): Perfil => {
  const p: P[] = [], nor: P[] = [], canto: number[] = [];
  for (let i = 0; i < n; i++) for (const k of [i, i + 1]) {
    const a = (-k / n) * Math.PI * 2;
    p.push([r * Math.cos(a), r * Math.sin(a)]); nor.push([Math.cos(a), Math.sin(a)]); canto.push(0);
  }
  return { p, n: nor, canto };
};

// Material largo que entra derecho entre los rodillos (en el origen) y sale curvado hacia arriba.
export class Curvado {
  geo = new BufferGeometry();
  private pos: BufferAttribute;
  private nor: BufferAttribute;
  private filas: number;
  constructor(readonly largo: number, readonly radio: number, private perfil: Perfil, private tramos = 240) {
    const m = perfil.p.length, total = (tramos + 1) * m + m * 2;
    this.filas = m;
    this.pos = new BufferAttribute(new Float32Array(total * 3), 3);
    this.nor = new BufferAttribute(new Float32Array(total * 3), 3);
    const hoja = new Float32Array(total * 2), canto = new Float32Array(total), alto = new Float32Array(total).fill(1), idx: number[] = [];
    for (let i = 0; i <= tramos; i++) for (let j = 0; j < m; j++) {
      const v = i * m + j;
      hoja[v * 2] = (i / tramos) * largo; hoja[v * 2 + 1] = perfil.p[j][0] + (perfil.p[j][1] < 0 ? 5 : 0); canto[v] = perfil.canto[j];
      if (i < tramos && j % 2 === 0) idx.push(v, v + m, v + m + 1, v, v + m + 1, v + 1);
    }
    const b0 = (tramos + 1) * m;
    for (let e = 0; e < 2; e++) {
      for (let j = 0; j < m; j++) { canto[b0 + e * m + j] = 1; hoja[(b0 + e * m + j) * 2 + 1] = perfil.p[j][0]; }
      for (let j = 1; j < m - 1; j++) { const o = b0 + e * m; if (e) idx.push(o, o + j + 1, o + j); else idx.push(o, o + j, o + j + 1); }
    }
    this.geo.setAttribute('position', this.pos);
    this.geo.setAttribute('normal', this.nor);
    this.geo.setAttribute('hoja', new BufferAttribute(hoja, 2));
    this.geo.setAttribute('canto', new BufferAttribute(canto, 1));
    this.geo.setAttribute('alto', new BufferAttribute(alto, 1));
    this.geo.setIndex(idx);
    this.avanzar(0);
  }
  avanzar(q: number) {
    const uc = q * this.largo, R = this.radio, m = this.filas, { p, n } = this.perfil;
    const poner = (v: number, u: number, j: number, tapa = 0) => {
      let x: number, y: number, a: number;
      if (u >= uc) { x = u - uc; y = 0; a = 0; }
      else { a = (uc - u) / R; x = -R * Math.sin(a); y = R * (1 - Math.cos(a)); }
      const nx = Math.sin(a), ny = Math.cos(a), tx = Math.cos(a), ty = -Math.sin(a);
      this.pos.setXYZ(v, x + nx * p[j][1], y + ny * p[j][1], p[j][0]);
      if (tapa) this.nor.setXYZ(v, tapa * tx, tapa * ty, 0);
      else this.nor.setXYZ(v, nx * n[j][1], ny * n[j][1], n[j][0]);
    };
    for (let i = 0; i <= this.tramos; i++) for (let j = 0; j < m; j++) poner(i * m + j, (i / this.tramos) * this.largo, j);
    const b0 = (this.tramos + 1) * m;
    for (let j = 0; j < m; j++) { poner(b0 + j, 0, j, -1); poner(b0 + m + j, this.largo, j, 1); }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
    this.geo.computeBoundingSphere();
  }
}

// Cordón: toro aplastado con escamas; el avance se revela en el shader con el ángulo guardado en `hoja.x`.
export function cordon(radio: number, grosor: number, vueltas = 1330, lados = 6) {
  const m = new Malla();
  for (let i = 0; i <= vueltas; i++) {
    const a = (i / vueltas) * Math.PI * 2;
    const escama = 0.5 + 0.5 * Math.cos((((i / vueltas) * 190) % 1) * Math.PI);
    for (let j = 0; j <= lados; j++) {
      const b = (j / lados) * Math.PI * 0.5;
      const g = grosor * (0.93 + 0.1 * escama);
      const r = radio + g * Math.cos(b), z = g * Math.sin(b);
      const v = m.v(r * Math.cos(a), r * Math.sin(a), z, Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b), 0, escama);
      m.hoja[v * 2] = i / vueltas; m.hoja[v * 2 + 1] = j / lados;
      if (i < vueltas && j < lados) { const w = v + lados + 1; m.idx.push(v, w, w + 1, v, w + 1, v + 1); }
    }
  }
  const g = m.geometria();
  g.computeVertexNormals();
  return g;
}

export function torneado(perfil: P[], lados = 64) {
  const g = new LatheGeometry(perfil.map((p) => new Vector2(...p)), lados);
  return conAtributos(g);
}

export function conAtributos(g: BufferGeometry) {
  const n = g.getAttribute('position').count, p = g.getAttribute('position');
  const hoja = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { hoja[i * 2] = p.getX(i) + p.getZ(i); hoja[i * 2 + 1] = p.getY(i); }
  g.setAttribute('hoja', new BufferAttribute(hoja, 2));
  g.setAttribute('canto', new BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('alto', new BufferAttribute(new Float32Array(n).fill(1), 1));
  return g;
}

export class Recorrido {
  private puntos: P[];
  private acumulado: number[] = [0];
  readonly largo: number;
  constructor(c: P[]) {
    this.puntos = [...c, c[0]];
    for (let i = 1; i < this.puntos.length; i++) {
      const [a, b] = [this.puntos[i - 1], this.puntos[i]];
      this.acumulado.push(this.acumulado[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    this.largo = this.acumulado[this.acumulado.length - 1];
  }
  en(k: number): P {
    const s = Math.min(1, Math.max(0, k)) * this.largo;
    let i = 1;
    while (i < this.acumulado.length - 1 && this.acumulado[i] < s) i++;
    const a = this.puntos[i - 1], b = this.puntos[i], d = this.acumulado[i] - this.acumulado[i - 1] || 1, f = (s - this.acumulado[i - 1]) / d;
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }
  segmentos() {
    return this.puntos.slice(1).map((b, i) => ({ a: this.puntos[i], b, s0: this.acumulado[i] / this.largo, s1: this.acumulado[i + 1] / this.largo }));
  }
}
