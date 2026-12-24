"""
Módulo común de los renders de Metalwailers (Blender 4.2 LTS, Cycles).

Unidades: 1 unidad de Blender = 1 cm. Por eso el f/4 real se carga como 0,04 (ver camara()).
Las escenas están en escenas.py y todo se corre con hacer.py (ver el encabezado de ese archivo).
"""
import math
import os
import random

import bpy
import numpy as np
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, 'salida')
FORMATOS = {'16x9': (1600, 900), '4x5': (896, 1120)}


def lin(hexa):
    """'#rrggbb' en sRGB a lineal."""
    h = hexa.lstrip('#')
    r = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        r.append(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)
    return tuple(r)


def rad(g):
    return math.radians(g)


class Escena:
    def __init__(self, formato, semilla=7):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.sc = bpy.context.scene
        self.formato = formato
        self.ancho169 = formato == '16x9'
        self.rnd = random.Random(semilla)
        self.sc.unit_settings.system = 'NONE'
        self.brillo = dict(fino=.55, medio=.30, amplio=.16)
        self.emite = False
        self.encuadres = {}


E = None


def nueva(formato, semilla=7):
    global E
    E = Escena(formato, semilla)
    return E


def enlazar(ob):
    E.sc.collection.objects.link(ob)
    return ob


class Nodos:
    """Azúcar para armar materiales: cada función devuelve un socket de salida."""

    def __init__(self, arbol):
        self.nt = arbol

    def nodo(self, tipo, props=None, ent=None):
        n = self.nt.nodes.new(tipo)
        for k, v in (props or {}).items():
            setattr(n, k, v)
        for k, v in (ent or {}).items():
            self.pon(n.inputs[k], v)
        return n

    def pon(self, entrada, v):
        if v is None:
            return
        if isinstance(v, bpy.types.NodeSocket):
            self.nt.links.new(v, entrada)
        elif isinstance(v, (tuple, list)) and entrada.type == 'RGBA' and len(v) == 3:
            entrada.default_value = (*v, 1)
        else:
            entrada.default_value = v

    def m(self, op, a, b=None, c=None, clamp=False):
        n = self.nodo('ShaderNodeMath', dict(operation=op, use_clamp=clamp))
        self.pon(n.inputs[0], a)
        self.pon(n.inputs[1], b)
        self.pon(n.inputs[2], c)
        return n.outputs[0]

    def v(self, op, a, b=None, escala=None):
        n = self.nodo('ShaderNodeVectorMath', dict(operation=op))
        self.pon(n.inputs[0], a)
        self.pon(n.inputs[1], b)
        if escala is not None:
            self.pon(n.inputs['Scale'], escala)
        return n.outputs['Value'] if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE') else n.outputs['Vector']

    def rango(self, v, a0, a1, b0, b1, suave=False):
        n = self.nodo('ShaderNodeMapRange', dict(interpolation_type='SMOOTHSTEP' if suave else 'LINEAR', clamp=True))
        for i, x in enumerate((v, a0, a1, b0, b1)):
            self.pon(n.inputs[i], x)
        return n.outputs[0]

    def mezcla(self, f, a, b, modo='MIX'):
        n = self.nodo('ShaderNodeMix', dict(data_type='RGBA', blend_type=modo, clamp_factor=True))
        self.pon(n.inputs[0], f)
        self.pon(n.inputs[6], a)
        self.pon(n.inputs[7], b)
        return n.outputs[2]

    def mezclaf(self, f, a, b):
        n = self.nodo('ShaderNodeMix', dict(data_type='FLOAT', clamp_factor=True))
        self.pon(n.inputs[0], f)
        self.pon(n.inputs[2], a)
        self.pon(n.inputs[3], b)
        return n.outputs[0]

    def ruido(self, vec, escala=1., detalle=2., rug=.5, dist=0., dim='3D'):
        n = self.nodo('ShaderNodeTexNoise', dict(noise_dimensions=dim))
        self.pon(n.inputs['Vector'], vec)
        for k, x in (('Scale', escala), ('Detail', detalle), ('Roughness', rug), ('Distortion', dist)):
            self.pon(n.inputs[k], x)
        return n.outputs['Fac']

    def mapear(self, vec, escala=(1, 1, 1), rot=(0, 0, 0), loc=(0, 0, 0)):
        n = self.nodo('ShaderNodeMapping')
        self.pon(n.inputs['Vector'], vec)
        self.pon(n.inputs['Location'], loc)
        self.pon(n.inputs['Rotation'], rot)
        self.pon(n.inputs['Scale'], escala)
        return n.outputs['Vector']

    def separar(self, vec):
        n = self.nodo('ShaderNodeSeparateXYZ')
        self.pon(n.inputs[0], vec)
        return n.outputs

    def juntar(self, x, y, z):
        n = self.nodo('ShaderNodeCombineXYZ')
        for i, c in enumerate((x, y, z)):
            self.pon(n.inputs[i], c)
        return n.outputs[0]

    def rampa(self, f, paradas, interp='LINEAR'):
        n = self.nodo('ShaderNodeValToRGB')
        self.pon(n.inputs[0], f)
        cr = n.color_ramp
        cr.interpolation = interp
        while len(cr.elements) < len(paradas):
            cr.elements.new(.5)
        for e, (p, c) in zip(cr.elements, paradas):
            e.position = p
            e.color = (*c, 1) if len(c) == 3 else c
        return n.outputs[0]

    def uv(self, azar=True):
        """UV en cm (u a lo largo del laminado o del torneado), corrida al azar por objeto."""
        t = self.nodo('ShaderNodeUVMap', dict(uv_map='UVMap')).outputs[0]
        if not azar:
            return t
        r = self.nodo('ShaderNodeObjectInfo').outputs['Random']
        return self.v('ADD', t, self.juntar(self.m('MULTIPLY', r, 311.7), self.m('MULTIPLY', r, 173.3), 0.))

    def atlas(self, cual, uv, periodo, rot=0., loc=(0., 0.), cruzado=False):
        """Tres canales de textura propia. 'A': nube, grumo, grano. 'B': micro, bandas, rayas (a lo largo de u)."""
        if cruzado:
            q = self.separar(uv)
            uv = self.juntar(q[1], q[0], 0.)
        e = periodo if isinstance(periodo, tuple) else (periodo, periodo)
        v = self.mapear(uv, escala=(1 / e[0], 1 / e[1], 1), rot=(0, 0, rot), loc=(loc[0], loc[1], 0))
        t = self.nodo('ShaderNodeTexImage', dict(image=imagen_atlas(cual), interpolation='Linear', extension='REPEAT'))
        self.pon(t.inputs['Vector'], v)
        q = self.nodo('ShaderNodeSeparateColor')
        self.pon(q.inputs[0], t.outputs['Color'])
        return q.outputs[0], q.outputs[1], q.outputs[2]

    def coord(self, cual='Object', azar=True):
        t = self.nodo('ShaderNodeTexCoord').outputs[cual]
        if not azar:
            return t
        r = self.nodo('ShaderNodeObjectInfo').outputs['Random']
        d = self.nodo('ShaderNodeCombineXYZ')
        for i, k in enumerate((311.7, 173.3, 97.1)):
            self.pon(d.inputs[i], self.m('MULTIPLY', r, k))
        return self.v('ADD', t, d.outputs[0])


def material(nombre):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    n = Nodos(m.node_tree)
    b = m.node_tree.nodes['Principled BSDF']
    return m, n, b


CACHE = os.path.join(SALIDA, 'cache')
PER_B = 40.96   # cm que cubre el atlas B: 0,1 mm por píxel


def _espectro(n, filtro, semilla, recorte=2.4):
    """Ruido periódico con el espectro pedido (frecuencias en ciclos por período)."""
    R = np.random.default_rng(semilla)
    fy = np.abs(np.fft.fftfreq(n, 1 / n))[:, None].astype(np.float32)
    fx = np.fft.rfftfreq(n, 1 / n)[None, :].astype(np.float32)
    F = np.fft.rfft2(R.standard_normal((n, n)).astype(np.float32)) * filtro(fx, fy)
    a = np.fft.irfft2(F, s=(n, n))
    a = (a - a.mean()) / (a.std() + 1e-9)
    return np.clip(a / (2 * recorte) + .5, 0, 1).astype(np.float32)


def _rayones(n, cuantos, semilla):
    """Rayones dibujados de verdad: largos, finos, casi todos a lo largo del laminado y alguno cruzado."""
    R = np.random.default_rng(semilla)
    a = np.zeros((n, n), dtype=np.float32)
    for _ in range(cuantos):
        L = float(np.clip(R.lognormal(5.6, .75), 60, 2600))
        ang = R.normal(0, .07) if R.random() < .72 else R.uniform(-1.4, 1.4)
        if abs(ang) > .3:
            L *= .4
        k = int(L * 1.6)
        t = np.linspace(0, 1, k)
        curva = R.normal(0, .012) * L
        x = R.uniform(0, n) + np.cos(ang) * t * L - np.sin(ang) * curva * 4 * t * (1 - t)
        y = R.uniform(0, n) + np.sin(ang) * t * L + np.cos(ang) * curva * 4 * t * (1 - t)
        fuerza = R.uniform(.25, 1.) * np.sin(np.pi * np.clip(t * R.uniform(1., 1.25), 0, 1)) ** R.uniform(.35, .9)
        gr = R.choice([.55, .8, 1.2], p=[.6, .3, .1])
        for dy in (-1, 0, 1, 2):
            yi = np.floor(y).astype(int) + dy
            f = fuerza * np.clip(gr + .5 - np.abs(yi + .5 - y), 0, 1)
            np.maximum.at(a, (yi % n, np.floor(x).astype(int) % n), f)
    return a


