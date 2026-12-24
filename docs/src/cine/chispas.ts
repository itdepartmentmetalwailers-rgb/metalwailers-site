import { AddEquation, BufferAttribute, CustomBlending, DoubleSide, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, RawShaderMaterial, Vector2, Vector3, ZeroFactor } from 'three';

export const ADITIVO = { blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, transparent: true, depthWrite: false } as const;

export class Chispas {
  malla: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  private pos: Float32Array; private vel: Float32Array; private vida: Float32Array; private dura: Float32Array;
  private aPos: InstancedBufferAttribute; private aVel: InstancedBufferAttribute; private aVida: InstancedBufferAttribute;
  private proxima = 0;
  vivas = 0;
  constructor(readonly n: number) {
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.vida = new Float32Array(n * 2); this.dura = new Float32Array(n);
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.aPos = new InstancedBufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
    this.aVel = new InstancedBufferAttribute(this.vel, 3).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
    this.aVida = new InstancedBufferAttribute(this.vida, 2).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
    g.setAttribute('iPos', this.aPos); g.setAttribute('iVel', this.aVel); g.setAttribute('iVida', this.aVida);
    const m = new RawShaderMaterial({
      glslVersion: GLSL3, side: DoubleSide, ...ADITIVO,
      uniforms: { uAsp: { value: new Vector2(1, 1) }, uEstela: { value: 0.028 }, uAncho: { value: 0.0021 }, uFrio: { value: 0 } },
      vertexShader: `precision highp float; uniform mat4 viewMatrix, projectionMatrix; uniform vec2 uAsp; uniform float uEstela, uAncho;
        in vec3 position; in vec3 iPos; in vec3 iVel; in vec2 iVida; out float vV; out vec2 vQ;
        void main(){ vV = iVida.x; vQ = position.xy;
          if(iVida.x<=0.){ gl_Position = vec4(2.,2.,2.,1.); return; }
          vec4 a = projectionMatrix*viewMatrix*vec4(iPos,1.), b = projectionMatrix*viewMatrix*vec4(iPos-iVel*uEstela,1.);
          vec2 d = a.xy/a.w*uAsp-b.xy/b.w*uAsp; d = length(d)<1e-5?vec2(0.,1.):normalize(d);
          vec4 c = mix(b,a,position.y); c.xy += vec2(-d.y,d.x)/uAsp*position.x*uAncho*iVida.y*c.w; gl_Position = c; }`,
      fragmentShader: `precision highp float; uniform float uFrio; in float vV; in vec2 vQ; out vec4 sal;
        void main(){ float f = (1.-abs(vQ.x))*smoothstep(0.,.9,vQ.y); float t = vV;
          vec3 c = mix(vec3(1.6,.26,.03), mix(vec3(3.4,1.25,.22),vec3(4.6,3.4,2.3),smoothstep(.55,.95,t)), smoothstep(.05,.5,t));
          c = mix(c, c.bgr*vec3(.8,.95,1.25), uFrio*smoothstep(.6,.95,t));
          sal = vec4(c*f*smoothstep(0.,.25,t)*1.7,0.); }`,
    });
    this.malla = new Mesh(g, m);
    this.malla.frustumCulled = false;
    this.malla.renderOrder = 5;
  }
  emitir(p: Vector3, dir: Vector3, apertura: number, fuerza: number, cantidad: number, duracion = 0.7) {
    for (let k = 0; k < cantidad; k++) {
      const i = this.proxima; this.proxima = (i + 1) % this.n;
      const f = fuerza * (0.35 + Math.random() ** 2 * 0.95);
      const ax = (Math.random() - 0.5) * 2 * apertura, ay = (Math.random() - 0.5) * 2 * apertura, az = (Math.random() - 0.5) * 2 * apertura;
      const l = Math.hypot(dir.x + ax, dir.y + ay, dir.z + az) || 1;
      this.pos.set([p.x, p.y, p.z], i * 3);
      this.vel.set([((dir.x + ax) / l) * f, ((dir.y + ay) / l) * f, ((dir.z + az) / l) * f], i * 3);
      this.dura[i] = duracion * (0.4 + Math.random() * 0.9);
      this.vida[i * 2] = 1; this.vida[i * 2 + 1] = 0.6 + Math.random() * 0.9;
    }
  }
  apagar() { this.vida.fill(0); }
  paso(dt: number, piso: (x: number, z: number) => number) {
    let vivas = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.vida[i * 2] <= 0) continue;
      this.vida[i * 2] -= dt / this.dura[i];
      if (this.vida[i * 2] <= 0) { this.vida[i * 2] = 0; continue; }
      vivas++;
      const j = i * 3;
      this.vel[j + 1] -= 9.8 * 1.5 * dt;
      const roce = Math.exp(-dt * 1.4);
      this.vel[j] *= roce; this.vel[j + 2] *= roce;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      const y = piso(this.pos[j], this.pos[j + 2]);
      if (this.pos[j + 1] < y && this.vel[j + 1] < 0) {
        this.pos[j + 1] = y; this.vel[j + 1] *= -(0.25 + Math.random() * 0.3);
        this.vel[j] = this.vel[j] * 0.7 + (Math.random() - 0.5) * 0.8; this.vel[j + 2] = this.vel[j + 2] * 0.7 + (Math.random() - 0.5) * 0.8;
      }
    }
    this.vivas = vivas;
    this.malla.visible = vivas > 0;
    if (vivas) { this.aPos.needsUpdate = this.aVel.needsUpdate = this.aVida.needsUpdate = true; }
  }
}
