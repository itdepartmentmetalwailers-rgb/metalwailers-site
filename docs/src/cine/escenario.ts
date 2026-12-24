import { BackSide, DoubleSide, FrontSide, InstancedMesh, Mesh, MeshDepthMaterial, NoToneMapping, SRGBColorSpace, Scene, WebGLRenderer, type Material, type Object3D, type PerspectiveCamera, type WebGLProgram as Programa } from 'three';
import { soltarContexto } from './contexto';
import { Post } from './post';
import { camaraPlena, type Pintura } from './texturas';

// Un cuadro a 60 por segundo dura 16 ms: con turnos de 10, el que toca o se desplaza mientras se arma la escena no lo nota.
const TURNO = 10;
const LADO_SOMBRA = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide } as const;

export abstract class Escenario {
  readonly escena = new Scene();
  abstract readonly cam: PerspectiveCamera;
  listo = false;
  protected r: WebGLRenderer;
  protected post: Post;
  protected soltables: { dispose: () => void }[] = [];
  private desde = 0; private soltada = false; private rota = false;

  constructor(lienzo: HTMLCanvasElement, muestras: number, mips: number) {
    this.r = new WebGLRenderer({ canvas: lienzo, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
    this.r.toneMapping = NoToneMapping; this.r.outputColorSpace = SRGBColorSpace;
    this.r.debug.onShaderError = (g, p) => { this.rota = true; console.error('sombreador', g.getProgramInfoLog(p)); };
    this.post = new Post(this.r, muestras, mips);
  }

  // Para la filmadora, que junta varios instantes en un cuadro.
  get partes() { return { r: this.r, post: this.post }; }

  protected abstract armar(): Promise<void>;
  protected abstract cuadro(dt: number): void;
  abstract dibujar(dt?: number): void;

  // Devuelve false si la soltaron antes de terminar: quien espera no tiene que tocarla más.
  async preparar() {
    this.desde = performance.now();
    try {
      await this.armar();
      await this.compilar();
      this.dibujar(0);
    } catch (e) { if (this.soltada) return false; throw e; }
    return (this.listo = true);
  }

  protected async aire() {
    if (performance.now() - this.desde > TURNO) await this.pausa();
  }
  private async pausa(ms = 0) {
    await new Promise((sigue) => { setTimeout(sigue, ms); });
    if (this.soltada) throw new Error('soltada');
    this.desde = performance.now();
  }

  protected guardar<S extends { dispose: () => void }>(s: S) {
    if (this.soltada) { s.dispose(); throw new Error('soltada'); }
    this.soltables.push(s);
    return s;
  }

  // Mientras la placa compila no se le pregunta nada: la primera consulta frena la página hasta que termina. (`compileAsync` de three
  // no alcanza, espera una sola variante de cada material.) Las consultas van acá, antes de darle algo pesado para dibujar.
  private async compilados() {
    for (const p of (this.r.info.programs ?? []) as (Programa & { isReady(): boolean })[]) {
      while (!p.isReady()) await this.pausa(8);
      p.getUniforms(); p.getAttributes();
      await this.aire();
    }
  }

  protected async imprimir({ destino, con }: Pintura) {
    const { r } = this;
    this.guardar(destino);
    r.compile(con.escena, camaraPlena); await this.compilados();
    r.setRenderTarget(destino); r.render(con.escena, camaraPlena); r.setRenderTarget(null);
    con.soltar();
    await this.aire();
    return destino.texture;
  }

  // El programa de un material depende de las luces, del entorno y de a dónde se dibuja: compilado antes de tener las tres cosas
  // no sirve y se vuelve a hacer recién cuando el objeto aparece, con la página en marcha. Por eso va primero un `cuadro`.
  // Con las sombras pasa parecido: three usa un material para todas y le cambia el lado de un objeto a otro. Acá cada caso tiene el suyo.
  private async compilar() {
    const { r, escena, cam, post } = this, sombras = new Map<string, MeshDepthMaterial>(), casos = new Map<string, [Mesh, Mesh['material']]>();
    post.compilar(); this.cuadro(0);
    escena.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const materiales: Material[] = [o.material].flat(), instancias = o instanceof InstancedMesh, [{ side, alphaToCoverage }] = materiales;
      casos.set(`${materiales.map((m) => m.uuid)}${instancias}`, [o, o.material]);
      if (!o.castShadow) return;
      const caso = `${side}${alphaToCoverage}${instancias}`;
      if (!sombras.has(caso)) sombras.set(caso, this.guardar(new MeshDepthMaterial({ side: LADO_SOMBRA[side], alphaTest: alphaToCoverage ? 0.5 : 0 })));
      o.customDepthMaterial = sombras.get(caso);
      casos.set(caso, [o, o.customDepthMaterial!]);
    });
    for (const [o, material] of casos.values()) {
      const propio = o.material;
      o.material = material; r.setRenderTarget(post.blanco); r.compile(o, cam, escena); r.setRenderTarget(null); o.material = propio;
      await this.aire();
    }
    await this.compilados();

    const antes = new Map<Object3D, [boolean, boolean]>(), partes = escena.children.filter((o) => !('isLight' in o));
    escena.traverse((o) => { antes.set(o, [o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    for (const p of partes) { partes.forEach((o) => { o.visible = o === p; }); post.calentar(escena, cam); await this.aire(); }
    antes.forEach(([visible, recorta], o) => { o.visible = visible; o.frustumCulled = recorta; });
    if (this.rota) throw new Error('la placa no pudo con un sombreador');
  }

  soltar() {
    this.soltada = true; this.listo = false;
    this.escena.traverse((o) => {
      if (o instanceof InstancedMesh) o.dispose();
      if (o instanceof Mesh) { o.geometry.dispose(); [o.material].flat().forEach((m) => m.dispose()); }
    });
    this.soltables.forEach((s) => s.dispose()); this.soltables = [];
    this.post.soltar(); this.r.dispose(); soltarContexto(this.r);
  }
}
