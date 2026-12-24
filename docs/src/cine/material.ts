import { Color, MeshStandardMaterial, Vector2, Vector3, Vector4, type Texture } from 'three';
import { A, CAJA_CORTE, CAJA_PALABRA, L_PLIEGUE, R_AGUJERO, R_ARO, T_ARO } from './medidas';

export const CAJAS = 3;
const tresVectores = () => Array.from({ length: CAJAS }, () => new Vector3());

export function crearUniformes() {
  return {
    tAcero: { value: null as Texture | null },
    tCorte: { value: null as Texture | null },
    tPalabra: { value: null as Texture | null },
    uCajaCorte: { value: new Vector4(...CAJA_CORTE) },
    uCajaPalabra: { value: new Vector4(...CAJA_PALABRA.hoja) },
    uCorte: { value: 0 }, uKerf: { value: 1 }, uCalorCorte: { value: 1 }, uPalabra: { value: 0 },
    uCajaC: { value: tresVectores() }, uCajaU: { value: tresVectores() }, uCajaW: { value: tresVectores() }, uCajaColor: { value: tresVectores() },
    uBrasa: { value: 0 }, uLija: { value: 0 }, uFilas: { value: 0 },
    uPintura: { value: 0 }, uCurado: { value: 0 }, uPintA: { value: new Color('#b03d0c') }, uPintB: { value: new Color('#b03d0c') }, uBarrido: { value: 0 }, uAltoPieza: { value: new Vector2(-1, 4) },
    uSoldado: { value: 0 }, uArco: { value: 0 }, uTiempo: { value: 0 }, uTinte: { value: new Color(1, 1, 1) }, uCarro: { value: new Vector2() },
  };
}
export type Uniformes = ReturnType<typeof crearUniformes>;

type Opciones = { color: string; rugo: number; grano?: number; aniso?: number; escala?: number; metal?: number; partes?: ('CORTE' | 'PERFORADA' | 'PINTABLE' | 'FRENTE' | 'ARO' | 'CORDON' | 'PISO')[] };

const VERT_PARS = `
attribute vec2 hoja; attribute float canto; attribute float alto;
varying vec2 vHoja; varying float vCanto; varying float vAlto; varying vec3 vPw; varying vec3 vPl;`;
const VERT_MAIN = `
vHoja = hoja; vCanto = canto; vAlto = alto; vPl = transformed;
{ vec4 pw = vec4(transformed,1.);
#ifdef USE_INSTANCING
pw = instanceMatrix*pw;
#endif
vPw = (modelMatrix*pw).xyz; }`;

const FRAG_PARS = `
varying vec2 vHoja; varying float vCanto; varying float vAlto; varying vec3 vPw; varying vec3 vPl;
uniform sampler2D tAcero; uniform float uGrano, uAniso, uEscala, uTiempo;
uniform vec3 uCajaC[${CAJAS}], uCajaU[${CAJAS}], uCajaW[${CAJAS}], uCajaColor[${CAJAS}];
uniform float uBrasa, uLija; uniform sampler2D tPalabra; uniform vec4 uCajaPalabra;
#ifdef CORTE
uniform sampler2D tCorte; uniform vec4 uCajaCorte; uniform float uCorte, uKerf, uCalorCorte, uPalabra; uniform vec3 uTinte;
#endif
#ifdef PERFORADA
uniform float uFilas;
#endif
#ifdef PINTABLE
uniform float uPintura, uCurado, uBarrido; uniform vec3 uPintA, uPintB; uniform vec2 uAltoPieza;
#endif
#ifdef PISO
uniform vec2 uCarro;
#endif
#if defined(FRENTE) || defined(ARO) || defined(CORDON)
uniform float uSoldado, uArco;
#endif
float azar2(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ruido(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(azar2(i),azar2(i+vec2(1.,0.)),f.x),mix(azar2(i+vec2(0.,1.)),azar2(i+1.),f.x),f.y); }
vec3 brasa(float t){ return vec3(smoothstep(0.,.26,t)*2.4, smoothstep(.06,.72,t)*1.7, smoothstep(.45,1.,t)*1.3); }
float cajaLuz(int i, vec3 R, float suave){
  vec3 U=uCajaU[i], W=uCajaW[i], nL=normalize(cross(U,W));
  float den = dot(R,nL);
  float t = dot(uCajaC[i]-vPw,nL)/(abs(den)<1e-4?1e-4:den);
  if(t<0.) return 0.;
  vec3 Q = vPw+R*t-uCajaC[i];
  vec2 q = vec2(dot(Q,U)/dot(U,U), dot(Q,W)/dot(W,W));
  vec2 b = vec2(suave*t/length(U), suave*t/length(W))+.04;
  vec2 m = smoothstep(1.+b,1.-min(b,vec2(1.6)),abs(q));
  return m.x*m.y/(1.+b.x*.55)/(1.+b.y*.55);
}`;

