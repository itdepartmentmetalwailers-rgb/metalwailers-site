const V = `#version 300 es
in vec2 p; out vec2 u; void main(){ u=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const F = `#version 300 es
precision highp float; in vec2 u; out vec4 sal;
uniform vec2 uTam, uLuz; uniform float uMezcla; uniform sampler2D uTexto;
float az(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(az(i),az(i+vec2(1.,0.)),f.x),mix(az(i+vec2(0.,1.)),az(i+1.),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.26+vn(p*4.1+3.)*.15+vn(p*8.3)*.09; }
float chapa(vec2 p, vec2 b, float c){ vec2 q=abs(p)-b; float d=max(q.x,q.y); vec2 e=p*vec2(1.,1.); float k=min(b.x+b.y-c-(e.x+e.y), b.x+b.y-c+(e.x+e.y)); return max(d,-k*.7071); }
void main(){
  float asp=uTam.x/uTam.y; vec2 p=(u-.5)*vec2(asp,1.); float px=1./uTam.y;
  vec2 b=vec2(asp*.5-.078,.418); float d=chapa(p,b,.075);
  vec2 hs=b-vec2(.075); vec2 ph=abs(p)-hs; float hoyo=length(ph)-.021; vec2 dirH=normalize(ph*sign(p)+1e-5);
  float solido=max(d,-hoyo), a=smoothstep(px,-px,solido);
  float sombra=exp(-pow(max(chapa(p-vec2(.004,-.036),b-.03,.075),0.)/.05,1.3))*.42 + exp(-max(chapa(p-vec2(0.,-.01),b-.006,.075),0.)*110.)*.25;
  vec2 bo=vec2(asp,1.)*.5-abs(p); sombra*=smoothstep(0.,.07,min(bo.x,bo.y));

  float corte=(p.x+p.y*.277)/asp+.5, k=smoothstep(-.004,.004,uMezcla*1.24-.12-corte), filo=exp(-abs(uMezcla*1.24-.12-corte)*90.)*step(.001,uMezcla)*step(uMezcla,.999);
  vec2 l=(uLuz-.5)*vec2(asp,1.); vec3 L=normalize(vec3(l-p,.42)), Vv=normalize(vec3(-p*.55+vec2(0.,-.1),1.5)), H=normalize(L+Vv);
  float lejos=1./(1.+dot(l-p,l-p)*1.5);

  float g=vn(vec2(p.x*3.,p.y*420.))*.45+vn(vec2(p.x*11.+4.,p.y*830.))*.35+vn(vec2(p.x*38.,p.y*1300.))*.2-.5;
  float ti=dot(normalize(vec3(1.,g*.05,g*.16)),H);
  float inoxE=pow(max(1.-ti*ti,0.),70.)*(.62+g*.9)+pow(max(1.-ti*ti,0.),12.)*.34;
  float cielo=.5+.5*sin(p.y*2.6+.7+g*.12);
  vec3 inox=vec3(.43,.445,.465)*(.72+cielo*.42)*(1.+g*.34)+vec3(1.,.985,.96)*inoxE*lejos*.8;

  float nube=fbm(p*3.4+2.), man=fbm(p*vec2(5.,16.)+9.), fino=vn(p*vec2(26.,240.))-.5, punto=smoothstep(.72,.9,fbm(p*21.));
  vec3 n=normalize(vec3((nube-.5)*.22+fino*.05,(man-.5)*.22,1.)); float hb=max(dot(n,H),0.);
  vec3 hierro=mix(vec3(.013,.015,.019),vec3(.036,.039,.046),nube)*(.86+man*.34)+vec3(.030,.013,.005)*punto*.7;
  hierro+=vec3(.62,.7,.84)*(pow(hb,26.)*.34+pow(hb,120.)*.3)*lejos*(.7+man*.6); hierro*=1.+fino*.12;

  vec3 c=mix(hierro,inox,k);
  vec2 ut=vec2((p.x+b.x-.12)/.92,(p.y+b.y-.112)/.115); 
  if(ut.x>0.&&ut.x<1.&&ut.y>0.&&ut.y<1.){ float fila=k>.5?.5:0.; vec2 q=vec2(ut.x,ut.y*.5+fila); float t=texture(uTexto,q).r, t2=texture(uTexto,q+vec2(0.,.014)).r; c=mix(c,mix(vec3(.62,.63,.64)*(.5+lejos*.7),c*.2,k),t*.9); c+=max(t2-t,0.)*.08; }
  float bis=smoothstep(.0,-.0075,solido); vec2 gr=vec2(dFdx(solido),dFdy(solido)); gr/=max(length(gr),1e-5);
  c=mix(c*.55+max(dot(gr,normalize(vec2(l.x*.5-p.x*.3,.8))),0.)*vec3(.9,.92,.95)*mix(.5,.85,k),c,bis);
  c+=vec3(1.,.86,.72)*filo*1.6;
  c=c/(c+.62)*1.42; c=pow(max(c,0.),vec3(1./2.2)); c+=(az(gl_FragCoord.xy)-.5)*.022;
  float so=clamp(sombra,0.,.62)*(1.-a);
  sal=vec4(c*a+vec3(.05,.045,.04)*so,a+so);
}`;

export class Placa {
  private g: WebGL2RenderingContext; private u: Record<string, WebGLUniformLocation | null> = {}; private raf = 0;
  private luz = [0.62, 0.66]; private luzObj = [0.62, 0.66]; private m = 0; private desde = 0; private hasta = 0; private t0 = -1e9;

  constructor(private c: HTMLCanvasElement, textos: [string, string], fuente: string) {
    const g = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!g) throw new Error('sin webgl2');
    this.g = g;
    const pr = g.createProgram()!;
    for (const [t, s] of [[g.VERTEX_SHADER, V], [g.FRAGMENT_SHADER, F]] as const) { const x = g.createShader(t)!; g.shaderSource(x, s); g.compileShader(x); g.attachShader(pr, x); }
    g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr) ?? 'shader');
    g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(pr, 'p'), 2, g.FLOAT, false, 0, 0);
    for (const n of ['uTam', 'uLuz', 'uMezcla', 'uTexto']) this.u[n] = g.getUniformLocation(pr, n);
    const l = document.createElement('canvas'); l.width = 1024; l.height = 256;
    const x = l.getContext('2d')!; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = `600 78px ${fuente}`;
    if ('letterSpacing' in x) x.letterSpacing = '-1.5px';
    if ('fontStretch' in x) x.fontStretch = 'semi-expanded';
    x.fillText(textos[1], 4, 64); x.fillText(textos[0], 4, 192);
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.bindTexture(g.TEXTURE_2D, g.createTexture());
    g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, l); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    this.medir();
  }
  medir() {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.max(2, Math.round(this.c.clientWidth * d)), h = Math.max(2, Math.round(this.c.clientHeight * d));
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; this.g.viewport(0, 0, w, h); }
    this.pedir();
  }
  tipo(i: number) { this.desde = this.m; this.hasta = i; this.t0 = performance.now(); this.pedir(); }
  mirar(x: number, y: number) { this.luzObj = [x, y]; this.pedir(); }
  // Sólo dibuja mientras algo cambia: quieta no gasta batería.
  private pedir() { this.raf ||= requestAnimationFrame(this.cuadro); }
  private cuadro = () => {
    this.raf = 0;
    const g = this.g, k = Math.min(1, (performance.now() - this.t0) / 560), e = 1 - (1 - k) ** 3;
    this.m = this.desde + (this.hasta - this.desde) * e;
    const dx = this.luzObj[0] - this.luz[0], dy = this.luzObj[1] - this.luz[1];
    this.luz[0] += dx * 0.12; this.luz[1] += dy * 0.12;
    g.uniform2f(this.u.uTam, this.c.width, this.c.height); g.uniform2f(this.u.uLuz, this.luz[0], this.luz[1]); g.uniform1f(this.u.uMezcla, this.m); g.uniform1i(this.u.uTexto, 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
    if (k < 1 || Math.abs(dx) + Math.abs(dy) > 0.001) this.pedir();
  };
  soltar() { cancelAnimationFrame(this.raf); this.g.getExtension('WEBGL_lose_context')?.loseContext(); }
}
