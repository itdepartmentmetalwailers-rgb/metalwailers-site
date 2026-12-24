import { AddEquation, Color, CustomBlending, HalfFloatType, LinearFilter, OneFactor, Vector2, WebGLRenderTarget, type Camera, type Scene, type WebGLRenderer } from 'three';
import { camaraPlena, pasada } from './texturas';

const BAJAR = `uniform sampler2D t; uniform vec2 uPx; uniform float uPrimero;
vec3 S(float x,float y){ return min(texture(t,vUv+vec2(x,y)*uPx).rgb,vec3(48.)); }
void main(){ vec3 e=S(0.,0.);
 vec3 o = e*.125+(S(-2.,2.)+S(2.,2.)+S(-2.,-2.)+S(2.,-2.))*.03125+(S(0.,2.)+S(-2.,0.)+S(2.,0.)+S(0.,-2.))*.0625+(S(-1.,1.)+S(1.,1.)+S(-1.,-1.)+S(1.,-1.))*.125;
 if(uPrimero>.5){ float b=max(o.r,max(o.g,o.b)); o*=smoothstep(.9,2.2,b); }
 sal=vec4(o,1.); }`;
const SUBIR = `uniform sampler2D t; uniform vec2 uPx; uniform float uPeso;
vec3 S(float x,float y){ return texture(t,vUv+vec2(x,y)*uPx).rgb; }
void main(){ sal=vec4((S(0.,0.)*4.+(S(-1.,0.)+S(1.,0.)+S(0.,-1.)+S(0.,1.))*2.+S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.))/16.*uPeso,1.); }`;
const RAYOS = `uniform sampler2D t; uniform vec2 uSol; uniform float uLargo;
float az(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 d=(vUv-uSol)*uLargo/40.; vec2 p=vUv-d*az(gl_FragCoord.xy); float w=1.; vec3 s=vec3(0.);
 for(int i=0;i<40;i++){ s+=min(texture(t,p).rgb,vec3(6.))*w; w*=.915; p-=d; } sal=vec4(s/11.4,1.); }`;
const FINAL = `uniform sampler2D tEscena,tBloom,tRayos; uniform float uBloom,uRayos,uExp,uAsp,uTiempo,uGranoF,uVineta,uVelo; uniform vec3 uFondoA,uFondoB,uVeloColor; uniform vec2 uFondoC;
vec3 aces(vec3 c){ c*=1./.6;
 c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;
 vec3 a=c*(c+.0245786)-.000090537, b=c*(.983729*c+.4329510)+.238081; c=a/b;
 return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
vec3 srgb(vec3 c){ return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
float az(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
 vec4 e=texture(tEscena,vUv); vec3 br=texture(tBloom,vUv).rgb*uBloom+texture(tRayos,vUv).rgb*uRayos;
 vec3 c=srgb(aces((e.rgb+br)*uExp));
 vec2 q=(vUv-uFondoC)*vec2(uAsp,1.); vec3 f=mix(uFondoA,uFondoB,smoothstep(0.,1.05,length(q)));
 c=c+f*(1.-clamp(e.a,0.,1.))*(1.-c);
 vec2 v=vUv-.5; c*=1.-uVineta*smoothstep(.28,.95,dot(v,v)*2.4);
 c=mix(c,uVeloColor,uVelo);
 float g=az(gl_FragCoord.xy+fract(uTiempo*7.)*311.)-.5; c+=g*uGranoF*(1.-abs(dot(c,vec3(.333))-.45));
 sal=vec4(c,1.); }`;

