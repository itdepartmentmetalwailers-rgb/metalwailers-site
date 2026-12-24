import {
  BoxGeometry, Group, Mesh, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Quaternion, RawShaderMaterial, GLSL3, ShadowMaterial, SpotLight, Vector2, Vector3,
  type InstancedMesh, type MeshStandardMaterial, type WebGLRenderTarget,
} from 'three';
import { encuadrar, type Clave, type Ventana } from './camara';
import { Chispas } from './chispas';
import { Escenario } from './escenario';
import { Curvado, Pliegue, Recorrido, cordon, extruir, perfilPlanchuela } from './geometria';
import { CLAVES, FRENTE_ANTORCHA, carroEn, luzEn, plegadoEn, soldadoEn, veloEn } from './guion';
import { antorcha, cabezalLaser, ganchos, paredesDeAgujeros, piso, plegadora, punzonera, rodillos, tapones } from './herramientas';
import { acero, crearUniformes } from './material';
import {
  A, ALA, B_ALA, COLUMNAS, DESARROLLO, FILAS, FRENTE, H_ARO, HOJA, LARGO, LOGO_M, LOGO_W, L_PLIEGUE, PASO, R_ARO, T, TOMAS, T_ARO, acotar, agujeroEn, masSuave, mezcla, salida, suave, tramo, type ClaveToma, type P,
} from './medidas';
import { CLAVE_PORTADA } from './recorrido';
import { MINIMA, Ritmo, menosEscala } from './ritmo';
import { entorno, texturaAcero, texturaCorte, texturaPalabra } from './texturas';

export type Nivel = 'alto' | 'medio' | 'bajo';
const NIVELES = {
  alto: { dpr: 2, muestras: 4, sombra: 2048, chispas: 420, mips: 6, tex: 2048, corte: 2048 },
  medio: { dpr: 1.5, muestras: 4, sombra: 1024, chispas: 260, mips: 5, tex: 1024, corte: 2048 },
  bajo: { dpr: 1.25, muestras: 2, sombra: 512, chispas: 150, mips: 5, tex: 1024, corte: 1024 },
};

export type Sonidos = { golpe?: (fuerza: number) => void; fin?: () => void };
type Opciones = { lienzo: HTMLCanvasElement; nivel: Nivel; toma?: ClaveToma; alLento?: () => void };

const X1 = A + L_PLIEGUE;
const rect = (x: number, y: number): P[] => [[-x, -y], [x, -y], [x, y], [-x, y]];
const EJE_Y = new Vector3(0, 1, 0), EJE_X = new Vector3(1, 0, 0), EJE_Z = new Vector3(0, 0, 1);

