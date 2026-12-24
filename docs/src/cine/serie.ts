import {
  Fog, GLSL3, InstancedMesh, Matrix4, NoToneMapping, Object3D, PerspectiveCamera, PlaneGeometry, RawShaderMaterial, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, type BufferGeometry, type WebGLRenderTarget,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Curvado, Pliegue, extruir, perfilPlanchuela } from './geometria';
import { acero, crearUniformes } from './material';
import { A, ALA, B_ALA, FRENTE, H_ARO, LOGO_M, LOGO_W, L_PLIEGUE, R_ARO, T, T_ARO, acotar, mezcla, suave, type P } from './medidas';
import { Post } from './post';
import { MINIMA, Ritmo, menosEscala } from './ritmo';
import { soltarContexto } from './contexto';
import { entorno, texturaAcero, texturaPalabra } from './texturas';

const X1 = A + L_PLIEGUE;

function piezaUnida() {
  const costura = (x: number) => (a: P, b: P) => Math.abs(Math.abs(a[0]) - x) < 1e-6 && a[0] === b[0] && Math.abs(a[1]) <= B_ALA + 1e-6 && Math.abs(b[1]) <= B_ALA + 1e-6;
  const frente = extruir({ contorno: FRENTE, agujeros: [LOGO_M, LOGO_W], sinBorde: costura(A) });
  const lisas: BufferGeometry[] = [], alas: BufferGeometry[] = [];
  for (const s of [1, -1] as const) {
    const p = new Pliegue(s, A, B_ALA); p.doblar(Math.PI / 2); lisas.push(p.geo);
    const c: P[] = [[X1, -B_ALA], [X1 + ALA - 0.25, -B_ALA], [X1 + ALA, -B_ALA + 0.25], [X1 + ALA, B_ALA - 0.25], [X1 + ALA - 0.25, B_ALA], [X1, B_ALA]];
    const u = p.punta(Math.PI / 2);
    alas.push(extruir({ contorno: c.map(([x, y]): P => [s * x, y]), sinBorde: costura(X1) }).applyMatrix4(new Matrix4().makeTranslation(s * u.x, 0, u.z).multiply(new Matrix4().makeRotationY((s * Math.PI) / 2)).multiply(new Matrix4().makeTranslation(-s * X1, 0, 0))));
  }
  const rm = R_ARO - T_ARO / 2, aro = new Curvado(2 * Math.PI * rm, rm, perfilPlanchuela(H_ARO, T_ARO), 44);
  aro.avanzar(1); lisas.push(aro.geo.translate(0, -rm, T / 2 + H_ARO / 2));
  return mergeGeometries([frente, mergeGeometries(lisas), mergeGeometries(alas)], true).translate(0, 2.6, 1.1);
}

export class Serie {
  private r: WebGLRenderer; private post: Post; private escena = new Scene(); private cam = new PerspectiveCamera(26, 1, 1, 400);
  private U = crearUniformes(); private piezas: InstancedMesh; private sombras: InstancedMesh; private env: WebGLRenderTarget; private soltables: { dispose: () => void }[] = [];
  private lugar: Vector3[] = []; private k: Float32Array; private meta = 1; private suave = 1; private tiempo = 0; private raf = 0; private quieto = false;
  private mira = new Vector2(); private miraObj = new Vector2(); private aux = new Object3D(); private w = 1; private h = 1; private escala = 1; private ritmo = new Ritmo();