export class Post {
  private escena!: WebGLRenderTarget;
  private mips: WebGLRenderTarget[] = [];
  private rayos!: WebGLRenderTarget;
  private bajar = pasada(BAJAR, { t: { value: null }, uPx: { value: new Vector2() }, uPrimero: { value: 0 } });
  private subir = pasada(SUBIR, { t: { value: null }, uPx: { value: new Vector2() }, uPeso: { value: 1 } });
  private haces = pasada(RAYOS, { t: { value: null }, uSol: { value: new Vector2(0.5, 0.5) }, uLargo: { value: 0.6 } });
  private final = pasada(FINAL, {
    tEscena: { value: null }, tBloom: { value: null }, tRayos: { value: null }, uBloom: { value: 0.55 }, uRayos: { value: 0 }, uExp: { value: 1 }, uAsp: { value: 1 }, uTiempo: { value: 0 }, uGranoF: { value: 0.05 }, uVineta: { value: 0.35 }, uVelo: { value: 0 },
    uFondoA: { value: new Color() }, uFondoB: { value: new Color() }, uVeloColor: { value: new Color() }, uFondoC: { value: new Vector2(0.6, 0.65) },
  });
  u = this.final.material.uniforms as Record<string, { value: number }> & { uFondoA: { value: Color }; uFondoB: { value: Color }; uVeloColor: { value: Color }; uFondoC: { value: Vector2 } };
  sol = this.haces.material.uniforms.uSol.value as Vector2;
  largoHaces = this.haces.material.uniforms.uLargo as { value: number };

  constructor(private r: WebGLRenderer, private muestras: number, private niveles: number) {
    Object.assign(this.subir.material, { blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor });
  }
  tam(w: number, h: number) {
    this.soltarBlancos();
    const op = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter };
    this.escena = new WebGLRenderTarget(w, h, { ...op, samples: this.muestras });
    let a = w, b = h;
    for (let i = 0; i < this.niveles; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new WebGLRenderTarget(a, b, { ...op, depthBuffer: false })); }
    this.rayos = new WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), { ...op, depthBuffer: false });
    this.u.uAsp.value = w / h;
  }
  private pasar(p: ReturnType<typeof pasada>, destino: WebGLRenderTarget | null) { this.r.setRenderTarget(destino); this.r.render(p.escena, camaraPlena); }
  dibujar(escena: Scene, camara: Camera) { this.tomar(escena, camara); this.componer(); }
  tomar(escena: Scene, camara: Camera) {
    const { r } = this;
    r.autoClear = true;
    r.setRenderTarget(this.escena); r.setClearColor(0, 0); r.clear(); r.render(escena, camara);
  }
  componer(toma = this.escena, destino: WebGLRenderTarget | null = null) {
    const { r } = this, b = this.bajar.material.uniforms, s = this.subir.material.uniforms;
    let antes = toma;
    this.mips.forEach((m, i) => { b.t.value = antes.texture; b.uPx.value.set(1 / antes.width, 1 / antes.height); b.uPrimero.value = i ? 0 : 1; this.pasar(this.bajar, m); antes = m; });
    if (this.u.uRayos.value > 0.001) { this.haces.material.uniforms.t.value = this.mips[1].texture; this.pasar(this.haces, this.rayos); }
    r.autoClear = false;
    for (let i = this.mips.length - 1; i > 0; i--) { const m = this.mips[i]; s.t.value = m.texture; s.uPx.value.set(1 / m.width, 1 / m.height); s.uPeso.value = 0.86; this.pasar(this.subir, this.mips[i - 1]); }
    r.autoClear = true;
    const f = this.final.material.uniforms;
    f.tEscena.value = toma.texture; f.tBloom.value = this.mips[0].texture; f.tRayos.value = this.rayos.texture;
    this.pasar(this.final, destino);
  }
  get blanco() { return this.escena; }
  compilar() { [this.bajar, this.subir, this.haces, this.final].forEach((p) => this.r.compile(p.escena, camaraPlena)); }
  // Un dibujo en un rincón de cuatro píxeles: las mallas suben a la placa y las sombras se compilan acá, no con la página en marcha.
  calentar(escena: Scene, camara: Camera) {
    const { r, escena: b } = this;
    b.viewport.set(0, 0, 4, 4); r.setRenderTarget(b); r.render(escena, camara); b.viewport.set(0, 0, b.width, b.height);
    r.setRenderTarget(null);
  }
  private soltarBlancos() { this.escena?.dispose(); this.rayos?.dispose(); this.mips.forEach((m) => m.dispose()); this.mips = []; }
  soltar() { this.soltarBlancos(); [this.bajar, this.subir, this.haces, this.final].forEach((p) => p.soltar()); }
}