def _hacer_atlas(cual):
    if cual == 'A':
        n = 2048
        def r(p, lo, hi):
            def f(fx, fy):
                q = np.hypot(fx, fy)
                q[0, 0] = 1
                return np.where((q >= lo) & (q <= hi), q ** -p, 0) * np.exp(-(q / hi) ** 4)
            return f
        return np.stack([_espectro(n, r(1.75, 1.5, 90), 1), _espectro(n, r(1.15, 7, 420), 2), _espectro(n, r(.35, 110, 900), 3)], -1)
    n = 4096
    micro = _espectro(n, lambda fx, fy: np.exp(-(fx / 9.) ** 2) * np.where((fy > 220) & (fy < 1500), 1., 0) * (np.maximum(fy, 1) / 600) ** -.35, 4, 2.8)
    bandas = _espectro(n, lambda fx, fy: np.exp(-(fx / 1.6) ** 2) * np.where((fy > 3) & (fy < 330), 1., 0) * np.maximum(fy, 1) ** -.62, 5)
    return np.stack([micro, bandas, _rayones(n, 620, 6)], -1)


def imagen_atlas(cual):
    nom = f'atlas_{cual}'
    im = bpy.data.images.get(nom)
    if im:
        return im
    ruta = os.path.join(CACHE, nom + '_v1.png')
    if not os.path.exists(ruta):
        os.makedirs(CACHE, exist_ok=True)
        a = _hacer_atlas(cual)
        h, w = a.shape[:2]
        px = np.ones((h, w, 4), dtype=np.float32)
        px[..., :3] = a
        im = bpy.data.images.new(nom + '_t', w, h, alpha=False)
        im.colorspace_settings.name = 'Non-Color'
        im.pixels.foreach_set(px.ravel())
        im.filepath_raw = ruta
        im.file_format = 'PNG'
        im.save()
        bpy.data.images.remove(im)
    im = bpy.data.images.load(ruta)
    im.name = nom
    im.colorspace_settings.name = 'Non-Color'
    return im


def _anisotropia(n, b, aniso):
    """En Cycles T marca el rumbo de más rugosidad: va cruzado a la veta, que corre por u."""
    if aniso:
        n.pon(b.inputs['Anisotropic'], aniso)
        b.inputs['Anisotropic Rotation'].default_value = .25
        n.pon(b.inputs['Tangent'], n.nodo('ShaderNodeTangent', dict(direction_type='UV_MAP', uv_map='UVMap')).outputs[0])


def _relieve(n, b, alto, capa=False):
    bp = n.nodo('ShaderNodeBump', ent=dict(Strength=1., Distance=1., Height=alto))
    n.pon(b.inputs['Normal'], bp.outputs[0])
    if capa:
        n.pon(b.inputs['Coat Normal'], bp.outputs[0])


def acero(nombre='acero', base='#6d7176', rug=.40, aniso=.6, rayas=1., manchas=1., grano=1., claro=1., cascarilla=0.,
          termico=None, onda=1., bandas=1., varia=1.):
    """
    Acero laminado, con la veta a lo largo de u (UV en cm).
    termico: función (n, objeto, uv) -> (factor, color, rugosidad) para las zonas que tomaron calor.
    onda: ondulación apenas perceptible de la chapa, la que hace que un reflejo largo no salga de regla.
    varia: cuánto cambia la rugosidad de una zona a otra. En un cilindro con luces angostas va bajo: si no, el
    reflejo largo se corta en manchones y la chapa parece mármol.
    """
    m, n, b = material(nombre)
    uv = n.uv()
    c0 = tuple(min(.95, x * claro) for x in lin(base))
    mi, ba, ra = n.atlas('B', uv, PER_B)
    nu, gr, _ = n.atlas('A', uv, 83., rot=.31)
    nu2, gr2, _ = n.atlas('A', uv, 21., rot=1.13, loc=(.37, .61))
    ra = n.m('MULTIPLY', ra, rayas)

    f = n.rango(nu, .2, .8, 1 - .20 * manchas, 1 + .20 * manchas)
    f = n.m('MULTIPLY', f, n.rango(ba, .2, .8, 1 - .10 * bandas, 1 + .10 * bandas))
    f = n.m('MULTIPLY', f, n.rango(gr2, .2, .8, 1 - .06 * manchas, 1 + .06 * manchas))
    f = n.m('MULTIPLY', f, n.rango(mi, .2, .8, .96, 1.04))
    osc = n.rango(gr, .60, .80, 0, .26 * manchas, suave=True)
    f = n.m('MULTIPLY', f, n.m('SUBTRACT', 1., osc))
    f = n.m('ADD', f, n.m('MULTIPLY', ra, .38))
    col = n.v('SCALE', c0, escala=f)
    ru = n.m('ADD', rug, n.rango(nu2, .2, .8, -.07 * varia, .07 * varia))
    ru = n.m('ADD', ru, n.rango(ba, .2, .8, -.05 * varia, .05 * varia))
    ru = n.m('ADD', ru, n.m('MULTIPLY', osc, .40 * varia))
    ru = n.m('SUBTRACT', ru, n.m('MULTIPLY', ra, .10))
    if cascarilla:
        esc = n.m('MULTIPLY', n.rango(gr2, .42, .60, 0, 1, True), n.rango(nu, .30, .62, .25, 1, True))
        col = n.mezcla(n.m('MULTIPLY', esc, cascarilla), col, tuple(x * .40 for x in c0))
        ru = n.m('ADD', ru, n.m('MULTIPLY', esc, .12 * cascarilla))
    if termico:
        ft, ct, rt = termico(n, n.coord('Object', azar=False), n.uv(False))
        col = n.mezcla(ft, col, ct)
        if rt is not None:
            ru = n.mezclaf(ft, ru, rt)
    alto = n.m('MULTIPLY', mi, .0013 * grano)
    alto = n.m('ADD', alto, n.m('MULTIPLY', ba, .0022 * grano))
    alto = n.m('ADD', alto, n.m('MULTIPLY', gr2, .0048 * manchas))
    alto = n.m('SUBTRACT', alto, n.m('MULTIPLY', ra, .0011))
    if onda:
        alto = n.m('ADD', alto, n.m('MULTIPLY', n.ruido(n.uv(), .085, 0., .5, dim='2D'), .045 * onda))
    n.pon(b.inputs['Base Color'], col)
    n.pon(b.inputs['Roughness'], n.m('MAXIMUM', ru, .08))
    b.inputs['Metallic'].default_value = 1.
    _relieve(n, b, alto)
    _anisotropia(n, b, aniso)
    return m


def canto(nombre='canto', base='#b9bcc0', rug=.27, estria=1., paso=1., calor=0., grueso=0.):
    """
    Canto de corte: metal limpio con la estría cruzando el espesor (v). paso: densidad de la estría.
    grueso 0..1: mezcla la estría fina del láser con la ancha del plasma o del oxicorte.
    """
    m, n, b = material(nombre)
    uv = n.uv()
    mi, ba, _ = n.atlas('B', uv, (PER_B * 9., PER_B / paso), cruzado=True)
    nu, gr, _ = n.atlas('A', uv, 17., rot=.5)
    s_ = n.mezclaf(grueso, mi, ba)
    c0 = lin(base)
    f = n.m('MULTIPLY', n.rango(s_, .2, .8, .80, 1.12), n.rango(gr, .2, .8, .86, 1.10))
    col = n.v('SCALE', c0, escala=f)
    if calor:
        col = n.mezcla(n.rango(gr, .35, .7, 0, calor), col, (.30, .17, .07))
    n.pon(b.inputs['Base Color'], col)
    b.inputs['Metallic'].default_value = 1.
    n.pon(b.inputs['Roughness'], n.m('ADD', rug, n.rango(nu, .2, .8, -.05, .07)))
    _relieve(n, b, n.m('MULTIPLY', s_, .0042 * estria))
    return m


def herramental(nombre='herramental', base='#565b62', rug=.30, uso=1., rectif=1., aniso=.45, metal=1.):
    """Acero de herramienta pavonado o templado: rectificado fino a lo largo de u, uso leve."""
    m, n, b = material(nombre)
    uv = n.uv()
    mi, ba, ra = n.atlas('B', uv, PER_B * .8, loc=(.21, .43))
    nu, gr, _ = n.atlas('A', uv, 47., rot=.7)
    nu2, gr2, _ = n.atlas('A', uv, 13., rot=2.1, loc=(.7, .2))
    c0 = lin(base)
    f = n.m('MULTIPLY', n.rango(nu, .2, .8, .88, 1.12), n.rango(mi, .2, .8, .93, 1.07))
    f = n.m('MULTIPLY', f, n.rango(ba, .2, .8, .92, 1.08))
    col = n.v('SCALE', c0, escala=f)
    roce = n.m('MULTIPLY', n.rango(nu2, .50, .74, 0, 1, True), n.rango(ba, .35, .75, .3, 1, True))
    col = n.mezcla(n.m('MULTIPLY', n.m('MAXIMUM', n.m('MULTIPLY', roce, .3), n.m('MULTIPLY', ra, .8)), .34 * uso), col, lin('#9b9fa4'))
    n.pon(b.inputs['Base Color'], col)
    b.inputs['Metallic'].default_value = metal
    ru = n.m('ADD', rug, n.rango(nu2, .2, .8, -.035, .035))
    ru = n.m('ADD', ru, n.rango(gr, .56, .78, 0, .04 * uso, True))
    n.pon(b.inputs['Roughness'], ru)
    alto = n.m('ADD', n.m('MULTIPLY', mi, .0013 * rectif), n.m('MULTIPLY', gr2, .0036 * uso))
    alto = n.m('SUBTRACT', alto, n.m('MULTIPLY', ra, .0010 * uso))
    _relieve(n, b, alto)
    _anisotropia(n, b, aniso)
    return m