const FRAG_COLOR = `
vec3 dpx = dFdx(vPw), dpy = dFdy(vPw); vec2 dux = dFdx(vHoja), duy = dFdy(vHoja);
float detH = dux.x*duy.y - duy.x*dux.y;
vec3 Tw, Bw;
if(abs(detH)>1e-12){ float sg = sign(detH); Tw = normalize((dpx*duy.y-dpy*dux.y)*sg); Bw = normalize((dpy*dux.x-dpx*duy.x)*sg); }
else { Tw = normalize(dpx+vec3(1e-6)); Bw = normalize(dpy+vec3(0.,1e-6,0.)); }
float pxH = max(length(vec2(length(dux),length(duy)))*.7, 1e-5);
vec4 tx = texture2D(tAcero, vHoja*uEscala);
vec4 tx2 = texture2D(tAcero, vHoja*uEscala*.21+.37);
float pared = step(.75,vCanto), tapa = 1.-step(.25,vCanto);
vec3 emi = vec3(0.); vec2 empuje = vec2(0.); float rugoMas = uLija*(1.-pared)*(1.-tapa), pint = 0., curado = 0.;
diffuseColor.rgb *= mix(.8,1.14,tx2.a)*mix(.93,1.05,tx.b);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*1.35, step(.25,vCanto));
#ifdef CORTE
if(tapa>.5){
  vec2 uvc = (vHoja-uCajaCorte.xy)/uCajaCorte.zw;
  if(uvc.x>0.&&uvc.x<1.&&uvc.y>0.&&uvc.y<1.){
    float d = textureLod(tCorte,uvc,0.).r;
    float s = texelFetch(tCorte, ivec2(uvc*vec2(textureSize(tCorte,0))),0).g;
    float hecho = step(s,uCorte), q = max(uCorte-s,0.);
    float ranura = hecho*(1.-smoothstep(.013,.013+pxH*1.2,d))*uKerf;
    diffuseColor.rgb *= 1.-.97*ranura; rugoMas += ranura;
    float zona = hecho*(1.-smoothstep(0.,.13,d));
    diffuseColor.rgb *= mix(vec3(1.), mix(vec3(1.02,.86,.62), vec3(.46,.55,.92), smoothstep(.3,.95,zona)), zona*.6);
    float cal = hecho*exp(-q*26.)*(1.-smoothstep(0.,.05,d))*uCalorCorte;
    emi += brasa(cal)*cal*3.2*uTinte;
  }
  vec2 uvp = (vHoja-uCajaPalabra.xy)/uCajaPalabra.zw;
  if(uvp.x>0.&&uvp.x<1.&&uvp.y>0.&&uvp.y<1.){
    float g = texture2D(tPalabra,uvp).r*step(uvp.x,uPalabra);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86,.85,.82), g); rugoMas += .34*g;
    float cal = g*exp(-max(uPalabra-uvp.x,0.)*9.)*step(uPalabra,1.6);
    emi += brasa(cal)*cal*2.4 + g*vec3(1.,.66,.36)*uBrasa*1.25;
  }
}
#endif
#ifdef PERFORADA
{
  float fx = abs(vHoja.x)-${(A + L_PLIEGUE).toFixed(5)};
  float fila = clamp(floor((2.16-vHoja.y)/.36),0.,11.), off = mod(fila,2.)*.2, col = clamp(floor((fx-.2-off)/.4),0.,3.);
  vec2 dc = vec2(fx-(.4+off+col*.4), vHoja.y-(1.98-fila*.36));
  float da = length(dc);
  if(tapa>.5 && fila>=12.-uFilas){
    diffuseColor.a *= smoothstep(${R_AGUJERO.toFixed(3)}-pxH*.6,${R_AGUJERO.toFixed(3)}+pxH*.6,da);
    float filo = 1.-smoothstep(0.,.035,da-${R_AGUJERO.toFixed(3)});
    dc.x *= sign(vHoja.x);
    empuje -= normalize(dc+1e-5)*filo*.55;
    if(diffuseColor.a<.02) discard;
  }
}
#endif
#if defined(FRENTE) || defined(ARO)
{
  #ifdef FRENTE
  vec2 pr = vHoja; float lejos = abs(length(pr)-${(R_ARO + 0.03).toFixed(3)});
  #else
  vec2 pr = vPl.xy-vec2(0.,${(R_ARO - T_ARO / 2).toFixed(3)}); float lejos = max(vPl.z+.35,0.);
  #endif
  float an = fract(atan(pr.y,pr.x)/6.2831853+1.), hecho = step(an,uSoldado)*step(.001,uSoldado), q = max(uSoldado-an,0.);
  float zona = hecho*exp(-lejos*lejos*22.);
  diffuseColor.rgb *= mix(vec3(1.), mix(vec3(1.06,.82,.52),vec3(.42,.5,.95),smoothstep(.35,.95,zona)), zona*.75*(1.-smoothstep(.0,.6,0.)));
  float cal = hecho*exp(-q*20.)*exp(-lejos*lejos*90.)*uArco;
  emi += brasa(cal)*cal*2.;
}
#endif
#ifdef CORDON
{
  if(vHoja.x>uSoldado) discard;
  float q = uSoldado-vHoja.x;
  float cal = exp(-q*15.)*uArco;
  diffuseColor.rgb *= mix(vec3(.72,.7,.74),vec3(1.05,.95,.82),vAlto);
  emi += brasa(cal)*cal*4.5;
}
#endif
#ifdef PINTABLE
{
  float n1 = ruido(vHoja*1.7+4.)*.6+ruido(vHoja*5.3)*.4;
  float borde = clamp(min(2.4-abs(vHoja.x),2.6-abs(vHoja.y))/1.6,0.,1.);
  float grano = azar2(floor(vHoja*230.));
  float um = n1*.42+borde*.3+grano*.26;
  pint = smoothstep(um,um+.06,uPintura*1.06); curado = uCurado;
  float yb = (vPw.y-uAltoPieza.x)/(uAltoPieza.y-uAltoPieza.x);
  vec3 cp = mix(uPintA,uPintB,smoothstep(0.,.05,uBarrido*1.1-yb));
  float l = dot(cp,vec3(.3,.6,.1));
  cp = mix(cp, mix(vec3(l),cp,.86)*1.12+.01, 1.-curado);
  cp *= 1.+(azar2(floor(vHoja*170.)+7.)-.5)*.34*(1.-curado);
  #ifdef FRENTE
  vec2 uvq = (vHoja-uCajaPalabra.xy)/uCajaPalabra.zw;
  if(uvq.x>0.&&uvq.x<1.&&uvq.y>0.&&uvq.y<1.) cp = mix(cp,vec3(.82,.8,.76),texture2D(tPalabra,uvq).r*curado);
  #endif
  diffuseColor.rgb = mix(diffuseColor.rgb,cp,pint);
  emi *= 1.-pint;
}
#endif
#ifdef PISO
diffuseColor.a = 1.-smoothstep(5.,15.,length((vPw.xz-uCarro)*vec2(.8,1.)));
#endif
emi += uBrasa*(pared*mix(vec3(3.4,1.25,.36),vec3(1.5,.36,.07),vAlto)+(1.-pared)*step(.25,vCanto)*vec3(1.5,.62,.22))*(1.-pint*.35);`;

