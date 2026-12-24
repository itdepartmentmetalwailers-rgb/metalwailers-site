import {
  BackSide, CanvasTexture, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, OrthographicCamera,
  PlaneGeometry, PMREMGenerator, RawShaderMaterial, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, Vector4, WebGLRenderTarget, type WebGLRenderer,
} from 'three';
import { CAJA_CORTE, CAJA_PALABRA, PALABRA } from './medidas';
import type { Recorrido } from './geometria';

export const VERT_PLENO = `in vec3 position; out vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }`;

export const camaraPlena = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

export function pasada(fragmento: string, uniforms: Record<string, { value: unknown }>, defines: Record<string, string | number> = {}) {
  const material = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT_PLENO, fragmentShader: `precision highp float; precision highp int; in vec2 vUv; out vec4 sal;\n${fragmento}`, uniforms, defines, depthTest: false, depthWrite: false, blending: NoBlending });
  const escena = new Scene();
  const malla = new Mesh(new PlaneGeometry(2, 2), material);
  malla.frustumCulled = false;
  escena.add(malla);
  return { escena, material, soltar: () => { malla.geometry.dispose(); material.dispose(); } };
}

function pintarEn(r: WebGLRenderer, destino: WebGLRenderTarget, p: ReturnType<typeof pasada>) {
  const antes = r.getRenderTarget();
  r.setRenderTarget(destino);
  r.render(p.escena, camaraPlena);
  r.setRenderTarget(antes);
  p.soltar();
}

const RUIDO = `
float azar(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p, vec2 per){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  float a=azar(mod(i,per)), b=azar(mod(i+vec2(1.,0.),per)), c=azar(mod(i+vec2(0.,1.),per)), d=azar(mod(i+1.,per));
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }`;

export function texturaAcero(r: WebGLRenderer, tam: number) {
  const rt = new WebGLRenderTarget(tam, tam, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, anisotropy: r.capabilities.getMaxAnisotropy() });
  pintarEn(r, rt, pasada(`${RUIDO}
    uniform float uTam;
    float altura(vec2 u){
      float s = vn(u*vec2(3.,380.),vec2(3.,380.))*.42 + vn(u*vec2(6.,840.)+3.1,vec2(6.,840.))*.36 + vn(u*vec2(2.,140.)+7.7,vec2(2.,140.))*.22;
      float raya = smoothstep(.93,1.,vn(u*vec2(2.,620.)+1.3,vec2(2.,620.)))*smoothstep(.45,.7,vn(u*vec2(5.,3.)+9.,vec2(5.,3.)));
      return s - raya*.5;
    }
    void main(){
      float e = 1./uTam;
      float h = altura(vUv);
      float dx = altura(vUv+vec2(e*3.,0.))-h, dy = altura(vUv+vec2(0.,e))-h;
      float mancha = vn(vUv*vec2(4.),vec2(4.))*.45 + vn(vUv*vec2(9.,8.)+2.,vec2(9.,8.))*.3 + vn(vUv*vec2(24.,20.)+5.,vec2(24.,20.))*.25;
      float rugo = h*.55 + mancha*.45;
      sal = vec4(clamp(-dx*2.5,-1.,1.)*.5+.5, clamp(-dy*2.5,-1.,1.)*.5+.5, rugo, mancha);
    }`, { uTam: { value: tam } }));
  return rt;
}

// Distancia al corte más cercano (r) y por dónde va el láser en ese punto (g: vuelta entera por contorno).
export function texturaCorte(r: WebGLRenderer, ancho: number, recorridos: Recorrido[]) {
  const seg: Vector4[] = [], pos: number[] = [];
  recorridos.forEach((c, i) => c.segmentos().forEach((s) => { seg.push(new Vector4(...s.a, ...s.b)); pos.push(i + s.s0, i + s.s1); }));
  const rt = new WebGLRenderTarget(ancho, Math.round((ancho * CAJA_CORTE[3]) / CAJA_CORTE[2]), { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  pintarEn(r, rt, pasada(`
    uniform vec4 uSeg[N]; uniform float uPos[2*N]; uniform vec4 uCaja;
    void main(){
      vec2 p = uCaja.xy + vUv*uCaja.zw; float d = 1e3, s = 0.;
      for(int i=0;i<N;i++){ vec2 a=uSeg[i].xy, b=uSeg[i].zw, pa=p-a, ba=b-a; float k=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); float l=length(pa-ba*k); if(l<d){ d=l; s=mix(uPos[2*i],uPos[2*i+1],k); } }
      sal = vec4(d, s, 0., 1.);
    }`, { uSeg: { value: seg }, uPos: { value: pos }, uCaja: { value: new Vector4(...CAJA_CORTE) } }, { N: seg.length }));
  return rt;
}

export function texturaPalabra() {
  const [x, y, w, h] = CAJA_PALABRA.svg;
  const c = document.createElement('canvas');
  c.width = 2048; c.height = Math.round((2048 * h) / w);
  const g = c.getContext('2d')!;
  g.scale(c.width / w, c.height / h);
  g.translate(-x, -y);
  g.fillStyle = '#fff';
  g.fill(new Path2D(PALABRA), 'evenodd');
  const t = new CanvasTexture(c);
  t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 8;
  return t;
}

// Estudio de foto pintado sobre una esfera: cada orientación del metal tiene algo para reflejar.
const CIELO = {
  taller: `c = vec3(.045,.048,.056)+vec3(.9,.97,1.12)*(pow(max(d.y,0.),1.6)*.85);
    c += vec3(1.,1.04,1.14)*2.6*smoothstep(.72,.97,dot(d,normalize(vec3(-.82,.5,.28))));
    c += vec3(.92,.98,1.12)*2.8*smoothstep(.95,.985,dot(normalize(vec3(d.x,d.y*.28,d.z)),normalize(vec3(.72,.06,-.62))));
    c += vec3(1.)*1.5*exp(-pow((d.y-.62)/.13,2.))*smoothstep(-.1,-.7,d.z);
    c += vec3(.8,.88,1.)*.42*smoothstep(.55,.95,dot(d,normalize(vec3(-.35,.12,.9))));
    c += vec3(1.,.62,.38)*.1*smoothstep(.1,-.7,d.y);`,
  estudio: `c = mix(vec3(.5,.48,.45),vec3(.9,.89,.87),smoothstep(-.6,.5,d.y));
    c += vec3(1.)*3.2*smoothstep(.74,.96,dot(d,normalize(vec3(-.7,.6,.45))));
    c += vec3(1.)*2.4*smoothstep(.93,.98,dot(normalize(vec3(d.x,d.y*.35,d.z)),normalize(vec3(.82,.1,.25))));
    c += vec3(1.)*1.6*smoothstep(.6,1.,d.y);`,
};

export function entorno(r: WebGLRenderer, tipo: keyof typeof CIELO) {
  const escena = new Scene();
  const material = new ShaderMaterial({ side: BackSide, toneMapped: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c; ${CIELO[tipo]} gl_FragColor=vec4(c,1.); }` });
  const cuarto = new Mesh(new SphereGeometry(30, 48, 32), material);
  escena.add(cuarto);
  const p = new PMREMGenerator(r);
  const rt = p.fromScene(escena, 0.015);
  p.dispose(); cuarto.geometry.dispose(); material.dispose();
  return rt;
}