def filo(nombre='filo', base='#a5a9ae', rug=.24, uso=1.):
    """Arista gastada: donde el pavonado se fue y quedó el acero a la vista."""
    m, n, b = material(nombre)
    nu, gr, _ = n.atlas('A', n.uv(), 11.)
    c0 = lin(base)
    n.pon(b.inputs['Base Color'], n.mezcla(n.rango(gr, .36, .62, .85 * uso, .05), c0, tuple(x * .30 for x in c0)))
    b.inputs['Metallic'].default_value = 1.
    n.pon(b.inputs['Roughness'], n.m('ADD', rug, n.rango(nu, .2, .8, -.05, .08)))
    return m


def liso(nombre, color, rug=.4, metal=0., spec=.5, capa=0., capa_rug=.1, bump=0., bump_esc=1., var=.10, emis=None, fuerza=0.):
    """Material simple con variación leve (plástico, goma, cerámica, cobre). bump en cm; bump_esc achica el grano."""
    m, n, b = material(nombre)
    uv = n.uv()
    nu, gr, _ = n.atlas('A', uv, 19.)
    c0 = lin(color) if isinstance(color, str) else color
    n.pon(b.inputs['Base Color'], n.v('SCALE', c0, escala=n.rango(gr, .2, .8, 1 - var, 1 + var)))
    b.inputs['Metallic'].default_value = metal
    n.pon(b.inputs['Roughness'], n.m('ADD', rug, n.rango(nu, .2, .8, -.05, .05)))
    b.inputs['Specular IOR Level'].default_value = spec
    b.inputs['Coat Weight'].default_value = capa
    b.inputs['Coat Roughness'].default_value = capa_rug
    if bump:
        _, _, fi = n.atlas('A', uv, 16. / bump_esc, loc=(.3, .3))
        _relieve(n, b, n.m('MULTIPLY', fi, bump))
    if emis:
        b.inputs['Emission Color'].default_value = (*emis, 1)
        b.inputs['Emission Strength'].default_value = fuerza
    return m


def pintura_oxido(nombre='oxido', color='#b03d0c', rug=.34):
    """Pintura en polvo semimate, con la piel de naranja apenas marcada."""
    m, n, b = material(nombre)
    uv = n.uv()
    nu, gr, _ = n.atlas('A', uv, 60.)
    _, _, piel = n.atlas('A', uv, 62., loc=(.2, .7))
    n.pon(b.inputs['Base Color'], n.v('SCALE', lin(color), escala=n.rango(nu, .2, .8, .93, 1.07)))
    n.pon(b.inputs['Roughness'], n.m('ADD', rug, n.rango(gr, .2, .8, -.03, .04)))
    b.inputs['Coat Weight'].default_value = .25
    b.inputs['Coat Roughness'].default_value = .16
    _relieve(n, b, n.m('MULTIPLY', piel, .0050), True)
    return m


def emisor(nombre, color, fuerza, atributo=None, rampa=None, muestrear=False):
    """
    Material que emite. Con atributo, brillo por vértice (0..1) pasado por la rampa.
    muestrear=False: no entra al muestreo de luces (miles de chispas lo volverían ruido puro).
    """
    E.emite = True
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    n = Nodos(m.node_tree)
    for x in list(m.node_tree.nodes):
        if x.type == 'BSDF_PRINCIPLED':
            m.node_tree.nodes.remove(x)
    em = n.nodo('ShaderNodeEmission')
    if atributo:
        a = n.nodo('ShaderNodeAttribute', dict(attribute_name=atributo)).outputs['Fac']
        n.pon(em.inputs['Color'], n.rampa(a, rampa))
        n.pon(em.inputs['Strength'], n.m('MULTIPLY', n.m('POWER', a, 2.2), fuerza))
    else:
        em.inputs['Color'].default_value = (*color, 1)
        em.inputs['Strength'].default_value = fuerza
    out = [x for x in m.node_tree.nodes if x.type == 'OUTPUT_MATERIAL'][0]
    m.node_tree.links.new(em.outputs[0], out.inputs['Surface'])
    m.cycles.emission_sampling = 'AUTO' if muestrear else 'NONE'
    return m


CALOR = [(0, (.35, .02, .0)), (.25, (1., .13, .01)), (.55, (1., .38, .06)), (.8, (1., .70, .28)), (1, (1., .93, .78))]


def circulo(r, n=128, cx=0, cy=0, fase=0.):
    return [(cx + r * math.cos(fase + 2 * math.pi * i / n), cy + r * math.sin(fase + 2 * math.pi * i / n)) for i in range(n)]


def rectangulo(w, h, cx=0, cy=0):
    return [(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2), (cx + w / 2, cy + h / 2), (cx - w / 2, cy + h / 2)]


def redondear(pts, r, n=8, cerrado=True):
    """Empalma las esquinas de una poligonal. r: número o lista por vértice."""
    P = [Vector((p[0], p[1])) for p in pts]
    N = len(P)
    sal = []
    for i in range(N):
        if not cerrado and i in (0, N - 1):
            sal.append((P[i].x, P[i].y))
            continue
        ri = r[i] if isinstance(r, (list, tuple)) else r
        a, p, c = P[i - 1], P[i], P[(i + 1) % N]
        u, w = (a - p), (c - p)
        lu, lw = u.length, w.length
        if ri <= 0 or lu < 1e-9 or lw < 1e-9:
            sal.append((p.x, p.y))
            continue
        u, w = u / lu, w / lw
        ang = math.acos(max(-1, min(1, u.dot(w))))
        if ang > math.pi - 1e-3 or ang < 1e-3:
            sal.append((p.x, p.y))
            continue
        d = min(ri / math.tan(ang / 2), .49 * lu, .49 * lw)
        rr = d * math.tan(ang / 2)
        cen = p + (u + w).normalized() * (rr / math.sin(ang / 2))
        s, e = p + u * d - cen, p + w * d - cen
        a0, a1 = math.atan2(s.y, s.x), math.atan2(e.y, e.x)
        da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        for k in range(n + 1):
            t = a0 + da * k / n
            sal.append((cen.x + rr * math.cos(t), cen.y + rr * math.sin(t)))
    return sal


def rect_red(w, h, r, cx=0, cy=0, n=8):
    return redondear(rectangulo(w, h, cx, cy), r, n)


def ranura(l, a, cx=0, cy=0, ang=0., n=16):
    """Agujero colizo de largo total l y ancho a."""
    r, d = a / 2, (l - a) / 2
    p = [(d + r * math.cos(t), r * math.sin(t)) for t in [-math.pi / 2 + math.pi * i / n for i in range(n + 1)]]
    p += [(-d + r * math.cos(t), r * math.sin(t)) for t in [math.pi / 2 + math.pi * i / n for i in range(n + 1)]]
    ca, sa = math.cos(ang), math.sin(ang)
    return [(cx + x * ca - y * sa, cy + x * sa + y * ca) for x, y in p]


def perfil_chapa(camino, esp, ri, n=14, punta=.02):
    """
    Sección de una chapa plegada: camino es la línea media, ri el radio interior de cada pliegue.
    Devuelve el polígono cerrado y los puntos medios de las dos puntas (para saber qué es canto).
    """
    med = redondear(camino, ri + esp / 2, n, cerrado=False)
    P = [Vector(p) for p in med]
    izq, der = [], []
    for i, p in enumerate(P):
        a = P[max(0, i - 1)]
        c = P[min(len(P) - 1, i + 1)]
        if 0 < i < len(P) - 1:
            t = ((p - a).normalized() + (c - p).normalized()).normalized()
        else:
            t = (c - a).normalized()
        nn = Vector((-t.y, t.x))
        izq.append(p + nn * esp / 2)
        der.append(p - nn * esp / 2)
    pol = [(q.x, q.y) for q in izq] + [(q.x, q.y) for q in reversed(der)]
    k = len(izq)
    r = [0.] * len(pol)
    for i in (0, k - 1, k, 2 * k - 1):
        r[i] = punta
    return redondear(pol, r, 3), (P[0], P[-1])


def objeto(nombre, me, mats=()):
    ob = bpy.data.objects.new(nombre, me)
    if mats:
        me.materials.clear()
        for x in mats:
            me.materials.append(x)
    return enlazar(ob)


def uv_caja(me, giro=False):
    """UV en cm según hacia dónde mira cada cara. La veta (u) va por X; en las caras que miran a X, por Y."""
    nl, np_, nv = len(me.loops), len(me.polygons), len(me.vertices)
    if not np_:
        return
    vi = np.empty(nl, dtype=np.int32)
    me.loops.foreach_get('vertex_index', vi)
    co = np.empty(nv * 3, dtype=np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)[vi]
    no = np.empty(np_ * 3, dtype=np.float32)
    me.polygons.foreach_get('normal', no)
    tot = np.empty(np_, dtype=np.int32)
    me.polygons.foreach_get('loop_total', tot)
    e = np.repeat(np.argmax(np.abs(no.reshape(-1, 3)), axis=1), tot)
    u = np.where(e == 0, co[:, 1], co[:, 0])
    v = np.where(e == 2, co[:, 1], co[:, 2])
    q = np.stack([v, u] if giro else [u, v], -1)
    capa = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    capa.data.foreach_set('uv', q.astype(np.float32).ravel())