  constructor(lienzo: HTMLCanvasElement, private nivel: 'alto' | 'medio' | 'bajo', readonly tope: number) {
    this.r = new WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    this.r.toneMapping = NoToneMapping; this.r.outputColorSpace = SRGBColorSpace;
    this.post = new Post(this.r, nivel === 'bajo' ? 2 : 4, 5);
    this.env = entorno(this.r, 'taller');
    const ac = texturaAcero(this.r, 512), pa = texturaPalabra();
    this.U.tAcero.value = ac.texture; this.U.tPalabra.value = pa; this.soltables.push(ac, pa, this.env);
    this.U.uPintura.value = 1; this.U.uCurado.value = 1; this.U.uFilas.value = 12;
    this.escena.environment = this.env.texture; this.escena.environmentIntensity = 0.95; this.escena.fog = new Fog(0x0f0f11, 40, 120);

    const base = { color: '#8d9298', rugo: 0.4, grano: 0.3 };
    const mats = [acero(this.U, { ...base, partes: ['FRENTE', 'PINTABLE'] }), acero(this.U, { ...base, partes: ['PINTABLE'] }), acero(this.U, { ...base, partes: ['PERFORADA', 'PINTABLE'] })];
    mats.forEach((m) => { m.side = 2; });
    this.piezas = new InstancedMesh(piezaUnida(), mats, tope); this.piezas.frustumCulled = false;
    this.sombras = new InstancedMesh(new PlaneGeometry(8.4, 6.4).rotateX(-Math.PI / 2), new RawShaderMaterial({
      glslVersion: GLSL3, transparent: true, depthWrite: false,
      vertexShader: 'uniform mat4 modelViewMatrix,projectionMatrix; in vec3 position; in vec2 uv; in mat4 instanceMatrix; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
      fragmentShader: 'precision highp float; in vec2 vUv; out vec4 sal; void main(){ vec2 q=abs(vUv-.5)*2.; float d=length(max(q-vec2(.4,.24),0.)/vec2(.6,.76)); sal=vec4(vec3(.004),pow(1.-clamp(d,0.,1.),1.8)*.8); }',
    }), tope); this.sombras.frustumCulled = false;
    this.escena.add(this.sombras, this.piezas);
    this.k = new Float32Array(tope); this.k[0] = 1;

    const celdas: { x: number; z: number; d: number }[] = [];
    for (let f = 0; f < 26; f++) for (let c = -15; c <= 15; c++) { const x = c * 6.7 + (f % 2) * 0.01, z = -f * 6.4; celdas.push({ x, z, d: Math.hypot(x * 0.86, z * 0.8) }); }
    this.lugar = celdas.sort((a, b) => a.d - b.d || a.x - b.x).slice(0, tope).map((c) => new Vector3(c.x, 0, c.z));
    this.colocar(true);
  }

  cantidad(n: number) { this.meta = acotar(Math.round(n), 1, this.tope); }
  mirar(x: number, y: number) { this.miraObj.set(x, y); }

  medir(w: number, h: number) {
    this.w = w; this.h = h;
    const dpr = Math.min(devicePixelRatio || 1, this.nivel === 'alto' ? 2 : this.nivel === 'medio' ? 1.5 : 1.25, Math.sqrt((this.nivel === 'alto' ? 2.6e6 : 1e6) / (w * h))) * this.escala;
    this.r.setPixelRatio(dpr); this.r.setSize(w, h, false);
    const a = new Vector2(); this.r.getDrawingBufferSize(a); this.post.tam(a.x, a.y);
  }

  private colocar(todo = false) {
    let hasta = 0;
    for (let i = 0; i < this.tope; i++) {
      const k = this.k[i];
      if (k > 0) hasta = i + 1;
      if (!todo && k >= 1 && i < this.meta) continue;
      const e = 1 - (1 - k) ** 3, rebote = Math.sin(Math.min(1, k) * Math.PI) * 0.08;
      this.aux.position.copy(this.lugar[i]); this.aux.position.y = (1 - e) * 3.4; this.aux.rotation.y = -0.5 + (1 - e) * 0.5;
      this.aux.scale.setScalar(k <= 0 ? 0 : Math.min(1, 0.5 + e * 0.5) + rebote * (1 - e)); this.aux.updateMatrix(); this.piezas.setMatrixAt(i, this.aux.matrix);
      this.aux.position.y = 0; this.aux.scale.setScalar(k <= 0 ? 0 : e); this.aux.position.z -= 0.2; this.aux.updateMatrix(); this.sombras.setMatrixAt(i, this.aux.matrix);
    }
    this.piezas.count = this.sombras.count = hasta;
    this.piezas.instanceMatrix.needsUpdate = this.sombras.instanceMatrix.needsUpdate = true;
  }

