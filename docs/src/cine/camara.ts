import { MathUtils, Vector3, type PerspectiveCamera } from 'three';
import { acotar, masSuave, mezcla } from './medidas';

// `alto` y `ancho` son las unidades que tienen que entrar en cuadro: la distancia sale de ahí para cualquier pantalla.
// `d` y `m` corren el cuadro (compu y celular) en fracción de pantalla, sin tocar la perspectiva.
// `mAncho` acerca el cuadro sólo en el celular, donde el ancho manda y las tomas abiertas quedan chicas.
export type Clave = { t: number; obj: [number, number, number]; az: number; el: number; alto: number; ancho: number; mAncho?: number; fov: number; d: [number, number]; m: [number, number]; giro?: number };

const claveEn = (claves: Clave[], t: number) => {
  let i = 0;
  while (i < claves.length - 2 && claves[i + 1].t <= t) i++;
  const a = claves[i], b = claves[i + 1] ?? a;
  const k = b === a ? 0 : masSuave(acotar((t - a.t) / (b.t - a.t)));
  const n = (x: number, y: number) => mezcla(x, y, k);
  return {
    obj: [n(a.obj[0], b.obj[0]), n(a.obj[1], b.obj[1]), n(a.obj[2], b.obj[2])] as const, az: n(a.az, b.az), el: n(a.el, b.el), alto: n(a.alto, b.alto), ancho: n(a.ancho, b.ancho), mAncho: n(a.mAncho ?? a.ancho, b.mAncho ?? b.ancho),
    fov: n(a.fov, b.fov), dx: [n(a.d[0], b.d[0]), n(a.m[0], b.m[0])], dy: [n(a.d[1], b.d[1]), n(a.m[1], b.m[1])], giro: n(a.giro ?? 0, b.giro ?? 0),
  };
};

// Un recorte a medida para la portada: en qué punto de la pantalla cae lo que se mira y cuántos píxeles mide una unidad. La cámara queda
// quieta y sólo cambia el recorte, así el video y la escena en vivo calzan uno sobre el otro en cualquier tamaño.
export type Ventana = { x: number; y: number; unidad: number };
type Ajustes = { sigue?: readonly [number, number]; orbita?: readonly [number, number]; ventana?: Ventana };

const objetivo = new Vector3();

export function encuadrar(cam: PerspectiveCamera, claves: Clave[], t: number, w: number, h: number, carro: number, mira: { x: number; y: number }, { sigue = [0, 0], orbita = [0, 0], ventana }: Ajustes = {}) {
  const c = claveEn(claves, t), asp = w / h, celu = acotar((1.05 - asp) / 0.35);
  const tan = Math.tan(MathUtils.degToRad(c.fov / 2));
  const dist = ventana ? c.alto / (2 * tan) : Math.max(c.alto / (2 * tan), mezcla(c.ancho, c.mAncho, celu) / (2 * tan * asp)), va = mezcla(0.1, 0.5, celu);
  const az = MathUtils.degToRad(c.az + mira.x * orbita[0]), el = MathUtils.degToRad(acotar(c.el - mira.y * orbita[1], 2, 88));
  objetivo.set(carro + c.obj[0] + sigue[0] * va, c.obj[1], c.obj[2] + sigue[1] * va);
  cam.position.set(objetivo.x + Math.sin(az) * Math.cos(el) * dist, objetivo.y + Math.sin(el) * dist, objetivo.z + Math.cos(az) * Math.cos(el) * dist);
  cam.up.set(Math.sin(MathUtils.degToRad(c.giro)), Math.cos(MathUtils.degToRad(c.giro)), 0);
  cam.fov = ventana ? MathUtils.radToDeg(2 * Math.atan(h / (ventana.unidad * 2 * dist))) : c.fov; cam.aspect = asp; cam.near = Math.max(0.1, dist * 0.08); cam.far = dist + 60;
  const dx = ventana ? ventana.x / w - 0.5 : mezcla(c.dx[0], c.dx[1], celu), dy = ventana ? 0.5 - ventana.y / h : mezcla(c.dy[0], c.dy[1], celu);
  cam.setViewOffset(w, h, -dx * w, dy * h, w, h);
  cam.updateProjectionMatrix();
  cam.lookAt(objetivo);
  cam.updateMatrixWorld();
  return dist;
}