def malla(nombre, verts, caras, mats=(), indices=None, suave=35., uv=None, attr=None, uvl=None):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([tuple(v) for v in verts], [], caras)
    me.update()
    if uv is not None:
        capa = me.uv_layers.new(name='UVMap')
        idx = np.empty(len(me.loops), dtype=np.int32)
        me.loops.foreach_get('vertex_index', idx)
        capa.data.foreach_set('uv', np.asarray(uv, dtype=np.float32)[idx].ravel())
    elif uvl is not None:
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(uvl, dtype=np.float32).ravel())
    else:
        uv_caja(me)
    if attr:
        for k, vals in attr.items():
            a = me.attributes.new(k, 'FLOAT', 'POINT')
            a.data.foreach_set('value', np.asarray(vals, dtype=np.float32))
    ob = objeto(nombre, me, mats)
    if indices is not None:
        me.polygons.foreach_set('material_index', np.asarray(indices, dtype=np.int32))
    if suave:
        me.shade_smooth()
        me.set_sharp_from_angle(angle=rad(suave))
    return ob


def placa(nombre, contorno, huecos=(), esp=.3, bisel=.025, mats=(), seg=2, z0=0., puntas=None, largo_como_cara=False, suave=38., gasto=(), medio=None):
    """
    Contorno 2D con agujeros, extruido, con bisel real en todas las aristas de las dos caras.
    mats = (cara, canto, bisel). largo_como_cara: para chapas plegadas extruidas a lo largo
    (las tapas son el canto y los laterales la cara; puntas = centros de las dos puntas del perfil).
    gasto: [(x, y, radio)] zonas del perfil donde el lateral lleva el material de arista gastada.
    medio: línea media del perfil plegado, para que la estría del canto cruce siempre el espesor.
    """
    cu = bpy.data.curves.new(nombre, 'CURVE')
    cu.dimensions = '2D'
    cu.fill_mode = 'BOTH'
    for pts in [contorno, *huecos]:
        sp = cu.splines.new('POLY')
        sp.points.add(len(pts) - 1)
        co = np.zeros((len(pts), 4), dtype=np.float32)
        co[:, :2] = pts
        co[:, 3] = 1
        sp.points.foreach_set('co', co.ravel())
        sp.use_cyclic_u = True
        sp.use_smooth = True
    cu.extrude = max(0, esp / 2 - bisel)
    cu.bevel_depth = bisel
    cu.bevel_resolution = seg
    cu.offset = -bisel
    tmp = bpy.data.objects.new(nombre + '_c', cu)
    enlazar(tmp)
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    me.name = nombre
    bpy.data.objects.remove(tmp)
    bpy.data.curves.remove(cu)
    if z0 is not None:
        me.transform(Matrix.Translation((0, 0, z0 + esp / 2)))
    _uv_placa(me, [contorno, *huecos], largo_como_cara, medio)
    ob = objeto(nombre, me, mats)
    if len(mats) > 1:
        nn = np.empty(len(me.polygons) * 3, dtype=np.float32)
        me.polygons.foreach_get('normal', nn)
        nz = np.abs(nn.reshape(-1, 3)[:, 2])
        if largo_como_cara:
            cc = np.empty(len(me.polygons) * 3, dtype=np.float32)
            me.polygons.foreach_get('center', cc)
            cc = cc.reshape(-1, 3)
            idx = np.where(nz > .05, 1, 0)
            for p in (puntas or ()):
                d = np.hypot(cc[:, 0] - p[0], cc[:, 1] - p[1])
                idx[d < (largo_como_cara if largo_como_cara is not True else .1)] = 1
            if len(mats) > 2:
                idx[(nz > .05) & (nz < .98)] = 2
        else:
            idx = np.where(nz > .98, 0, 1)
            if len(mats) > 2:
                idx[(nz > .03) & (nz <= .98)] = 2
        if gasto and len(mats) > 2:
            cc = np.empty(len(me.polygons) * 3, dtype=np.float32)
            me.polygons.foreach_get('center', cc)
            cc = cc.reshape(-1, 3)
            for x, y, r in gasto:
                idx[(np.hypot(cc[:, 0] - x, cc[:, 1] - y) < r) & (nz < .98)] = 2
        me.polygons.foreach_set('material_index', idx.astype(np.int32))
    me.shade_smooth()
    me.set_sharp_from_angle(angle=rad(suave))
    return ob


def _recorrido(contornos, cerrado=True):
    """Árbol de puntos con su distancia recorrida, para medir el largo sobre un contorno."""
    from mathutils.kdtree import KDTree
    P, S, T = [], [], []
    for pts in contornos:
        a = np.asarray(pts, dtype=np.float64)
        if cerrado:
            a = np.vstack([a, a[:1]])
        d = np.hypot(*(np.diff(a, axis=0).T))
        ac = np.concatenate([[0], np.cumsum(d)])
        tot = ac[-1]
        k = max(len(a), min(6000, int(tot / .12)))
        t = np.linspace(0, tot, k, endpoint=not cerrado)
        P.append(np.stack([np.interp(t, ac, a[:, 0]), np.interp(t, ac, a[:, 1])], -1))
        S.append(t)
        T.append(np.full(k, tot))
    P, S, T = np.vstack(P), np.concatenate(S), np.concatenate(T)
    kd = KDTree(len(P))
    for i, (x, y) in enumerate(P):
        kd.insert((x, y, 0), i)
    kd.balance()
    return kd, P, S, T


