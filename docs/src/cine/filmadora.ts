import { AddEquation, CustomBlending, FloatType, NearestFilter, OneFactor, Vector2, WebGLRenderTarget } from 'three';
import type { Cine } from './cine';
import { camaraPlena, pasada } from './texturas';

const halton = (i: number, base: number) => { let f = 1, r = 0; for (let n = i + 1; n > 0; n = Math.floor(n / base)) { f /= base; r += f * (n % base); } return r; };

// Filma la escena fuera de tiempo real, para los videos y las imágenes de la página (`scripts/filmar.mjs`). Cada cuadro junta varios
// instantes, que es el desenfoque de una cámara de verdad, y en cada uno corre la cámara una fracción de píxel: así no quedan bordes
// dentados. Entrega 16 bits por canal: en los fondos oscuros es la diferencia entre un degradé y una escalera.
export class Filmadora {
  private suma: WebGLRenderTarget; private salida: WebGLRenderTarget; private crudo: Float32Array;
  private copiar = pasada('uniform sampler2D t; uniform float peso; void main(){ sal = min(texture(t,vUv),vec4(64.))*peso; }', { t: { value: null }, peso: { value: 1 } });
  readonly w: number; readonly h: number;

  constructor(private c: Cine, private porPx: number) {
    const a = new Vector2(); c.partes.r.getDrawingBufferSize(a); this.w = a.x; this.h = a.y;
    const op = { type: FloatType, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter };
    this.suma = new WebGLRenderTarget(a.x, a.y, op); this.salida = new WebGLRenderTarget(a.x, a.y, op); this.crudo = new Float32Array(a.x * a.y * 4);
    Object.assign(this.copiar.material, { blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor });
  }

  cuadro(instantes: number, poner: (i: number) => void) {
    const { c, w, h } = this, { r, post } = c.partes, u = this.copiar.material.uniforms;
    r.setRenderTarget(this.suma); r.setClearColor(0, 0); r.clear();
    for (let i = 0; i < instantes; i++) {
      poner(i);
      const v = c.cam.view!;
      v.offsetX += (halton(i, 2) - 0.5) / this.porPx; v.offsetY += (halton(i, 3) - 0.5) / this.porPx; c.cam.updateProjectionMatrix();
      post.tomar(c.escena, c.cam);
      u.t.value = post.blanco.texture; u.peso.value = 1 / instantes;
      r.autoClear = false; r.setRenderTarget(this.suma); r.render(this.copiar.escena, camaraPlena); r.autoClear = true;
    }
    post.componer(this.suma, this.salida);
    r.readRenderTargetPixels(this.salida, 0, 0, w, h, this.crudo); r.setRenderTarget(null);
    const rgb = new Uint16Array(w * h * 3);
    for (let y = 0, j = 0; y < h; y++) for (let x = 0, k = (h - 1 - y) * w * 4; x < w; x++, k += 4) for (let q = 0; q < 3; q++) rgb[j++] = Math.min(1, Math.max(0, this.crudo[k + q])) * 65535 + 0.5;
    return rgb;
  }

  soltar() { this.suma.dispose(); this.salida.dispose(); this.copiar.soltar(); }
}