const FRAG_RUGO = `
roughnessFactor = clamp(roughnessFactor*mix(.72,1.28,tx.b*.6+tx2.b*.4)+rugoMas-pared*.12,.06,1.);
roughnessFactor = mix(roughnessFactor,mix(.98,.5,curado),pint);`;

const FRAG_NORMAL = `
{ vec3 nW = inverseTransformDirection(normal,viewMatrix);
  vec2 nt = (tx.xy*2.-1.)*uGrano*(1.-.92*pint)*(1.-pared)*smoothstep(.02,.004,pxH) + empuje;
  #ifdef PINTABLE
  nt += (vec2(ruido(vHoja*34.),ruido(vHoja*34.+9.))-.5)*.035*pint*curado;
  #endif
  nW = normalize(nW+Tw*nt.x+Bw*nt.y);
  normal = normalize((viewMatrix*vec4(nW,0.)).xyz); }`;

const FRAG_LUCES = `
{ vec3 Nw = inverseTransformDirection(normal,viewMatrix), Vw = normalize(cameraPosition-vPw);
  vec3 F0 = mix(vec3(.045),diffuseColor.rgb,metalnessFactor);
  float nv = saturate(dot(Nw,Vw));
  vec3 F = F0+(1.-F0)*pow(1.-nv,5.)*(1.-roughnessFactor*.75)*(1.-.6*pint);
  float an = uAniso*(1.-pint)*(1.-pared), suaveC = roughnessFactor*roughnessFactor*1.15+.015;
  vec3 suma = vec3(0.), dif = vec3(0.);
  for(int i=0;i<${CAJAS};i++){
    float m = 0.;
    for(int k=-2;k<=2;k++){ float fk=float(k); vec3 n2 = normalize(Nw+Bw*fk*an); m += cajaLuz(i,reflect(-Vw,n2),suaveC)*(k==0?.32:(k==1||k==-1)?.22:.12); }
    suma += uCajaColor[i]*m;
    vec3 L = uCajaC[i]-vPw; float d2 = dot(L,L); L /= sqrt(d2);
    float area = 4.*length(uCajaU[i])*length(uCajaW[i]);
    dif += .6*uCajaColor[i]*area*max(dot(Nw,L),0.)*max(dot(normalize(cross(uCajaU[i],uCajaW[i])),-L),0.)/(d2+area);
  }
  reflectedLight.directSpecular += suma*F;
  reflectedLight.directDiffuse += dif*diffuseColor.rgb*(1.-metalnessFactor)*RECIPROCAL_PI; }`;

export function acero(U: Uniformes, op: Opciones) {
  const { partes = [] } = op;
  const m = new MeshStandardMaterial({ color: op.color, metalness: op.metal ?? 1, roughness: op.rugo });
  m.defines = { ...m.defines, ...Object.fromEntries(partes.map((p) => [p, ''])) };
  if (partes.includes('PERFORADA')) m.alphaToCoverage = true;
  if (partes.includes('PISO')) m.transparent = true;
  const propios = { uGrano: { value: op.grano ?? 0.35 }, uAniso: { value: op.aniso ?? 0.11 }, uEscala: { value: op.escala ?? 0.3 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, propios);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${VERT_PARS}`).replace('#include <project_vertex>', `#include <project_vertex>${VERT_MAIN}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>${FRAG_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>${FRAG_COLOR}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>${FRAG_RUGO}`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.-pint;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${FRAG_NORMAL}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += emi;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${FRAG_LUCES}`);
  };
  m.customProgramCacheKey = () => `acero-${partes.join('-')}`;
  m.userData.propios = propios;
  return m;
}