def _uv_placa(me, contornos, plegada, medio):
    nl, npo, nv = len(me.loops), len(me.polygons), len(me.vertices)
    vi = np.empty(nl, dtype=np.int32)
    me.loops.foreach_get('vertex_index', vi)
    co = np.empty(nv * 3, dtype=np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    no = np.empty(npo * 3, dtype=np.float32)
    me.polygons.foreach_get('normal', no)
    tot = np.empty(npo, dtype=np.int32)
    me.polygons.foreach_get('loop_total', tot)
    tapa = np.repeat(np.abs(no.reshape(-1, 3)[:, 2]) > .98, tot)
    cara = np.repeat(np.arange(npo), tot)
    lat = np.unique(vi[~tapa])
    kd, _, S, T = _recorrido(contornos)
    s_v, t_v = np.zeros(nv), np.ones(nv)
    for i in lat:
        _, j, _ = kd.find((co[i, 0], co[i, 1], 0))
        s_v[i], t_v[i] = S[j], T[j]
    s_l, t_l = s_v[vi], t_v[vi]
    # la cara que cierra el contorno no puede volver de golpe a cero: ahí se vería una costura
    mx = np.full(npo, -1e9)
    np.maximum.at(mx, cara, np.where(tapa, -1e9, s_l))
    s_l = np.where((~tapa) & (mx[cara] - s_l > t_l * .5), s_l + t_l, s_l)
    xy, z = co[vi][:, :2], co[vi][:, 2]
    if medio is not None:
        kdm, Pm, Sm, _ = _recorrido([medio], False)
        a = np.zeros((nv, 2))
        for i in np.unique(vi[tapa]):
            _, j, d = kdm.find((co[i, 0], co[i, 1], 0))
            j2 = min(j + 1, len(Pm) - 1)
            tx, ty = Pm[j2] - Pm[j2 - 1]
            sg = 1 if tx * (co[i, 1] - Pm[j][1]) - ty * (co[i, 0] - Pm[j][0]) > 0 else -1
            a[i] = Sm[j], sg * d
        xy = a[vi]
    if plegada:
        q = np.where(tapa[:, None], xy, np.stack([z, s_l], -1))
    else:
        q = np.where(tapa[:, None], xy, np.stack([s_l, z], -1))
    # la conversión de curva a malla ya deja una capa 'UVMap' con sus propias UV: hay que pisarla, no sumar otra
    capa = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    capa.data.foreach_set('uv', q.astype(np.float32).ravel())


def chapa_plegada(nombre, camino, largo, esp=.3, ri=.3, mats=(), bisel=.02, n=14, suave=38.):
    """Chapa plegada sin agujeros. Queda con el perfil en XY local y el largo en Z local, centrado."""
    pol, puntas = perfil_chapa(camino, esp, ri, n)
    return placa(nombre, pol, (), largo, bisel, mats, seg=2, z0=-largo / 2, puntas=puntas, largo_como_cara=esp * .56, suave=suave,
                 medio=redondear(camino, ri + esp / 2, n, cerrado=False))


PERFIL_A_X = Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # perfil XY -> YZ, largo -> X


def poner(ob, loc=(0, 0, 0), rot=(0, 0, 0), base=None):
    """Ubica el objeto. rot en grados XYZ; base: matriz previa (por ejemplo PERFIL_A_X)."""
    m = Matrix.Translation(loc) @ Matrix.Rotation(rad(rot[2]), 4, 'Z') @ Matrix.Rotation(rad(rot[1]), 4, 'Y') @ Matrix.Rotation(rad(rot[0]), 4, 'X')
    ob.matrix_world = m @ base if base is not None else m
    return ob


def copia(ob, loc=(0, 0, 0), rot=(0, 0, 0), base=None):
    return poner(enlazar(bpy.data.objects.new(ob.name + '_i', ob.data)), loc, rot, base)


def vertices(ob):
    """Coordenadas locales de la malla con los modificadores aplicados."""
    bpy.context.view_layer.update()
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = ev.to_mesh()
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get('co', co)
    ev.to_mesh_clear()
    return co.reshape(-1, 3)


def asentar(ob, piso, aire=.004):
    """Apoya la pieza: la mueve en z hasta que su vértice más bajo quede sobre el piso. Devuelve cuánto la movió."""
    co = vertices(ob)
    m = np.array(ob.matrix_world)
    d = piso + aire - float((co @ m[2, :3]).min() + m[2, 3])
    ob.matrix_world = Matrix.Translation((0, 0, d)) @ ob.matrix_world
    return d


def caja(nombre, dim, loc=(0, 0, 0), rot=(0, 0, 0), bisel=.08, mats=(), seg=3):
    """Bloque con las 12 aristas biseladas; el bisel lleva el segundo material (arista gastada)."""
    x, y, z = (d / 2 for d in dim)
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    c = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    ob = malla(nombre, v, c, mats, suave=None)
    biselar(ob, bisel, seg, 1 if len(mats) > 1 else -1)
    return poner(ob, loc, rot)


def biselar(ob, ancho, seg=3, mat=-1, angulo=32.):
    md = ob.modifiers.new('bisel', 'BEVEL')
    md.width = ancho
    md.segments = seg
    md.limit_method = 'ANGLE'
    md.angle_limit = rad(angulo)
    md.harden_normals = True
    md.material = mat
    ob.data.shade_smooth()
    return ob


def aplicar(ob):
    """Hornea los modificadores en la malla."""
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    ob.modifiers.clear()
    ob.data = me
    return ob


def restar(ob, cortadores, borrar=True):
    """Booleana exacta de ob menos cada cortador."""
    for c in cortadores:
        md = ob.modifiers.new('corte', 'BOOLEAN')
        md.operation = 'DIFFERENCE'
        md.solver = 'EXACT'
        md.object = c
    aplicar(ob)
    if borrar:
        for c in cortadores:
            bpy.data.objects.remove(c)
    return ob


def torno(nombre, perfil, seg=160, mats=(), redondeo=.03, n=4, indices=None, suave=32., cerrado=False):
    """
    Sólido de revolución alrededor de Z. perfil: [(r, z)] con r >= 0.
    indices: material por tramo del perfil original (el empalme toma el del bisel si hay uno más).
    """
    P = redondear(perfil, redondeo, n, cerrado=cerrado) if redondeo else list(perfil)
    verts, caras, idx, uvl, filas, S = [], [], [], [], [], []
    rmax = max(p[0] for p in P)
    # la vuelta entera entra un número justo de veces en el atlas; la costura queda atrás, hacia +Y
    vuelta = max(1, round(2 * math.pi * rmax / PER_B)) * PER_B
    s = 0
    ant = None
    for r, z in P:
        if ant:
            s += math.hypot(r - ant[0], z - ant[1])
        ant = (r, z)
        S.append(s)
        if r < 1e-6:
            filas.append([len(verts)] * seg)
            verts.append((0, 0, z))
        else:
            f = []
            for i in range(seg):
                a = math.pi / 2 + 2 * math.pi * i / seg
                f.append(len(verts))
                verts.append((r * math.cos(a), r * math.sin(a), z))
            filas.append(f)
    M = len(filas)
    for j in range(M if cerrado else M - 1):
        j2 = (j + 1) % M
        A, B = filas[j], filas[j2]
        pa, pb = P[j], P[j2]
        sa, sb = S[j], S[j2] if j2 else S[j] + math.hypot(pb[0] - pa[0], pb[1] - pa[1])
        mi = indices((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, abs(pb[0] - pa[0]), abs(pb[1] - pa[1])) if indices else 0
        for i in range(seg):
            k = (i + 1) % seg
            u0, u1 = vuelta * i / seg, vuelta * (i + 1) / seg
            if A[i] == A[k]:
                caras.append((A[i], B[k], B[i]))
                uvl += [((u0 + u1) / 2, sa), (u1, sb), (u0, sb)]
            elif B[i] == B[k]:
                caras.append((A[i], A[k], B[i]))
                uvl += [(u0, sa), (u1, sa), ((u0 + u1) / 2, sb)]
            else:
                caras.append((A[i], A[k], B[k], B[i]))
                uvl += [(u0, sa), (u1, sa), (u1, sb), (u0, sb)]
            idx.append(mi)
    return malla(nombre, verts, caras, mats, idx, suave, uvl=uvl)


def marcos(camino, arriba=(0, 0, 1)):
    """Tangente, lateral y normal en cada punto de un camino 3D (lateral estable respecto de 'arriba')."""
    C = [Vector(p) for p in camino]
    sal = []
    up = Vector(arriba)
    for i, p in enumerate(C):
        a, c = C[max(0, i - 1)], C[min(len(C) - 1, i + 1)]
        t = (c - a).normalized()
        lat = t.cross(up)
        lat = lat.normalized() if lat.length > 1e-6 else Vector((1, 0, 0))
        sal.append((p, t, lat, lat.cross(t).normalized()))
    return sal


def barrer(nombre, seccion, camino, arriba=(0, 0, 1), mats=(), bisel=.03, indices=None, suave=35., escala=None):
    """
    Barre una sección cerrada (lateral, normal) por un camino 3D, con tapas y arista biselada.
    UV en cm: u a lo largo del camino, v por el perímetro.
    """
    F = marcos(camino, arriba)
    S = [Vector(p) for p in seccion]
    k = len(S)
    # contracción de la sección para el bisel de las puntas
    N = []
    for i in range(k):
        t = ((S[i] - S[i - 1]).normalized() + (S[(i + 1) % k] - S[i]).normalized())
        t = t.normalized() if t.length > 1e-9 else Vector((1, 0))
        N.append(Vector((t.y, -t.x)))
    if sum((S[i].x * S[(i + 1) % k].y - S[(i + 1) % k].x * S[i].y) for i in range(k)) < 0:
        N = [-q for q in N]
    per = [0]
    for i in range(k):
        per.append(per[-1] + (S[(i + 1) % k] - S[i]).length)
    est = []
    m = 3
    if bisel:
        for j in range(m + 1):
            a = j / m * math.pi / 2
            est.append((0, bisel * (1 - math.sin(a)), -bisel * math.cos(a) + bisel))
        est = [(0, b, d) for (_, b, d) in est]
    largo = [0]
    for i in range(1, len(F)):
        largo.append(largo[-1] + (F[i][0] - F[i - 1][0]).length)
    filas = []
    if bisel:
        for (_, enc, d) in est:
            filas.append((0, enc, d))
        ini = [i for i in range(1, len(F) - 1) if bisel * 1.2 < largo[i] < largo[-1] - bisel * 1.2]
        filas += [(i, 0, 0) for i in ini]
        for (_, enc, d) in reversed(est):
            filas.append((len(F) - 1, enc, -d))
    else:
        filas = [(i, 0, 0) for i in range(len(F))]
    verts, caras, idx, uv, uvl = [], [], [], [], []
    for (i, enc, d) in filas:
        p, t, lat, nor = F[i]
        e = escala(largo[i] / largo[-1]) if escala else 1.
        for j in range(k):
            q = (S[j] - N[j] * enc) * e
            verts.append(p + t * d + lat * q.x + nor * q.y)
        uv.append(largo[i] + d)
    nb = len(est)
    for a in range(len(filas) - 1):
        for j in range(k):
            jj = (j + 1) % k
            caras.append((a * k + j, (a + 1) * k + j, (a + 1) * k + jj, a * k + jj))
            uvl += [(uv[a], per[j]), (uv[a + 1], per[j]), (uv[a + 1], per[j + 1]), (uv[a], per[j + 1])]
            if indices:
                idx.append(indices(j, a < nb - 1 or a >= len(filas) - nb))
            else:
                idx.append(0)
    caras.append(tuple(range(k)))
    uvl += [(S[j].x, S[j].y) for j in range(k)]
    idx.append(indices(-1, True) if indices else 0)
    caras.append(tuple(range((len(filas) - 1) * k, len(filas) * k))[::-1])
    uvl += [(S[j].x, S[j].y) for j in reversed(range(k))]
    idx.append(indices(-1, True) if indices else 0)
    return malla(nombre, verts, caras, mats, idx, suave, uvl=uvl)


def tubo(nombre, camino, re, ri, arriba=(0, 0, 1), mats=(), bisel=.03, seg=96, suave=35.):
    """Caño hueco barrido por un camino. mats = (afuera, corte)."""
    F = marcos(camino, arriba)
    largo = [0]
    for i in range(1, len(F)):
        largo.append(largo[-1] + (F[i][0] - F[i - 1][0]).length)
    est = []
    b = min(bisel, (re - ri) * .35)
    n = len(F)
    est.append((0, ri + b, 0, 1))
    est.append((0, re - b, 0, 1))
    est.append((0, re - b * .3, b * .3, 1))
    est.append((0, re, b, 0))
    for i in range(1, n - 1):
        if b * 1.2 < largo[i] < largo[-1] - b * 1.2:
            est.append((i, re, 0, 0))
    est.append((n - 1, re, -b, 1))
    est.append((n - 1, re - b * .3, -b * .3, 1))
    est.append((n - 1, re - b, 0, 1))
    est.append((n - 1, ri + b, 0, 1))
    est.append((n - 1, ri + b * .3, -b * .3, 1))
    est.append((n - 1, ri, -b, 0))
    for i in range(n - 2, 0, -1):
        if b * 1.2 < largo[i] < largo[-1] - b * 1.2:
            est.append((i, ri, 0, 0))
    est.append((0, ri, b, 1))
    est.append((0, ri + b * .3, b * .3, 1))
    verts, caras, idx, uv, uvl = [], [], [], [], []
    for (i, r, d, _) in est:
        p, t, lat, nor = F[i]
        for j in range(seg):
            a = -math.pi / 2 + 2 * math.pi * j / seg
            verts.append(p + t * d + (lat * math.cos(a) + nor * math.sin(a)) * r)
        uv.append(largo[i] + d)
    K = len(est)
    vuelta = 2 * math.pi * re
    for e in range(K):
        f = (e + 1) % K
        for j in range(seg):
            jj = (j + 1) % seg
            caras.append((e * seg + j, f * seg + j, f * seg + jj, e * seg + jj))
            v0, v1 = vuelta * j / seg, vuelta * (j + 1) / seg
            if est[e][3] and est[f][3]:
                ue, uf = est[e][1], est[f][1]
                uvl += [(v0, ue), (v0, uf), (v1, uf), (v1, ue)]
            else:
                uvl += [(uv[e], v0), (uv[f], v0), (uv[f], v1), (uv[e], v1)]
            idx.append(min(est[e][3], max(0, len(mats) - 1)))
    return malla(nombre, verts, caras, mats, idx, suave, uvl=uvl)


def recta(a, b, n=2):
    a, b = Vector(a), Vector(b)
    return [a.lerp(b, i / (n - 1)) for i in range(n)]


def allen(nombre, d=1.0, alto=None, mats=(), hueco=None):
    """Tornillo cilíndrico con hexágono interior; la cabeza apoya en z=0 local."""
    r = d * .75
    alto = alto or d * .95
    dientes = 64
    cont = []
    for i in range(dientes * 4):
        a = 2 * math.pi * i / (dientes * 4)
        cont.append(((r + .012 * d * (1 if i % 4 < 2 else -1)) * math.cos(a), (r + .012 * d * (1 if i % 4 < 2 else -1)) * math.sin(a)))
    hexa = redondear(circulo((hueco or d * .46), 6), .02 * d, 3)
    ob = placa(nombre, cont, [hexa], alto, .05 * d, mats[:1], seg=2)
    fondo = placa(nombre + '_f', circulo(d * .6, 24), (), .1 * d, .01, mats[-1:], seg=1, z0=alto * .35)
    fondo.parent = ob
    return ob


def copia_con_hijos(ob, loc=(0, 0, 0), rot=(0, 0, 0)):
    c = copia(ob, loc, rot)
    for h in ob.children:
        k = enlazar(bpy.data.objects.new(h.name + '_i', h.data))
        k.parent = c
        k.matrix_parent_inverse = Matrix.Identity(4)
        k.matrix_local = h.matrix_local.copy()
    return c


def cordon(nombre, esquina, largo, cateto, mats, paso=.28, n_por=14, nv=24, cerrado=False, fin=(True, True), semilla=3, atributo=None, panza=.16, relieve=.10):
    """
    Cordón de soldadura en escamas sobre un rincón. esquina(s) -> (punto, d1, d2): d1 y d2 son los
    rumbos por los que cada chapa se aleja del rincón. Cada escama es un arco que se atrasa en los bordes.
    """
    R = random.Random(semilla)
    k = max(3, round(largo / paso))
    nu = k * n_por
    ga = [R.gauss(0, .035) for _ in range(k + 2)]
    co = [R.gauss(0, .06) for _ in range(k + 2)]
    V, F, A = [], [], []
    filas = nu if cerrado else nu + 1
    for i in range(filas):
        s = largo * i / nu
        P, d1, d2 = esquina(s)
        m = (d1 + d2).normalized()
        tapa = 1.
        if not cerrado:
            if fin[0]:
                tapa = min(tapa, (max(0., s) / (cateto * .7)) ** .5)
            if fin[1]:
                tapa = min(tapa, (max(0., largo - s) / (cateto * .7)) ** .5)
        for j in range(nv + 1):
            w = -1 + 2 * j / nv
            u = i / n_por - .85 * (cateto / paso) * .55 * w * w
            e = int(math.floor(u))
            fr = u - e + co[e % k]
            onda = max(0., 1 - abs(fr - .30) / .74) ** .75
            pan = max(0., math.cos(w * math.pi / 2)) ** .75
            cat = cateto * (1 + ga[e % k]) * (.04 + .96 * tapa)
            q = (w + 1) / 2
            alt = (panza + relieve * onda) * cateto * pan * tapa
            V.append(P + d1 * (cat * (1 - q)) + d2 * (cat * q) + m * (alt + .003))
            A.append(atributo(s) if atributo else 0.)
    for i in range(nu if cerrado else nu):
        i2 = (i + 1) % nu if cerrado else i + 1
        for j in range(nv):
            a, b = i * (nv + 1) + j, i2 * (nv + 1) + j
            F.append((a, b, b + 1, a + 1))
    return malla(nombre, V, F, mats, suave=62, attr={'calor': A} if atributo else None)


def material_cordon(nombre='cordon', color_ramp=None, rug=(.20, .34), calor=0.):
    """Metal de aporte: más brillante que la chapa, con tornasol leve. calor>0 lee el atributo 'calor'."""
    m, n, b = material(nombre)
    vec = n.coord('Object', azar=False)
    g = n.ruido(vec, 1.7, 3, .62)
    r = color_ramp or [(0, (.20, .20, .215)), (.38, (.33, .335, .35)), (.60, (.40, .36, .30)), (.80, (.24, .25, .36)), (1, (.42, .43, .45))]
    n.pon(b.inputs['Base Color'], n.rampa(n.rango(g, .28, .72, 0, 1), r))
    n.pon(b.inputs['Metallic'], 1.)
    n.pon(b.inputs['Roughness'], n.rango(g, .3, .7, *rug))
    _relieve(n, b, n.m('MULTIPLY', n.ruido(vec, 14, 2, .6), .005))
    if calor:
        a = n.nodo('ShaderNodeAttribute', dict(attribute_name='calor')).outputs['Fac']
        n.pon(b.inputs['Emission Color'], n.rampa(a, [(0, (.2, .0, .0)), (.35, (.8, .04, .0)), (.7, (1, .22, .02)), (1, (1, .62, .20))]))
        n.pon(b.inputs['Emission Strength'], n.m('MULTIPLY', n.m('POWER', a, 3.4), calor))
        m.cycles.emission_sampling = 'NONE'
    return m


def sinfin(az=0., z=0., fondo=150., radio=90., ancho=1400., color='#1a1b1e', rug=.46, frente=500., textura=1., alto=12.):
    """Piso y pared en una sola curva, perpendicular al rumbo de la cámara (az en grados)."""
    m, n, b = material('sinfin')
    g, _, _ = n.atlas('A', n.uv(False), 310.)
    _, _, f = n.atlas('A', n.uv(False), 24.)
    n.pon(b.inputs['Base Color'], n.v('SCALE', lin(color), escala=n.rango(g, .2, .8, 1 - .12 * textura, 1 + .12 * textura)))
    n.pon(b.inputs['Roughness'], n.m('ADD', rug, n.rango(g, .2, .8, -.05, .05)))
    b.inputs['Specular IOR Level'].default_value = .38
    _relieve(n, b, n.m('MULTIPLY', f, .004 * textura))
    per = [(-frente, 0.)]
    per += [(fondo - radio, 0.)]
    for i in range(1, 49):
        a = i / 48 * math.pi / 2
        per.append((fondo - radio + radio * math.sin(a), radio - radio * math.cos(a)))
    # la pared termina apenas pasa la curva: más alta taparía el entorno que se refleja en el metal
    per.append((fondo, radio + alto))
    v, c = [], []
    for (y, h) in per:
        v += [(-ancho / 2, y, h), (ancho / 2, y, h)]
    for i in range(len(per) - 1):
        c.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    ob = malla('sinfin', v, c, (m,), suave=60.)
    return poner(ob, (0, 0, z), (0, 0, az))


def direccion(az, el):
    """Vector unitario desde el sujeto hacia afuera: az 0 = frente (-Y), positivo a la derecha (+X)."""
    a, e = rad(az), rad(el)
    return Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))