  private cuadro(dt: number) {
    this.tiempo += dt;
    this.mira.lerp(this.miraObj, 1 - Math.exp(-dt * 3.2));
    const lm = Math.log(this.meta), ls = Math.log(this.suave), paso = 1 - Math.exp(-dt * 2.6);
    this.suave = Math.exp(ls + (lm - ls) * paso);
    let mueve = false;
    const frente = this.suave * 1.02 + 0.6;
    for (let i = 0; i < this.tope; i++) {
      const va = i < this.meta && i < Math.max(1, frente) ? 1 : 0, k = this.k[i];
      if (k === va) continue;
      this.k[i] = va ? Math.min(1, k + dt / 0.55) : Math.max(0, k - dt / 0.22); mueve = true;
    }
    if (mueve || !this.quieto) this.colocar(!mueve);
    this.quieto = !mueve;

    const n = this.suave, m = Math.sqrt(n), ancho = 7.2 + (m - 1) * 8.4, hondo = (m - 1) * 5.4, asp = this.w / this.h, t = acotar(Math.log(n) / Math.log(400));
    const el = mezcla(13, 27, suave(t)) - this.mira.y * 1.6, az = mezcla(6, -14, suave(t)) + this.mira.x * 4;
    const tan = Math.tan((this.cam.fov / 2) * (Math.PI / 180)), dist = Math.max(ancho / (2 * tan * Math.max(asp, 0.62)), (6.6 + hondo * 0.62) / (2 * tan) * 1.25) * mezcla(1.12, 0.84, t);
    const ce = Math.cos((el * Math.PI) / 180), se = Math.sin((el * Math.PI) / 180), a = (az * Math.PI) / 180, cz = -hondo * 0.42;
    this.cam.position.set(Math.sin(a) * ce * dist, 2.3 + se * dist, cz + Math.cos(a) * ce * dist);
    this.cam.aspect = asp; this.cam.near = dist * 0.1; this.cam.far = dist * 4 + 60;
    this.cam.setViewOffset(this.w, this.h, asp > 1 ? -this.w * mezcla(0.16, 0.04, t) : 0, this.h * (asp > 1 ? -0.03 : -0.02), this.w, this.h);
    this.cam.updateProjectionMatrix(); this.cam.lookAt(0, 2.3, cz); this.cam.updateMatrixWorld();
    const fog = this.escena.fog as Fog; fog.near = dist * 0.95; fog.far = dist * 2.5;

    const f = dist / 16, U = this.U, caja = (i: number, x: number, y: number, z: number, w: number, h: number, r: number, g: number, b: number, v: number) => {
      const c = U.uCajaC.value[i].set(x * f, y * f, cz + z * f), nn = new Vector3(0, 1, cz).sub(c).normalize(), u = new Vector3().crossVectors(new Vector3(0, 1, 0), nn).normalize();
      U.uCajaU.value[i].copy(u).multiplyScalar(w * f); U.uCajaW.value[i].crossVectors(nn, u).multiplyScalar(h * f); U.uCajaColor.value[i].set(r, g, b).multiplyScalar(v);
    };
    caja(0, -8 + this.mira.x * 3, 8, 6, 3, 3, 0.95, 1, 1.08, 4.6); caja(1, 9, 5, -7, 0.8, 5, 1, 0.98, 0.95, 5.2); caja(2, 0, 12, -5, 7, 1.4, 1, 1, 1, 3.4);
    const u = this.post.u; u.uTiempo.value = this.tiempo; u.uBloom.value = 0.24; u.uExp.value = 1; u.uVineta.value = 0.4; u.uGranoF.value = 0.05;
    u.uFondoA.value.setStyle('#212226', 'srgb-linear'); u.uFondoB.value.setStyle('#0e0e10', 'srgb-linear'); u.uFondoC.value.set(0.6, 0.55);
  }

  dibujar(dt: number) { this.cuadro(Math.min(dt, 0.05)); this.post.dibujar(this.escena, this.cam); }
  congelar(n: number) { this.pausar(); this.cantidad(n); this.suave = n; for (let i = 0; i < 90; i++) this.cuadro(1 / 60); this.post.dibujar(this.escena, this.cam); }
  correr() {
    if (this.raf) return;
    let previo = performance.now();
    const paso = (t: number) => {
      this.raf = requestAnimationFrame(paso); const dt = (t - previo) / 1000; previo = t; this.dibujar(dt);
      const m = this.ritmo.sumar(dt); if (m !== null && m > 1 / 40 && this.escala > MINIMA) { this.escala = menosEscala(this.escala, m); this.medir(this.w, this.h); }
    };
    this.raf = requestAnimationFrame(paso);
  }
  pausar() { cancelAnimationFrame(this.raf); this.raf = 0; }
  soltar() { this.pausar(); this.piezas.geometry.dispose(); [this.piezas.material, this.sombras.material].flat().forEach((m) => m.dispose()); this.sombras.geometry.dispose(); this.piezas.dispose(); this.sombras.dispose(); this.soltables.forEach((s) => s.dispose()); this.post.soltar(); this.r.dispose(); soltarContexto(this.r); }
}
