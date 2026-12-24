import { BoxGeometry, CylinderGeometry, Group, InstancedMesh, Mesh, type BufferGeometry, type MeshStandardMaterial } from 'three';
import { conAtributos, extruir, torneado } from './geometria';
import { ALA, COLUMNAS, L_PLIEGUE, A, R_AGUJERO, T, type P } from './medidas';

const malla = (g: BufferGeometry, m: MeshStandardMaterial) => { const o = new Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const barra = (perfil: P[], largo: number, m: MeshStandardMaterial, bisel = 0.018) => malla(extruir({ contorno: perfil, t: largo, bisel }), m);
const caja = (w: number, h: number, d: number, m: MeshStandardMaterial, bisel = 0.03) => barra([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, m, bisel);
export const cilindro = (r: number, h: number, m: MeshStandardMaterial, lados = 64) => {
  const b = Math.min(0.03, r * 0.2);
  return malla(torneado([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r, h / 2 - b], [r - b, h / 2], [0, h / 2]], lados), m);
};

export function cabezalLaser(oscuro: MeshStandardMaterial, cobre: MeshStandardMaterial) {
  const g = new Group();
  g.add(malla(torneado([[0.012, 0.075], [0.03, 0.07], [0.05, 0.085], [0.115, 0.24], [0.13, 0.26], [0.13, 0.36], [0.12, 0.375]], 72), cobre));
  g.add(malla(torneado([[0.12, 0.37], [0.19, 0.38], [0.205, 0.4], [0.205, 0.56], [0.19, 0.58], [0.165, 0.59], [0.165, 0.68], [0.23, 0.7], [0.25, 0.72], [0.25, 1.5], [0.235, 1.52], [0.2, 1.53], [0.2, 3.6], [0, 3.6]], 72), oscuro));
  return g;
}

export function punzonera(oscuro: MeshStandardMaterial, claro: MeshStandardMaterial) {
  const g = new Group(), arriba = new Group(), cabezas: Group[] = [];
  const x0 = A + L_PLIEGUE;
  for (const s of [-1, 1]) {
    const c = new Group();
    const cuerpo = caja(ALA + 0.05, 0.62, 0.62, oscuro); cuerpo.position.y = 0.72; c.add(cuerpo);
    const placa = caja(ALA - 0.1, 0.14, 0.5, claro, 0.015); placa.position.y = 0.36; c.add(placa);
    for (let i = 0; i < COLUMNAS; i++) {
      const p = cilindro(R_AGUJERO - 0.006, 0.44, claro, 40); p.position.set(s * (0.4 + i * 0.4) - s * (ALA / 2), 0.13, 0); c.add(p);
    }
    c.position.x = s * (x0 + ALA / 2);
    c.userData.x = c.position.x; c.userData.s = s;
    cabezas.push(c); arriba.add(c);
    const base = caja(ALA + 0.05, 0.5, 0.85, oscuro); base.position.set(s * (x0 + ALA / 2), -0.29, 0); g.add(base);
    const pie = caja(1.1, 1.2, 0.7, oscuro); pie.position.set(s * (x0 + ALA / 2), -1.1, 0); g.add(pie);
  }
  const viga = caja(11, 0.9, 1, oscuro); viga.position.y = 1.5; arriba.add(viga);
  g.add(arriba);
  return { grupo: g, arriba, cabezas };
}

export function plegadora(oscuro: MeshStandardMaterial, claro: MeshStandardMaterial) {
  const g = new Group(), punzon = new Group();
  const perfil: P[] = [[-0.018, 0.012], [0.018, 0.012], [0.2, 0.3], [0.2, 0.92], [0.34, 1.12], [0.34, 1.5], [-0.24, 1.5], [-0.24, 1.12], [-0.12, 0.92], [-0.12, 0.2]];
  punzon.add(barra(perfil, 5.9, claro, 0.01));
  const porta = caja(1.05, 0.7, 6.3, oscuro); porta.position.y = 1.82; punzon.add(porta);
  const viga = caja(0.62, 4.6, 6.6, oscuro); viga.position.y = 4.45; punzon.add(viga);
  g.add(punzon);
  g.add(barra([[-0.7, -0.95], [0.7, -0.95], [0.7, 0], [0.28, 0], [0.03, -0.3], [-0.03, -0.3], [-0.28, 0], [-0.7, 0]], 5.9, claro, 0.012));
  const cama = caja(1.5, 0.75, 6.6, oscuro); cama.position.y = -1.33; g.add(cama);
  return { grupo: g, punzon };
}

export const RODILLO = { arriba: 0.5, abajo: 0.42, x: 0.66 };
export function rodillos(oscuro: MeshStandardMaterial, claro: MeshStandardMaterial) {
  const g = new Group(), giran: { o: Mesh; r: number; s: number }[] = [];
  const poner = (r: number, x: number, y: number, s: number) => {
    const o = cilindro(r, 2.5, claro, 96); o.rotation.x = Math.PI / 2; o.position.set(x, y, 0);
    const eje = new Group(); eje.position.set(x, y, 0); o.position.set(0, 0, 0); eje.add(o);
    for (const z of [-1.36, 1.36]) { const c = cilindro(r * 0.55, 0.3, claro, 48); c.rotation.x = Math.PI / 2; c.position.z = z; eje.add(c); }
    for (let k = 0; k < 6; k++) { const t = cilindro(0.032, 0.05, oscuro, 12); t.rotation.x = Math.PI / 2; const a = (k / 6) * Math.PI * 2; t.position.set(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, 1.26); eje.add(t); }
    g.add(eje); giran.push({ o: eje as unknown as Mesh, r, s });
  };
  poner(RODILLO.arriba, 0, RODILLO.arriba + 0.03, 1);
  poner(RODILLO.abajo, RODILLO.x, -RODILLO.abajo - 0.03, -1);
  poner(RODILLO.abajo, -RODILLO.x, -RODILLO.abajo + 0.075, -1);
  const lateral = (z: number) => { const p = barra([[-1.35, -1.6], [1.35, -1.6], [1.15, 0.5], [0.5, 1.28], [-0.5, 1.28], [-1.15, 0.5]], 0.26, oscuro, 0.03); p.position.z = z; g.add(p); };
  lateral(-1.66);
  const base = caja(3.4, 0.24, 4, oscuro); base.position.y = -1.5; g.add(base);
  return { grupo: g, giran };
}

export function antorcha(oscuro: MeshStandardMaterial, cobre: MeshStandardMaterial) {
  const g = new Group();
  g.add(malla(torneado([[0.012, 0.1], [0.022, 0.1], [0.022, 0.16], [0.075, 0.16], [0.085, 0.18], [0.095, 0.42], [0.095, 0.62], [0.085, 0.64]], 48), cobre));
  g.add(malla(torneado([[0.085, 0.63], [0.12, 0.65], [0.13, 0.68], [0.13, 1.15], [0.105, 1.2], [0.105, 3.4], [0, 3.4]], 48), oscuro));
  return g;
}

export function tapones(n: number, m: MeshStandardMaterial) {
  const o = new InstancedMesh(conAtributos(new CylinderGeometry(R_AGUJERO - 0.006, R_AGUJERO - 0.006, T, 32)), m, n);
  o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
  return o;
}

export function paredesDeAgujeros(n: number, m: MeshStandardMaterial) {
  const g = conAtributos(new CylinderGeometry(R_AGUJERO, R_AGUJERO, T, 36, 1, true));
  const nor = g.getAttribute('normal'), idx = g.getIndex()!, canto = g.getAttribute('canto'), alto = g.getAttribute('alto'), p = g.getAttribute('position');
  for (let i = 0; i < nor.count; i++) { nor.setXYZ(i, -nor.getX(i), 0, -nor.getZ(i)); canto.setX(i, 1); alto.setX(i, p.getY(i) > 0 ? 1 : 0); }
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i); idx.setX(i, idx.getX(i + 1)); idx.setX(i + 1, a); }
  g.rotateX(Math.PI / 2);
  const o = new InstancedMesh(g, m, n);
  o.frustumCulled = false; o.count = 0;
  return o;
}

export function ganchos(m: MeshStandardMaterial) {
  const g = new Group();
  for (const s of [-1, 1]) { const v = malla(conAtributos(new CylinderGeometry(0.022, 0.022, 6, 16)), m); v.position.set(s * 1.5, 5.55, 0); g.add(v); }
  return g;
}

export const piso = (m: MeshStandardMaterial) => { const o = malla(conAtributos(new BoxGeometry(60, 0.02, 60)), m); o.castShadow = false; return o; };