def mirar(de, a):
    return (Vector(a) - Vector(de)).to_track_quat('-Z', 'Y').to_matrix().to_4x4()


def luz(nombre, objetivo, az, el, dist, ancho, alto, L, color=(1, 1, 1), borde=.0, giro=0., apertura=None, brillo=True, difusa=True):
    """
    Caja de luz. L es radiancia (no depende del tamaño ni de la distancia, sólo cuánto cielo ocupa).
    borde 0..1: cuánto cae la luz hacia los bordes, como la tela de un softbox real.
    """
    ld = bpy.data.lights.new(nombre, 'AREA')
    ld.shape = 'RECTANGLE'
    ld.size, ld.size_y = ancho, alto
    ld.color = color
    ld.energy = L * ancho * alto * 4
    if apertura:
        ld.spread = rad(apertura)
    if borde:
        ld.use_nodes = True
        n = Nodos(ld.node_tree)
        em = [x for x in ld.node_tree.nodes if x.type == 'EMISSION'][0]
        g = n.nodo('ShaderNodeNewGeometry').outputs['Parametric']
        s = n.separar(g)
        fx = n.m('SUBTRACT', 1., n.m('POWER', n.m('ABSOLUTE', n.m('MULTIPLY_ADD', s[0], 2., -1.)), 2.2))
        fy = n.m('SUBTRACT', 1., n.m('POWER', n.m('ABSOLUTE', n.m('MULTIPLY_ADD', s[1], 2., -1.)), 2.2))
        f = n.m('MULTIPLY', fx, fy, clamp=True)
        n.pon(em.inputs['Strength'], n.mezclaf(borde, 1., f))
    ob = bpy.data.objects.new(nombre, ld)
    enlazar(ob)
    p = Vector(objetivo) + direccion(az, el) * dist
    ob.matrix_world = Matrix.Translation(p) @ mirar(p, objetivo) @ Matrix.Rotation(rad(giro), 4, 'Z')
    ob.visible_camera = False
    ob.visible_glossy = brillo
    ob.visible_diffuse = difusa
    return ob