const brasa = (forma: string) => new RawShaderMaterial({
  glslVersion: GLSL3,
  uniforms: { uFuerza: { value: 0 }, uTiempo: { value: 0 } },
  vertexShader: 'uniform mat4 modelViewMatrix,projectionMatrix; in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `precision highp float; uniform float uFuerza,uTiempo; in vec2 vUv; out vec4 sal;
    float az(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(az(i),az(i+vec2(1.,0.)),f.x),mix(az(i+vec2(0.,1.)),az(i+1.),f.x),f.y); }
    void main(){ vec2 q=(vUv-.5)*2.; float n=vn(q*2.2+vec2(uTiempo*.22,-uTiempo*.31))*.6+vn(q*5.-uTiempo*.4)*.4; ${forma}
      vec3 c=mix(vec3(.55,.09,.012),mix(vec3(2.9,.82,.14),vec3(5.2,3.5,1.9),smoothstep(.55,1.,k)),smoothstep(0.,.6,k)); sal=vec4(c*k*uFuerza,1.); }`,
});

export class Cine extends Escenario {
  readonly cam = new PerspectiveCamera(30, 1, 0.1, 100);
  private U = crearUniformes();
  private n: (typeof NIVELES)[Nivel];
  private tiempo = 0;
  private raf = 0;
  private ancho = 1; private alto = 1; private escala = 1;
  private objetivoT = 0; T = 0; private velT = 0;
  private rango: readonly [number, number];
  private mira = new Vector2(); private miraObj = new Vector2();
  private entornos!: { taller: WebGLRenderTarget; estudio: WebGLRenderTarget };
  private ritmo = new Ritmo();
  sonidos: Sonidos = {}; alCuadro?: () => void;
  estado = { corte: 0, rodar: 0, plegar: 0, arco: 0, horno: 0, polvo: 0, luz: 0 };
  // La luz de atrás del logo (0 apagada, 1 plena) y cuánto le tiembla.
  prendida = 1; titileo = 1;
  // Desde dónde se mira: las claves de cámara, cuántos grados la mueve el puntero y, en la portada, el recorte exacto.
  claves: Clave[] = CLAVES; orbita: readonly [number, number] = [3.2, 2.2]; ventana?: Ventana;
  grano = 1;
  // Con `ahorra`, cuando ya no se mueve nada deja de dibujar hasta que la despierten.
  ahorra = false; private calma = 0; private fina = false; private muestra: CanvasRenderingContext2D | null = null;

  private hoja = new Group(); private hojaLogo!: Mesh; private esqueleto!: Mesh;
  private pieza = new Group(); private pliegues!: { der: Pliegue; izq: Pliegue }; private alas!: { der: Group; izq: Group }; private paredes: InstancedMesh[] = [];
  private aro = new Group(); private tira = new Curvado(2 * Math.PI * (R_ARO - T_ARO / 2), R_ARO - T_ARO / 2, perfilPlanchuela(H_ARO, T_ARO)); private qTira = -1;
  private cordon!: Mesh; private nucleo!: Mesh<BoxGeometry, RawShaderMaterial>; private brasero!: Mesh<PlaneGeometry, RawShaderMaterial>;
  private laser!: Group; private punz!: ReturnType<typeof punzonera>; private pleg!: ReturnType<typeof plegadora>; private rod!: ReturnType<typeof rodillos>; private torcha!: Group; private colgado!: Group; private suelo!: Mesh; private sombraPiso!: Mesh; private contacto!: Mesh; private discos!: InstancedMesh;
  private caminos = [new Recorrido(LOGO_M), new Recorrido(LOGO_W), new Recorrido(DESARROLLO)];
  private chispas: Chispas;
  private spot = new SpotLight(0xf2f5ff, 0, 0, 0.52, 0.7, 2); private punto = new PointLight(0xffb070, 0, 0, 2);
  private golpes = new Float32Array(FILAS).fill(-1); private semillas = Array.from({ length: FILAS * COLUMNAS * 2 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  private barrido = 1; private deuda = 0; private azar = 0; private vaAzar = 1;
  private aux = new Object3D(); private v = new Vector3(); private v2 = new Vector3(); private q = new Quaternion(); private q2 = new Quaternion();

  constructor(private op: Opciones) {
    const n = NIVELES[op.nivel];
    super(op.lienzo, n.muestras, n.mips);
    this.n = n;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap;
    const t = op.toma ? TOMAS.find((x) => x.clave === op.toma)! : null;
    this.rango = t ? [t.desde + 0.06, t.hasta - 0.02] : [0, LARGO];
    this.objetivoT = this.T = this.rango[0];
    this.chispas = new Chispas(n.chispas);
  }

  private malla(g: Mesh['geometry'], m: MeshStandardMaterial) { const o = new Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }

  protected async armar() {
    const U = this.U, { escena } = this;
    U.tAcero.value = await this.imprimir(texturaAcero(this.r, this.n.tex));
    U.tCorte.value = await this.imprimir(texturaCorte(this.n.corte, this.caminos));
    U.tPalabra.value = this.guardar(texturaPalabra()); U.uPalabra.value = 1.7; await this.aire();
    const cielos = this.guardar(new PMREMGenerator(this.r)), taller = this.guardar(entorno(this.r, 'taller', cielos)); await this.aire();
    this.entornos = { taller, estudio: this.guardar(entorno(this.r, 'estudio', cielos)) }; cielos.dispose(); await this.aire();
    const chapa = { color: '#8d9298', rugo: 0.4, grano: 0.34, aniso: 0.12 };
    const mHoja = acero(U, { ...chapa, partes: ['CORTE'] }), mFrente = acero(U, { ...chapa, partes: ['CORTE', 'FRENTE', 'PINTABLE'] }), mPliegue = acero(U, { ...chapa, partes: ['PINTABLE'] });
    const mAla = acero(U, { ...chapa, partes: ['PERFORADA', 'PINTABLE'] }), mAro = acero(U, { ...chapa, partes: ['ARO', 'PINTABLE'] }), mCordon = acero(U, { ...chapa, rugo: 0.34, grano: 0, aniso: 0.03, partes: ['CORDON', 'PINTABLE'] });
    const oscuro = acero(U, { color: '#54585e', rugo: 0.42, grano: 0.12, aniso: 0.04, escala: 0.8 }), util = acero(U, { color: '#a3a9af', rugo: 0.3, grano: 0.2, aniso: 0.07, escala: 0.9 }), cobre = acero(U, { color: '#c0703c', rugo: 0.26, grano: 0.1, aniso: 0.04, escala: 1.2 });
    const mPiso = acero(U, { color: '#3a3c40', rugo: 0.5, grano: 0.2, aniso: 0.05, escala: 0.11, metal: 0.85, partes: ['PISO'] });
    [mFrente, mPliegue, mAla, mAro, mCordon].forEach((m) => { m.side = 2; });

    const sinBordeEn = (x: number) => (a: P, b: P) => Math.abs(Math.abs(a[0]) - x) < 1e-6 && a[0] === b[0] && Math.abs(a[1]) <= B_ALA + 1e-6 && Math.abs(b[1]) <= B_ALA + 1e-6;

    this.hojaLogo = this.malla(extruir({ contorno: rect(HOJA.x, HOJA.y), agujeros: [LOGO_M, LOGO_W] }), mHoja); await this.aire();
    this.esqueleto = this.malla(extruir({ contorno: rect(HOJA.x, HOJA.y), agujeros: [DESARROLLO] }), mHoja);
    this.hoja.add(this.hojaLogo, this.esqueleto);
    this.hoja.rotation.x = -Math.PI / 2;
    escena.add(this.hoja); await this.aire();

    const der = new Pliegue(1, A, B_ALA), izq = new Pliegue(-1, A, B_ALA);
    this.pliegues = { der, izq };
    this.pieza.add(this.malla(extruir({ contorno: FRENTE, agujeros: [LOGO_M, LOGO_W], sinBorde: sinBordeEn(A) }), mFrente), this.malla(der.geo, mPliegue), this.malla(izq.geo, mPliegue)); await this.aire();
    const ala = (s: 1 | -1) => {
      const g = new Group();
      const c: P[] = [[X1, -B_ALA], [X1 + ALA - 0.25, -B_ALA], [X1 + ALA, -B_ALA + 0.25], [X1 + ALA, B_ALA - 0.25], [X1 + ALA - 0.25, B_ALA], [X1, B_ALA]];
      const o = this.malla(extruir({ contorno: c.map(([x, y]): P => [s * x, y]), sinBorde: sinBordeEn(X1) }), mAla);
      o.position.x = -s * X1; g.add(o);
      const pared = paredesDeAgujeros(FILAS * COLUMNAS, mPliegue);
      for (let f = 0; f < FILAS; f++) for (let k = 0; k < COLUMNAS; k++) { const [x, y] = agujeroEn(FILAS - 1 - f, k); this.aux.position.set(s * x, y, 0); this.aux.updateMatrix(); pared.setMatrixAt(f * COLUMNAS + k, this.aux.matrix); }
      this.paredes.push(pared); g.add(pared);
      this.pieza.add(g);
      return g;
    };
    this.alas = { der: ala(1), izq: ala(-1) }; await this.aire();
    this.cordon = this.malla(cordon(R_ARO, 0.062), mCordon); this.cordon.position.z = T / 2; this.pieza.add(this.cordon); await this.aire();
    this.nucleo = new Mesh(new BoxGeometry(3.7, 4.5, 1.2), brasa('float k=(1.-smoothstep(.15,1.25,length(q)))*(.82+.3*n);')); this.nucleo.position.z = -1.25; this.pieza.add(this.nucleo);
    this.colgado = ganchos(util); this.pieza.add(this.colgado);
    escena.add(this.pieza); await this.aire();

    const mTira = this.malla(this.tira.geo, mAro); mTira.position.y = -(R_ARO - T_ARO / 2); mTira.frustumCulled = false; this.aro.add(mTira); escena.add(this.aro);

    this.brasero = new Mesh(new PlaneGeometry(7, 7), brasa('float k=(1.-smoothstep(.1,1.02,length(q*vec2(1.1,.95))))*(.72+.5*n);')); this.brasero.rotation.x = -Math.PI / 2; this.brasero.position.y = -1.35; escena.add(this.brasero);
    this.laser = cabezalLaser(oscuro, cobre);
    this.punz = punzonera(oscuro, util); this.punz.grupo.position.x = PASO; await this.aire();
    this.pleg = plegadora(oscuro, util); this.pleg.grupo.position.x = PASO * 2;
    this.rod = rodillos(oscuro, util); this.rod.grupo.position.x = PASO * 3; await this.aire();
    this.torcha = antorcha(oscuro, cobre);
    this.discos = tapones(FILAS * COLUMNAS * 2, util);
    this.suelo = piso(mPiso); this.suelo.position.y = -1.62;
    this.sombraPiso = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ opacity: 0.32 })); this.sombraPiso.rotation.x = -Math.PI / 2; this.sombraPiso.position.y = -1.61; this.sombraPiso.receiveShadow = true;
    this.contacto = new Mesh(new PlaneGeometry(9, 5.4), new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, vertexShader: 'uniform mat4 modelViewMatrix,projectionMatrix; in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'precision highp float; in vec2 vUv; out vec4 sal; void main(){ vec2 q=abs(vUv-.5)*2.; float d=length(max(q-vec2(.42,.3),0.)/vec2(.58,.7)); float a=pow(1.-clamp(d,0.,1.),2.4); sal=vec4(vec3(.05,.03,.02),a*.62); }' }));
    this.contacto.rotation.x = -Math.PI / 2; this.contacto.position.y = -1.605; this.contacto.renderOrder = 1;
    escena.add(this.contacto, this.laser, this.punz.grupo, this.pleg.grupo, this.rod.grupo, this.torcha, this.discos, this.suelo, this.sombraPiso, this.chispas.malla);

    this.spot.castShadow = true; this.spot.shadow.mapSize.setScalar(this.n.sombra); this.spot.shadow.camera.near = 3; this.spot.shadow.camera.far = 26; this.spot.shadow.bias = -0.0006; this.spot.shadow.normalBias = 0.02; this.spot.shadow.radius = 4;
    escena.add(this.spot, this.spot.target, this.punto);
  }

  medir(w: number, h: number, dprPantalla = window.devicePixelRatio || 1) {
    this.ancho = w; this.alto = h;
    let dpr = Math.min(dprPantalla, this.n.dpr) * (this.fina ? 1 : this.escala);
    const tope = this.op.nivel === 'alto' ? 3.1e6 : this.op.nivel === 'medio' ? 1.7e6 : 0.9e6;
    dpr = Math.min(dpr, Math.sqrt(tope / (w * h)));
    this.r.setPixelRatio(dpr); this.r.setSize(w, h, false);
    const a = new Vector2(); this.r.getDrawingBufferSize(a);
    this.post.tam(a.x, a.y);
    this.chispas.malla.material.uniforms.uAsp.value.set(w / h, 1);
    this.chispas.malla.material.uniforms.uAncho.value = 1.55 / h;
  }

  // Deja el logo centrado en ese punto y de ese alto, en píxeles, con la cámara de la portada a esa distancia.
  encuadrarLogo({ x, y, alto, camara }: { x: number; y: number; alto: number; camara: number }) {
    this.claves = [{ ...CLAVE_PORTADA, alto: camara }];
    const { cam, ancho, alto: h, v } = this, xs: number[] = [], ys: number[] = [];
    encuadrar(cam, this.claves, 0, ancho, h, 0, { x: 0, y: 0 }, { ventana: { x: 0, y: 0, unidad: 1 } });
    for (const [a, b] of [...LOGO_M, ...LOGO_W]) { v.set(a, T / 2, -b).project(cam); xs.push(((v.x + 1) / 2) * ancho); ys.push(((1 - v.y) / 2) * h); }
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), unidad = alto / (y1 - y0);
    this.ventana = { unidad, x: x - ((x0 + x1) / 2) * unidad, y: y - ((y0 + y1) / 2) * unidad };
  }

  irA(T: number) { this.objetivoT = acotar(T, this.rango[0], this.rango[1]); }
  // De un salto: lo que quedó en el aire de la toma anterior no viaja a la nueva.
  irYa(T: number) {
    this.irA(T); this.T = this.objetivoT; this.velT = 0;
    this.golpes.fill(this.T >= 2.5 ? 9 : -1); this.chispas.apagar();
  }
  avance() { return tramo(this.T, this.rango[0], this.rango[1]); }
  irAvance(k: number) { this.irA(mezcla(this.rango[0], this.rango[1], k)); }
  mirar(x: number, y: number) { this.miraObj.set(x, y); }

  pintar(hex: string) {
    this.U.uPintA.value.copy(this.U.uPintB.value); this.U.uPintB.value.set(hex); this.barrido = 0;
  }

  // Chispas por segundo y no por cuadro: en una pantalla de 120 salían el doble, y filmando en pasos cortos, un chorro.
  private cuantas(porCuadro: number, dt: number) { this.deuda += porCuadro * dt * 60; const n = Math.floor(this.deuda); this.deuda -= n; return n; }

  private cajas(x: number, T: number, L: ReturnType<typeof luzEn>) {
    const U = this.U, m = this.mira;
    const poner = (i: number, cx: number, cy: number, cz: number, tx: number, ty: number, tz: number, w: number, h: number, r: number, g: number, b: number, f: number) => {
      const c = U.uCajaC.value[i].set(x + cx, cy, cz);
      const n = this.v.set(x + tx, ty, tz).sub(c).normalize(), u = this.v2.crossVectors(Math.abs(n.y) > 0.98 ? EJE_Z : EJE_Y, n).normalize();
      U.uCajaU.value[i].copy(u).multiplyScalar(w); U.uCajaW.value[i].crossVectors(n, u).multiplyScalar(h);
      if (U.uCajaU.value[i].clone().cross(U.uCajaW.value[i]).dot(n) < 0) U.uCajaW.value[i].negate();
      U.uCajaColor.value[i].set(r, g, b).multiplyScalar(f);
    };
    const c = L.claro, k = L.ambiente * (1 - c);
    if (c > 0.5) {
      poner(0, -7 + m.x * 1.5, 7.5, 6, 0, 1, 0, 3.4, 4, 1, 0.99, 0.97, 2.5); poner(1, 8, 4.5, 3, 0, 1, 0, 1.3, 4.4, 1, 0.97, 0.93, 2); poner(2, 0, 10, -3, 0, 1, 0, 6, 1.4, 1, 1, 1, 2.2);
      return;
    }
    const tibio = L.horno;
    poner(0, -6.2 + m.x * 2.6, 6.4 - m.y * 0.8, 1.2 + m.y * 1.8, 0.4, 0, 0, 2.3, 1.5, 0.86, 0.94, 1.1, mezcla(2.5, 1.5, suave(tramo(T, 1.2, 1.8))) * k);
    poner(1, 6.6 + m.x * 1.2, 4.2, -7.2, 0, 0.4, 0, 0.34, 4.6, 0.95, 1, 1.08, 1.5 * k);
    poner(2, mezcla(-1.5, 0, tibio) + m.x, mezcla(9, 5, tibio), mezcla(-6.4, -7, tibio), 0, mezcla(0, 1.2, tibio), 0, mezcla(5.4, 4, tibio), mezcla(0.32, 3.2, tibio), mezcla(1, 2.6, tibio), mezcla(1, 0.92, tibio), mezcla(1, 0.3, tibio), mezcla(1.7 * k, 2.2, tibio));
  }

  protected cuadro(dt: number, dtT = dt) {
    const U = this.U, ahora = this.tiempo;
    const antes = this.T;
    this.T += (this.objetivoT - this.T) * (1 - Math.exp(-dtT * 9));
    if (Math.abs(this.objetivoT - this.T) < 1e-5) this.T = this.objetivoT;
    const T_ = this.T;
    this.velT = mezcla(this.velT, Math.abs(T_ - antes) / Math.max(dt, 1e-3), 1 - Math.exp(-dt * 13.4));
    if (antes < 7.55 && T_ >= 7.55) this.sonidos.fin?.();
    if ((this.vaAzar += dt) > 1 / 70) { this.vaAzar = 0; this.azar = Math.random(); }
    this.mira.lerp(this.miraObj, 1 - Math.exp(-dt * 3.2));
    const x = carroEn(T_), L = luzEn(T_);
    U.uTiempo.value = ahora;

    const contorno = tramo(T_, 0.76, 1.24), corta = contorno > 0.0005 && contorno < 0.9995, suelta = T_ >= 1.262;
    U.uCorte.value = 2 + contorno; U.uKerf.value = contorno > 0 ? 1 : 0.15; U.uCalorCorte.value = corta ? 1 : 0;
    this.hojaLogo.visible = !suelta; this.esqueleto.visible = suelta && T_ < 2.1;
    this.esqueleto.position.z = -0.5 * suave(tramo(T_, 1.27, 1.5));
    const luz = this.prendida * (1 - 0.6 * suave(tramo(T_, 0.2, 0.8))) * (1 - suave(tramo(T_, 1.22, 1.36)));
    const titila = 1 + this.titileo * (0.05 * Math.sin(ahora * 7.3) + 0.035 * Math.sin(ahora * 17.1 + 1.3));
    this.brasero.visible = luz > 0.002; this.brasero.material.uniforms.uFuerza.value = luz * 0.8 * titila; this.brasero.material.uniforms.uTiempo.value = ahora;
    this.estado.luz = luz;
    // En la portada, los cantos van lijados: pulidos, un solo reflejo se lleva la vista del logo.
    U.uLija.value = 0.34 * (1 - suave(tramo(T_, 0.3, 0.6)));

    const p2 = this.caminos[2].en(contorno), arribaL = 1 - suave(tramo(T_, 0.66, 0.75)) * (1 - suave(tramo(T_, 1.25, 1.33)));
    this.laser.visible = T_ > 0.45 && T_ < 1.6;
    this.laser.position.set(p2[0], T / 2 + arribaL * 4.6, -p2[1]);
    const ritmo = acotar(this.velT * 2.4 + 0.18);
    this.estado.corte = corta ? ritmo : 0;

    let pInt = 0;
    this.punto.position.set(p2[0], 0.12, -p2[1]);
    if (corta) {
      pInt = (2.4 + this.azar * 1.3) * (0.6 + ritmo * 0.5); this.punto.color.setRGB(1, 0.62, 0.3);
      this.v.set(p2[0], T / 2 + 0.01, -p2[1]);
      this.chispas.emitir(this.v, this.v2.set(0.25, 0.6, 0.5), 1.05, 4.4, this.cuantas(3 + 8 * ritmo, dt), 0.7);
    }

    const activaPieza = suelta && !(T_ > 4.24 && T_ < 5.05);
    this.pieza.visible = activaPieza;
    const b = plegadoEn(T_);
    this.pliegues.der.doblar(b.der); this.pliegues.izq.doblar(b.izq);
    for (const [g, p, ang, s] of [[this.alas.der, this.pliegues.der, b.der, 1], [this.alas.izq, this.pliegues.izq, b.izq, -1]] as const) { const u = p.punta(ang); g.position.set(s * u.x, 0, u.z); g.rotation.y = s * ang; }
    this.estado.plegar = acotar((T_ > 3.05 && T_ < 3.42) || (T_ > 3.6 && T_ < 3.96) ? this.velT * 2 : 0);

    const filas = tramo(T_, 1.92, 2.5) * FILAS;
    const hechas = T_ >= 2.5 ? FILAS : Math.max(0, Math.floor(filas + 0.72));
    const enTurno = acotar(Math.floor(filas + 0.72) - 0, 0, FILAS - 1);
    const fraccion = filas + 0.72 - Math.floor(filas + 0.72);
    const filaY = (k: number) => -1.98 + acotar(k, 0, FILAS - 1) * 0.36;
    const zHoja = T_ < 1.92 ? mezcla(0, filaY(0), suave(tramo(T_, 1.7, 1.9))) : T_ > 2.5 ? mezcla(filaY(FILAS - 1), 0, suave(tramo(T_, 2.5, 2.6))) : mezcla(filaY(enTurno - 1), filaY(enTurno), enTurno === 0 ? 1 : suave(tramo(fraccion, -0.45, 0.02)) || 1);
    const pared = Math.min(hechas, FILAS);
    U.uFilas.value = pared;
    this.paredes.forEach((p) => { p.count = pared * COLUMNAS; });

    const rho = T_ < 4.5 ? mezcla(mezcla(-Math.PI / 2, 0, masSuave(tramo(T_, 2.6, 2.77))), Math.PI / 2, masSuave(tramo(T_, 2.79, 2.98))) : mezcla(-Math.PI / 2, 0, masSuave(tramo(T_, 6.22, 6.5)));
    const u = soldadoEn(T_);
    const giro = T_ < 4.5 ? 0 : T_ < 6.2 ? FRENTE_ANTORCHA - 2 * Math.PI * u + Math.PI / 2 : mezcla(FRENTE_ANTORCHA - 1.5 * Math.PI, -2 * Math.PI - 0.62, masSuave(tramo(T_, 6.2, 6.5))) + mezcla(-0.26, 0.1, masSuave(tramo(T_, 7.52, 8.3))) * tramo(T_, 7.5, 7.54);
    const p = this.pieza;
    this.q.setFromAxisAngle(EJE_X, rho); this.q2.setFromAxisAngle(EJE_Z, T_ < 4.5 ? b.giroZ : 0).multiply(this.q); this.q.setFromAxisAngle(EJE_Y, giro).multiply(this.q2); p.quaternion.copy(this.q);
    if (T_ < 4.5) {
      const y0 = T_ < 2.6 ? 0.8 * suave(tramo(T_, 1.28, 1.48)) * (1 - suave(tramo(T_, 1.72, 1.88))) : 1.5 * Math.sin(Math.PI * suave(tramo(T_, 2.6, 2.99)));
      const adelante = 4.4 * suave(tramo(T_, 2.5, 2.64)) * (1 - suave(tramo(T_, 2.84, 2.99))) - 16 * suave(tramo(T_, 4.03, 4.24)) ** 2;
      if (T_ < 2.84) p.position.set(x, y0, (T_ > 1.6 ? zHoja : 0) + adelante);
      else {
        this.v.set(b.x, 0, b.z + T / 2).applyQuaternion(this.q);
        p.position.set(x - this.v.x, y0 + b.hundido + b.salto - this.v.y, adelante);
      }
    } else if (T_ < 6.2) p.position.set(x, 0.75 + 7 * (1 - suave(tramo(T_, 5.05, 5.26))), 0);
    else p.position.set(x, mezcla(mezcla(0.75, 1.38, suave(tramo(T_, 6.2, 6.46))), 1, suave(tramo(T_, 7.46, 7.56))), 0);
    if (T_ > 6.5 && T_ < 7.5) p.rotateY(Math.sin(ahora * 0.7) * 0.012);
    U.uAltoPieza.value.set(p.position.y - 2.6, p.position.y + 2.6);

    this.punz.grupo.visible = T_ > 1.45 && T_ < 2.95;
    let golpe = 1;
    for (let k = 0; k < FILAS; k++) {
      const debe = k < hechas && T_ > 1.9;
      if (debe && this.golpes[k] < 0) { this.golpes[k] = 0; if (T_ < 2.62) this.sonidos.golpe?.(1); }
      if (debe) this.golpes[k] += dt; else if (this.golpes[k] >= 0) { this.golpes[k] = Math.min(this.golpes[k], 0.8) - dt * 4; if (this.golpes[k] <= 0) this.golpes[k] = -1; }
      if (debe && this.golpes[k] < 0.34) golpe = Math.min(golpe, this.golpes[k] < 0.05 ? 0 : suave((this.golpes[k] - 0.05) / 0.29));
    }
    if (this.punz.grupo.visible) {
      const baja = suave(tramo(T_, 1.84, 1.93)) * (1 - suave(tramo(T_, 2.52, 2.6)));
      this.punz.arriba.position.y = mezcla(2.6, 0.24 * golpe, baja);
      this.punz.cabezas.forEach((c) => { c.position.x = mezcla(c.position.x, c.userData.x + ((FILAS - 1 - enTurno) % 2) * 0.2 * c.userData.s, 1 - Math.exp(-dt * 22)); });
    }
    this.discos.visible = this.punz.grupo.visible;
    if (this.discos.visible) {
      for (let f = 0; f < FILAS; f++) for (let s = 0; s < 2; s++) for (let k = 0; k < COLUMNAS; k++) {
        const i = (f * 2 + s) * COLUMNAS + k, [a, c, d, e] = this.semillas[i], t = this.golpes[f] - 0.03, lado = s ? 1 : -1;
        if (t < 0) this.aux.scale.setScalar(0);
        else {
          this.aux.scale.setScalar(1);
          const alt = 1.56, t1 = Math.sqrt((2 * alt) / 9.8) * 0.8, k1 = 0.42;
          let y: number;
          if (t < t1) y = -alt * (t / t1) ** 2; else { const w = t - t1, d1 = t1 * k1 * 1.4; y = -alt + (w < d1 ? 0.55 * a * 4 * (w / d1) * (1 - w / d1) : 0); }
          const v = Math.min(t, 1.5), sale = salida(acotar(v / 1.5));
          this.aux.position.set(PASO + lado * (X1 + 0.4 + ((FILAS - 1 - f) % 2) * 0.2 + k * 0.4) + (a - 0.5) * 2.2 * sale, y, (c - 0.5) * 1 * sale + (0.75 + d * 1.6) * sale);
          const apoyado = acotar((t - t1) / 0.6);
          this.aux.rotation.set((1 - apoyado) * t * 9 * (a - 0.5), e * 6.3 + t * 2 * (1 - apoyado), (1 - apoyado) * t * 8 * (c - 0.5));
        }
        this.aux.updateMatrix(); this.discos.setMatrixAt(i, this.aux.matrix);
      }
      this.discos.instanceMatrix.needsUpdate = true;
    }

    this.pleg.grupo.visible = T_ > 2.5 && T_ < 4.4;
    this.pleg.punzon.position.y = b.hundido + T + b.punzon;

    this.rod.grupo.visible = T_ > 3.9 && T_ < 5.4; this.aro.visible = T_ > 3.9;
    const qr = tramo(T_, 4.3, 4.98);
    if (Math.abs(qr - this.qTira) > 1e-5) {
      this.tira.avanzar(qr); this.rod.giran.forEach(({ o, r, s }) => { o.rotation.z = (-s * qr * this.tira.largo) / r; }); this.qTira = qr;
    }
    this.estado.rodar = qr > 0 && qr < 1 ? acotar(this.velT * 2.2) : 0;
    const rm = R_ARO - T_ARO / 2, haciaPieza = suave(tramo(T_, 5.03, 5.3));
    this.v.set(0, 0, T / 2 + H_ARO / 2 + 1.7 * (1 - suave(tramo(T_, 5.2, 5.34)))).applyQuaternion(p.quaternion).add(p.position);
    if (T_ < 5.03) { this.aro.position.set(PASO * 3, rm, 0); this.aro.quaternion.identity(); }
    else {
      this.v2.set(x, rm, 0);
      this.aro.position.lerpVectors(this.v2, T_ < 5.3 ? this.v.setY(0.75 + T / 2 + H_ARO / 2 + 1.7 * (1 - suave(tramo(T_, 5.2, 5.34)))) : this.v, haciaPieza);
      this.aro.quaternion.identity().slerp(p.quaternion, haciaPieza);
    }

    U.uSoldado.value = T_ > 5.39 ? u : 0; const arco = u > 0.0005 && u < 0.9995;
    U.uArco.value = T_ < 6.14 ? 1 : 1 - tramo(T_, 6.14, 6.3);
    this.cordon.visible = u > 0;
    this.torcha.visible = T_ > 5.15 && T_ < 6.45;
    if (this.torcha.visible) {
      const a = 2 * Math.PI * u;
      this.v.set((R_ARO + 0.03) * Math.cos(a), (R_ARO + 0.03) * Math.sin(a), T / 2 + 0.03).applyQuaternion(p.quaternion).add(p.position);
      this.v2.set(Math.cos(a), Math.sin(a), 0).applyQuaternion(p.quaternion);
      const dir = new Vector3(this.v2.x * 0.72 + 0.42, 0.95, this.v2.z * 0.72 - 0.1).normalize();
      this.torcha.quaternion.setFromUnitVectors(EJE_Y, dir);
      this.torcha.position.copy(this.v).addScaledVector(dir, 5 * (1 - suave(tramo(T_, 5.28, 5.38)) + suave(tramo(T_, 6.16, 6.32))));
      if (arco) {
        const f = 0.55 + this.azar * 0.75;
        this.punto.position.copy(this.v).addScaledVector(dir, 0.1); this.punto.color.setRGB(0.72, 0.86, 1.18); pInt = 9.5 * f;
        this.chispas.emitir(this.v, this.v2.set(this.v2.x * 0.8, 0.75, this.v2.z * 0.8), 0.95, 3.4, this.cuantas(this.azar < 0.7 ? 3 : 8, dt), 0.7);
      }
      this.estado.arco = arco ? 0.35 + 0.65 * acotar(this.velT * 2) : 0;
    } else this.estado.arco = 0;

    U.uPintura.value = tramo(T_, 6.56, 6.92); U.uCurado.value = suave(tramo(T_, 6.98, 7.18));
    this.estado.polvo = U.uPintura.value > 0 && U.uPintura.value < 1 ? 1 : 0; this.estado.horno = L.horno;
    this.barrido = Math.min(1, this.barrido + dt / 0.65); U.uBarrido.value = masSuave(this.barrido);
    this.colgado.visible = T_ > 6.24; this.colgado.position.y = 9 * suave(tramo(T_, 7.42, 7.52)) + 6 * (1 - suave(tramo(T_, 6.3, 6.5)));
    const dentro = suave(tramo(T_, 7.2, 7.42));
    this.nucleo.visible = dentro > 0; this.nucleo.material.uniforms.uFuerza.value = dentro * mezcla(0.85, 0.62, L.claro) * titila; this.nucleo.material.uniforms.uTiempo.value = ahora;
    U.uBrasa.value = Math.max(luz * 0.75, dentro * 0.35);
    if (L.horno > 0) { this.punto.position.set(x - 1.5, 0.2, -3.6); this.punto.color.setRGB(1, 0.5, 0.18); pInt = Math.max(pInt, 60 * L.horno); }
    if (T_ < 1.5 && !corta && luz > 0) { this.punto.position.set(0, -0.45, 0); this.punto.color.setRGB(1, 0.55, 0.22); pInt = 10 * luz; }
    this.punto.intensity = mezcla(this.punto.intensity, pInt, 1 - Math.exp(-dt * 55));

    this.spot.position.set(x + mezcla(-4.5, -5.5, L.claro), mezcla(9.5, 10, L.claro), mezcla(4.5, 6.5, L.claro)); this.spot.target.position.set(x + 0.3, 0.4, 0);
    this.spot.intensity = mezcla(110 * L.ambiente, 330, L.claro);
    this.cajas(x, T_, L);
    this.escena.environment = (L.claro > 0.5 ? this.entornos.estudio : this.entornos.taller).texture;
    this.escena.environmentIntensity = L.claro > 0.5 ? 0.6 : mezcla(0.3, 0.5, suave(tramo(T_, 1.3, 1.8))) * L.ambiente;
    this.suelo.visible = L.claro < 0.5; this.sombraPiso.visible = this.contacto.visible = !this.suelo.visible; this.contacto.position.set(x, -1.605, -0.9); this.contacto.rotation.z = p.rotation.y; this.suelo.position.x = this.sombraPiso.position.x = x; U.uCarro.value.set(x, 0);

    this.chispas.paso(dt, (px, pz) => (T_ < 1.3 && Math.abs(px) < HOJA.x && Math.abs(pz) < HOJA.y ? T / 2 : T_ > 5 && Math.hypot(px - x, pz) < 2.4 ? 0.78 : -1.6));

    const P = this.post.u;
    P.uTiempo.value = ahora; P.uRayos.value = luz * 0.36 + dentro * 0.1 * (1 - L.claro); P.uBloom.value = mezcla(mezcla(0.42, 0.26, Math.min(1, luz)), 0.2, L.claro);
    P.uExp.value = mezcla(1, 0.84, L.claro); P.uVineta.value = mezcla(0.42, 0, L.claro); P.uGranoF.value = mezcla(0.055, 0.028, L.claro) * this.grano;
    P.uFondoA.value.setStyle(L.claro > 0.5 ? '#f4f2ee' : '#1f2024', 'srgb-linear'); P.uFondoB.value.setStyle(L.claro > 0.5 ? '#e7e4de' : '#0e0e10', 'srgb-linear');
    P.uVelo.value = veloEn(T_); const k = suave(tramo(T_, 7.46, 7.62)); P.uVeloColor.value.setRGB(mezcla(1, 0.925, k), mezcla(0.74, 0.918, k), mezcla(0.47, 0.898, k));

    const cerca = suave(tramo(T_, 0.6, 0.84)) * (1 - suave(tramo(T_, 1.18, 1.36)));
    encuadrar(this.cam, this.claves, T_, this.ancho, this.alto, x, this.mira, { sigue: [p2[0] * cerca, -p2[1] * cerca], orbita: this.orbita, ventana: this.ventana });
    this.v.set(T_ < 4 ? 0.15 : p.position.x, T_ < 4 ? -1.6 : p.position.y, T_ < 4 ? 0.2 : -0.5).project(this.cam);
    this.post.sol.set(this.v.x * 0.5 + 0.5, this.v.y * 0.5 + 0.5);
  }

  // La escena sigue al scroll en tiempo real aunque el equipo vaya a pocos cuadros; la física se queda en pasos cortos.
  dibujar(dt = 1 / 60) { this.cuadro(Math.min(dt, 0.05), Math.min(dt, 0.25)); this.post.dibujar(this.escena, this.cam); }

  // Filmando no hay apuro: toda la resolución que se pida y chispas de sobra.
  nivelDeFilmacion(porPx: number) { this.n = { ...this.n, dpr: porPx }; }
  // Avanza la escena sin dibujarla: para filmar fuera de tiempo real, con el paso que haga falta.
  avanzar(dt: number, T: number) {
    this.velT = Math.abs(T - this.T) / Math.max(dt, 1e-3); this.tiempo += dt; this.T = this.objetivoT = T;
    this.cuadro(dt);
  }

  // Sólo para capturas y pruebas: deja la escena quieta en un punto exacto, con las partículas asentadas.
  congelar(T: number, segundos = 0.8) {
    this.pausar(); this.irYa(T);
    const n = Math.round(segundos * 60);
    for (let i = 0; i < n; i++) { this.tiempo += 1 / 60; this.T = this.objetivoT = Math.max(this.rango[0], T - (1 - (i + 1) / n) * 0.05); this.velT = 0.8; this.cuadro(1 / 60); }
    this.post.dibujar(this.escena, this.cam);
  }

  correr() {
    if (this.raf) return;
    if (this.fina) { this.fina = false; this.medir(this.ancho, this.alto); }
    let previo = performance.now();
    const paso = (t: number) => {
      this.raf = requestAnimationFrame(paso);
      const dt = (t - previo) / 1000; previo = t;
      this.tiempo += Math.min(dt, 0.05);
      this.dibujar(dt);
      this.alCuadro?.();
      this.vigilar(dt);
      this.calma = this.quieta ? this.calma + dt : 0;
      if (this.ahorra && this.calma > 0.4) this.reposar();
    };
    this.raf = requestAnimationFrame(paso);
  }
  pausar() { cancelAnimationFrame(this.raf); this.raf = 0; }
  // Quieta no hay apuro: lo que queda a la vista va a toda resolución, aunque en movimiento el equipo haya pedido menos.
  private reposar() {
    this.pausar();
    if (this.escala === 1) return;
    this.fina = true; this.medir(this.ancho, this.alto); this.dibujar(0);
    if (!this.seVe()) { this.fina = false; this.medir(this.ancho, this.alto); this.dibujar(0); }
  }
  // Con la placa al límite de memoria, los primeros cuadros a un tamaño nuevo salen negros, sin luces. Se mira recién dibujado.
  seVe() {
    const g = this.muestra ??= Object.assign(document.createElement('canvas'), { width: 16, height: 10 }).getContext('2d', { willReadFrequently: true });
    if (!g) return true;
    g.drawImage(this.r.domElement, 0, 0, 16, 10);
    const d = g.getImageData(0, 0, 16, 10).data; let negros = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.max(d[i], d[i + 1], d[i + 2]) < 4) negros++;
    return negros < 80;
  }
  get corriendo() { return this.raf !== 0; }
  despertar() { this.calma = 0; if (this.listo) this.correr(); }
  private get quieta() { return this.T === this.objetivoT && this.barrido >= 1 && !this.chispas.vivas && this.mira.distanceToSquared(this.miraObj) < 1e-6; }

  private vigilar(dt: number) {
    const m = this.ritmo.sumar(dt);
    if (m === null) return;
    if (m > 1 / 40 && this.escala > MINIMA) { this.escala = menosEscala(this.escala, m); this.medir(this.ancho, this.alto); }
    else if (m > 1 / 18 && this.escala <= MINIMA) this.op.alLento?.();
  }

  soltar() {
    this.pausar();
    this.spot.shadow.map?.dispose();
    super.soltar();
  }
}