def punto(nombre, loc, pot, color, radio=.3, brillo=True):
    """Luz puntual de proceso (arco, láser). pot relativa: irradiancia a 10 cm."""
    ld = bpy.data.lights.new(nombre, 'POINT')
    ld.energy = pot * 100 * 4 * math.pi
    ld.color = color
    ld.shadow_soft_size = radio
    ob = bpy.data.objects.new(nombre, ld)
    enlazar(ob)
    ob.location = loc
    ob.visible_camera = False
    ob.visible_glossy = brillo
    return ob


def mundo(base=.03, paneles=()):
    """
    Entorno de estudio. En metal lo que se ve es lo que se refleja: cada panel es una tela suave en una
    dirección (az, el, cierre, L, color); cierre alto = panel chico. La cámara nunca ve este fondo
    directo, sólo reflejado, porque atrás está el sinfín.
    """
    w = bpy.data.worlds.new('mundo')
    w.use_nodes = True
    n = Nodos(w.node_tree)
    bg = [x for x in w.node_tree.nodes if x.type == 'BACKGROUND'][0]
    d = n.nodo('ShaderNodeTexCoord').outputs['Generated']
    s = n.separar(d)
    f = n.m('MULTIPLY', n.rango(s[2], -.35, 1., .15, 1., True), base)
    tot = n.v('SCALE', (.86, .93, 1.), escala=f)
    for (az, el, k, L, col) in paneles:
        c = n.m('MAXIMUM', n.v('DOT_PRODUCT', d, tuple(direccion(az, el))), 0.)
        tot = n.v('ADD', tot, n.v('SCALE', col, escala=n.m('MULTIPLY', n.m('POWER', c, k), L)))
    n.pon(bg.inputs['Color'], tot)
    bg.inputs['Strength'].default_value = 1.
    w.cycles.sampling_method = 'MANUAL'
    w.cycles.sample_map_resolution = 512
    E.sc.world = w


FRIA, NEUTRA, TIBIA = (.91, .955, 1.), (1., .985, .96), (1., .93, .85)


def estudio(ob, az, el, s=1., principal=8., recorte=22., cielo=1., izq=1., der=1., atras=1., base=.05, pared=1.4, cenital=2.2, general=1., caras=()):
    """
    Luz común a toda la serie, siempre referida a la cámara (az, el). s: escala respecto de un cuadro de ~30 cm.
      principal: caja grande y suave, arriba a la izquierda, a 45 grados
      recorte:   tira angosta atrás a la derecha
      cenital:   tela grande arriba y atrás: la que barre las caras horizontales
      pared:     mancha de luz sobre el sinfín, atrás del sujeto y corrida a la derecha
      izq, der, atras: paneles del entorno que levantan las caras verticales y las de arriba
      caras:     [(normal, radiancia, corrimiento_az, tamaño)]. Pantalla en la dirección espejo de cada cara
                 plana, como los reflectores de mesa de una foto de producto: sin eso el metal sale negro
    """
    ob = Vector(ob)
    g = general
    lado = direccion(az + 90, 0)
    luz('principal', ob, az - 62, 45, 92 * s, 66 * s, 58 * s, principal * g, NEUTRA, borde=.7)
    luz('cenital', ob + lado * 10 * s, az + 172, max(el + 16, 38), 118 * s, 92 * s, 50 * s, cenital * g, FRIA, borde=.85)
    luz('recorte', ob, az + 128, 24, 84 * s, 7 * s, 84 * s, recorte * g, FRIA, borde=.35)
    V = direccion(az, el)
    for i, cara in enumerate(caras or ()):
        N, L, corre, tam = (tuple(cara) + (0., 1.))[:4]
        N = Vector(N).normalized()
        R = 2 * N.dot(V) * N - V
        a_, e_ = math.degrees(math.atan2(R.x, -R.y)), math.degrees(math.asin(max(-1, min(1, R.z))))
        luz(f'cara_{i}', ob, a_ + corre, e_ if e_ > 0 else e_ * .4, 84 * s, 74 * s * tam, 46 * s * tam, L * g, NEUTRA, borde=.8)
    if pared:
        p = ob - direccion(az, 0) * 125 * s + lado * 34 * s - Vector((0, 0, 18 * s))
        luz('pared', p, az + 50, 30, 115 * s, 60 * s, 60 * s, pared * g, FRIA, borde=.9, brillo=False, apertura=90)
    mundo(base * g, [
        (az - 118, 26, 5., .95 * izq * g, NEUTRA),
        (az + 168, 34, 7., .75 * atras * g, FRIA),
        (az + 62, 4, 7., .42 * der * g, FRIA),
        (az - 40, 72, 4., .30 * cielo * g, FRIA),
    ])


PISO = (.046, .049, .057)   # el negro más profundo es un grafito oscuro, nunca negro plano (valores de pantalla)
SUBE = .11   # en 4:5 el título va abajo: el sujeto sube a los dos tercios de arriba


def encuadre(formato, *a, **k):
    """Deja anotada la cámara de cada formato; la arma usar(). Mismos parámetros que camara()."""
    E.encuadres[formato] = (a, k)


def usar(formato):
    E.formato, E.ancho169 = formato, formato == '16x9'
    if E.sc.camera:
        bpy.data.objects.remove(E.sc.camera)
    a, k = E.encuadres[formato]
    if not E.ancho169:
        x, y = k.get('corr', (0., 0.))
        k = {**k, 'corr': (x, y + SUBE)}
    return camara(*a, **k)


def camara(objetivo, ancho, az=30., el=25., corr=(0., 0.), foco=None, fstop=4., lente=85., giro=0.):
    """
    85 mm a f/4 reales. ancho: cm de cuadro a la altura del objetivo.
    corr: descentramiento de lente en fracción del ancho (positivo lleva el sujeto a la derecha y arriba).
    El 4:5 es la misma cámara en vertical (24 mm de sensor de ancho).
    """
    sensor = 36. if E.ancho169 else 24.
    cd = bpy.data.cameras.new('camara')
    cd.sensor_fit = 'HORIZONTAL'
    cd.sensor_width = sensor
    cd.lens = lente
    cd.clip_start, cd.clip_end = 1., 5000.
    d = ancho * lente / sensor
    p = Vector(objetivo) + direccion(az, el) * d
    ob = bpy.data.objects.new('camara', cd)
    enlazar(ob)
    ob.matrix_world = Matrix.Translation(p) @ mirar(p, objetivo) @ Matrix.Rotation(rad(giro), 4, 'Z')
    cd.shift_x, cd.shift_y = -corr[0], -corr[1]
    cd.dof.use_dof = True
    eje = (Vector(objetivo) - p).normalized()
    cd.dof.focus_distance = (Vector(foco if foco is not None else objetivo) - p).dot(eje)
    # f/4 con 85 mm es una pupila de 21 mm; Cycles la calcula en metros y acá la unidad es el cm
    cd.dof.aperture_fstop = fstop / 100.
    cd.dof.aperture_blades = 9
    cd.dof.aperture_rotation = rad(12)
    E.sc.camera = ob
    return ob


def chispas(nombre, origen, dir0, n, vel=(300, 700), abre=22., g=981., expo=.010, vida=(.02, .14), grosor=.03,
            fuerza=60., piso=None, estalla=.18, arrastre=2.2, semilla=1, rebote=.35, color=CALOR, enfria=1.25, brillo=True):
    """
    Trazos balísticos: cada chispa es el tramo recorrido durante la exposición, más fina y más fría
    hacia la cola. Una parte revienta en la punta, como hace el acero al carbono.
    """
    R = random.Random(semilla)
    d0 = Vector(dir0).normalized()
    a = d0.orthogonal().normalized()
    b = d0.cross(a)
    V, C, B = [], [], []

    def trazo(pts, gros, brs):
        base = len(V)
        lados = 5
        F = marcos(pts, (.3, .2, .93))
        for (p, _, lat, nor), w, br in zip(F, gros, brs):
            for j in range(lados):
                an = 2 * math.pi * j / lados
                V.append(p + (lat * math.cos(an) + nor * math.sin(an)) * w)
                B.append(br)
        for i in range(len(pts) - 1):
            for j in range(lados):
                jj = (j + 1) % lados
                C.append((base + i * lados + j, base + i * lados + jj, base + (i + 1) * lados + jj, base + (i + 1) * lados + j))

    def vuelo(p, v, t0, dt, pasos):
        """Integra con arrastre y rebote; devuelve los puntos entre t0 y t0+dt."""
        q, w = Vector(p), Vector(v)
        h = .0008
        t, pts = 0, []
        cada = max(1, int(dt / h / pasos))
        k = 0
        while t < t0 + dt:
            w = w * (1 - arrastre * h) + Vector((0, 0, -g * h))
            q = q + w * h
            if piso is not None and q.z < piso and w.z < 0:
                q.z = piso + .01
                w = Vector((w.x * .7, w.y * .7, -w.z * rebote)) + Vector((R.gauss(0, 20), R.gauss(0, 20), 0))
            t += h
            if t >= t0:
                if k % cada == 0:
                    pts.append(q.copy())
                k += 1
        return pts, w

    for i in range(n):
        th = abs(R.gauss(0, abre / 2)) if abre < 90 else R.uniform(0, abre)
        ph = R.uniform(0, 2 * math.pi)
        d = (d0 * math.cos(rad(th)) + (a * math.cos(ph) + b * math.sin(ph)) * math.sin(rad(th))).normalized()
        v = R.uniform(*vel) * (1.15 - .5 * min(1, th / max(1, abre)))
        t0 = R.uniform(0, 1) ** 1.6 * R.uniform(*vida)
        ex = expo * R.uniform(.55, 1.35)
        pts, w = vuelo(origen, d * v, t0, ex, 14)
        if len(pts) < 3:
            continue
        edad = t0 / vida[1]
        br0 = max(.10, min(1., (1.08 - edad * enfria) * R.uniform(.75, 1.1)))
        k = len(pts)
        w0 = grosor * R.uniform(.55, 1.25)
        gros = [w0 * (.18 + .82 * (j / (k - 1)) ** .8) for j in range(k)]
        gros[-1] *= .45
        brs = [br0 * (.30 + .70 * (j / (k - 1)) ** 1.1) for j in range(k)]
        trazo(pts, gros, brs)
        if R.random() < estalla and edad > .15:
            for _ in range(R.randint(3, 6)):
                dd = (w.normalized() + Vector((R.gauss(0, .75), R.gauss(0, .75), R.gauss(0, .75)))).normalized()
                p2, _ = vuelo(pts[-1], dd * w.length * R.uniform(.25, .6), 0, ex * R.uniform(.25, .5), 6)
                if len(p2) > 2:
                    kk = len(p2)
                    trazo(p2, [w0 * .55 * (1 - .75 * j / (kk - 1)) for j in range(kk)], [br0 * (1 - .6 * j / (kk - 1)) for j in range(kk)])
    m = emisor(nombre, (1, .5, .1), fuerza, 'brillo', color)
    ob = malla(nombre, V, C, (m,), suave=None, attr={'brillo': B})
    ob.visible_shadow = False
    ob.visible_diffuse = False
    ob.visible_glossy = brillo
    return ob


def humo(nombre, fuente, az, el, ancho=14., alto=20., capas=4, sep=1.6, fuerza=.05, color=(.72, .82, 1.), radio=5., escala=.22,
         boca=.8, abre=.42, semilla=0., umbral=(.42, .78), ladeo=.10):
    """
    Humo en láminas translúcidas de cara a la cámara, a distintas profundidades: sólo suma la luz que
    dispersa. Se ve volumétrico y no mete ruido (un volumen real en la GPU sale carísimo y con grano).
    La luz del humo cae con la distancia a la fuente, que es lo que lo ilumina de verdad.
    """
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    for x in list(nt.nodes):
        if x.type == 'BSDF_PRINCIPLED':
            nt.nodes.remove(x)
    n = Nodos(nt)
    t = n.nodo('ShaderNodeTexCoord').outputs['Object']
    az_ = n.nodo('ShaderNodeObjectInfo').outputs['Random']
    s = n.separar(t)
    des = n.juntar(0., 0., n.m('MULTIPLY', az_, 60.))
    v = n.v('ADD', n.mapear(t, escala=(1., .42, 1.), loc=(semilla, semilla * .7, 0)), des)
    w1 = n.ruido(v, escala * .55, 3, .55)
    w2 = n.ruido(n.v('ADD', v, (17., 5., 3.)), escala * .55, 3, .55)
    tuerce = n.juntar(n.rango(w1, 0, 1, -4.2, 4.2), n.rango(w2, 0, 1, -2.4, 2.4), 0.)
    d = n.ruido(n.v('ADD', v, tuerce), escala, 6, .56)
    d = n.rango(d, umbral[0], umbral[1], 0, 1, suave=True)
    # pluma: nace angosta en la fuente, se abre y se ladea al subir
    eje = n.m('ADD', n.m('MULTIPLY', s[1], ladeo), n.m('MULTIPLY', n.rango(w1, .2, .8, -1.3, 1.3), n.rango(s[1], 0, alto * .5, 0, 1)))
    an = n.m('ADD', boca, n.m('MULTIPLY', n.m('MAXIMUM', s[1], 0.), abre))
    lado = n.rango(n.m('DIVIDE', n.m('ABSOLUTE', n.m('SUBTRACT', s[0], eje)), an), 0, 1, 1, 0, suave=True)
    vert = n.m('MULTIPLY', n.rango(s[1], -.6, .8, 0, 1, True), n.rango(s[1], alto * .30, alto * .95, 1, 0, True))
    r2 = n.m('ADD', n.m('MULTIPLY', s[0], s[0]), n.m('MULTIPLY', s[1], s[1]))
    ilum = n.m('DIVIDE', 1., n.m('ADD', 1., n.m('DIVIDE', r2, radio * radio)))
    e = n.m('MULTIPLY', n.m('MULTIPLY', d, lado), n.m('MULTIPLY', vert, ilum))
    em = n.nodo('ShaderNodeEmission', ent=dict(Color=color, Strength=n.m('MULTIPLY', e, fuerza)))
    tr = n.nodo('ShaderNodeBsdfTransparent')
    ad = n.nodo('ShaderNodeAddShader')
    nt.links.new(em.outputs[0], ad.inputs[0])
    nt.links.new(tr.outputs[0], ad.inputs[1])
    out = [x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL'][0]
    nt.links.new(ad.outputs[0], out.inputs['Surface'])
    m.cycles.emission_sampling = 'NONE'
    rumbo = direccion(az, el * .3)
    base = Matrix.Translation(Vector(fuente))
    gira = mirar((0, 0, 0), -rumbo).to_3x3().to_4x4()
    for i in range(capas):
        q = (i - (capas - 1) / 2) * sep
        ob = malla(nombre, [(-ancho / 2, -.8, 0), (ancho / 2, -.8, 0), (ancho / 2, alto, 0), (-ancho / 2, alto, 0)], [(0, 1, 2, 3)], (m,), suave=None)
        ob.matrix_world = base @ Matrix.Translation(-rumbo * q) @ gira
        ob.visible_shadow = ob.visible_diffuse = ob.visible_glossy = False


def preparar(modo, muestras=None, umbral=None, porc=None, exposicion=0., contraste='AgX - Medium High Contrast'):
    sc = E.sc
    sc.render.engine = 'CYCLES'
    cy = sc.cycles
    prefs = bpy.context.preferences.addons['cycles'].preferences
    gpu = os.environ.get('MW_DISPOSITIVO', 'gpu') == 'gpu'
    if gpu:
        prefs.compute_device_type = 'METAL'
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == 'METAL'
        cy.device = 'GPU'
    else:
        cy.device = 'CPU'
    sc.render.threads_mode = 'FIXED'
    sc.render.threads = 8
    w, h = FORMATOS[E.formato]
    sc.render.resolution_x, sc.render.resolution_y = w, h
    previa = modo != 'final'
    if porc is None:
        porc = (640 / w * 100 if E.ancho169 else 512 / w * 100) if previa else 100
    sc.render.resolution_percentage = max(1, round(porc))
    cy.samples = muestras or (48 if previa else 64)
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = umbral or (.06 if previa else .02)
    cy.adaptive_min_samples = 16 if previa else 32
    cy.use_denoising = True
    cy.denoiser = 'OPENIMAGEDENOISE'
    cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    cy.denoising_prefilter = 'FAST'
    try:
        cy.denoising_use_gpu = False
    except AttributeError:
        pass
    cy.max_bounces = 5
    cy.diffuse_bounces = 2
    cy.glossy_bounces = 4
    cy.transmission_bounces = 2
    cy.volume_bounces = 0
    cy.transparent_max_bounces = 16
    cy.sample_clamp_indirect = 5.
    cy.sample_clamp_direct = 0.
    cy.blur_glossy = .6
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.pixel_filter_type = 'BLACKMAN_HARRIS'
    cy.filter_width = 1.4
    cy.seed = 11
    sc.render.use_persistent_data = True
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = contraste
    sc.view_settings.exposure = exposicion
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.image_settings.color_depth = '8'
    sc.render.image_settings.compression = 60
    sc.render.dither_intensity = 1.
    componer()


def componer():
    """
    El resplandor sale sólo del pase de emisión: nada de lo iluminado florece, sólo lo que emite.
    """
    sc = E.sc
    if not E.emite:
        return
    vl = sc.view_layers[0]
    vl.use_pass_emit = True
    sc.use_nodes = True
    nt = sc.node_tree
    nt.nodes.clear()
    capa = nt.nodes.new('CompositorNodeRLayers')
    sal = nt.nodes.new('CompositorNodeComposite')
    img = capa.outputs['Image']
    w = sc.render.resolution_x * sc.render.resolution_percentage / 100
    for tam, peso in ((.0035, E.brillo['fino']), (.016, E.brillo['medio']), (.060, E.brillo['amplio'])):
        if not peso:
            continue
        bl = nt.nodes.new('CompositorNodeBlur')
        bl.filter_type = 'FAST_GAUSS'
        bl.size_x = bl.size_y = max(1, int(w * tam))
        nt.links.new(capa.outputs['Emit'], bl.inputs[0])
        mx = nt.nodes.new('CompositorNodeMixRGB')
        mx.blend_type = 'ADD'
        mx.inputs[0].default_value = peso
        nt.links.new(img, mx.inputs[1])
        nt.links.new(bl.outputs[0], mx.inputs[2])
        img = mx.outputs[0]
    nt.links.new(img, sal.inputs[0])


def render(ruta):
    E.sc.render.filepath = ruta
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(ruta, check_existing=False)
    px = np.empty(len(im.pixels), dtype=np.float32)
    im.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    px[:, :3] += np.array(PISO, dtype=np.float32) * (1 - px[:, :3]) ** 10
    im.pixels.foreach_set(px.ravel())
    im.save()
    bpy.data.images.remove(im)
