"""
Las 14 escenas de la web de Metalwailers. Se corre con hacer.py (el comando está en su encabezado).

Directo, una sola escena:
  /Applications/Blender.app/Contents/MacOS/Blender -b -P escenas.py -- <slug> <4x5,16x9> <previa|final> <carpeta o salida.png>
"""
import math
import os
import random
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import comun as c  # noqa: E402
from comun import rad  # noqa: E402


def plegado():
    ac = c.acero('chapa', rug=.36, claro=1.55)
    ct = c.canto('chapa_canto', estria=.5)
    fl = c.filo('filo')
    hta = c.herramental('hta', base='#565b62', rug=.27)
    osc = c.herramental('osc', base='#3d4147', rug=.36)
    neg = c.liso('negro', '#101113', .42, metal=.6)

    # la chapa: 4 mm, tangente a los hombros redondeados de una V de 30 mm, radio interior 4,5
    esp, ri, w, rh = .4, .45, 1.5, .2
    k = w + 1.435 * rh - rh * math.sqrt(2)
    vz = -k + esp / 2 * math.sqrt(2)
    L = 9.2 / math.sqrt(2)
    xa, xb = -17., 12.4
    ob = c.chapa_plegada('chapa', [(-L, vz + L), (0, vz), (L, vz + L)], xb - xa, esp, ri, (ac, ct), .022, n=28)
    c.poner(ob, ((xa + xb) / 2, 0, 0), base=c.PERFIL_A_X)

    def tramo(nombre, perfil, x0, x1, mats, bis=.045, gasto=()):
        o = c.placa(nombre, perfil, (), x1 - x0, bis, (mats[0], mats[0], mats[1]), seg=2, z0=-(x1 - x0) / 2, gasto=gasto)
        return c.poner(o, ((x0 + x1) / 2, 0, 0), base=c.PERFIL_A_X)

    zt = -k + (ri + esp) * math.sqrt(2) - ri
    pz = [(0, 0), (.66, .71), (.66, 3.3), (1.32, 4.7), (1.32, 8.6), (.68, 8.9), (.68, 11.), (-.68, 11.), (-.68, 8.9), (-1.32, 8.6), (-1.32, 4.7), (-.66, 3.3), (-.66, .71)]
    pz = c.redondear([(y, z + zt) for y, z in pz], [.16, .14, .5, .5, .09, .09, .05, .05, .09, .09, .5, .5, .14], 8)
    dv = (w - .16) / math.tan(rad(43))
    dado = [(-3, -6.2), (-3, 0), (-w, 0), (-.16, -dv), (-.16, -dv - .45), (.16, -dv - .45), (.16, -dv), (w, 0), (3, 0), (3, -6.2), (1.1, -6.2), (1.1, -7.4), (-1.1, -7.4), (-1.1, -6.2)]
    dado = c.redondear(dado, [.09, .09, .20, .05, .03, .03, .05, .20, .09, .09, .05, .05, .05, .05], 8)
    x = 9.6
    for l in (10, 10, 10, 10):
        tramo('punzon', pz, x - l + .012, x - .012, (hta, fl), gasto=[(0, zt + .1, .22), (.66, zt + .71, .10), (-.66, zt + .71, .10), (1.32, zt + 8.6, .09), (-1.32, zt + 8.6, .09)])
        tramo('matriz', dado, x - l + .012, x - .012, (hta, fl), gasto=[(w + .06, -.06, .26), (-w - .06, -.06, .26), (3, 0, .1), (-3, 0, .1)])
        x -= l

    c.caja('porta_atras', (70, 3.4, 7.2), (x + 25.6, 2.45, 12.0), bisel=.10, mats=(osc, fl))
    c.caja('porta_brida', (13.4, 1.9, 4.6), (2.2, -1.75, 11.1), bisel=.10, mats=(osc, fl))
    c.caja('porta_brida', (13.4, 1.9, 4.6), (-12.2, -1.75, 11.1), bisel=.10, mats=(osc, fl))
    c.caja('porta_brida', (13.4, 1.9, 4.6), (-26.6, -1.75, 11.1), bisel=.10, mats=(osc, fl))
    c.caja('ariete', (74, 7.4, 12), (x + 26.2, .4, 21.7), bisel=.14, mats=(osc, fl))
    al = c.allen('allen', 1.0, mats=(neg, neg))
    al.hide_render = True
    for h in al.children:
        h.hide_render = True
    for bx in (2.2, -12.2, -26.6):
        for dx in (-4.4, 0, 4.4):
            t = c.copia_con_hijos(al, (bx + dx, -2.7, 11.4), (90, 0, 0))
            t.hide_render = False
            for h in t.children:
                h.hide_render = False
    c.caja('riel', (72, 9.2, 5.6), (x + 25.4, 0, -10.1), bisel=.12, mats=(osc, fl))
    for bx in range(7):
        t = c.copia_con_hijos(al, (5.6 - bx * 7.2, -4.6, -9.4), (90, 0, 0))
        t.hide_render = False
        for h in t.children:
            h.hide_render = False
    c.caja('bancada', (90, 14, 20), (x + 25.4, 0, -22.9), bisel=.16, mats=(osc, fl))

    az, el = 70, 17
    foco = (xb, .8, 0)
    c.encuadre('16x9', (8.0, 0, 1.6), 33, az, el, corr=(.155, .0), foco=foco)
    c.encuadre('4x5', (8.0, 0, 1.4), 20.5, az, el, corr=(0, .0), foco=foco)
    c.sinfin(az, z=-34, fondo=150, radio=60)
    c.estudio((8, 0, 1), az, el, 1., general=1.95, pared=1.35, recorte=26., caras=[((1, 0, 0), 1.25), ((0, -1, 0), .30, 24), ((0, -1, 1), 5.0, 9, .62)])
    return dict(exposicion=0.)


def corte_laser():
    e = c.E
    R = random.Random(4)
    esp = .3
    ac = c.acero('chapa', rug=.34, claro=1.7, manchas=.55)
    ct = c.canto('chapa_canto', paso=1.3)
    fl = c.filo('filo', base='#c6c9cd', rug=.2)

    W, H = 15.5, 11.5
    ext = c.redondear([(-W / 2, -H / 2), (W / 2 - 4.2, -H / 2), (W / 2, -H / 2 + 4.2), (W / 2, H / 2), (-W / 2, H / 2)], [1.6, 1.4, 1.4, 1.6, 1.6], 14)

    def interiores(cx=0, cy=0):
        h = [c.circulo(2.35, 160, cx - .6, cy + .3)]
        for x, y in ((-5.9, -3.9), (-5.9, 3.9), (5.9, 3.9)):
            h.append(c.circulo(.62, 72, cx + x, cy + y))
        h.append(c.ranura(4.2, 1.05, cx + 5.1, cy + .1, rad(90)))
        h.append(c.ranura(3.4, 1.05, cx - 5.6, cy, rad(90)))
        return h

    # recorrido: arranca atrás, baja por la derecha y viene por el borde de adelante hacia la izquierda.
    # Así lo ya cortado y lo que falta quedan a los dos lados de la boquilla y dentro del plano de foco.
    P = [Vector(p) for p in ext][::-1]
    N = len(P)
    i0 = min(range(N), key=lambda i: (P[i] - Vector((-W / 2 + 1.9, H / 2))).length)
    fino = []
    for i in range(N):
        a, b = P[(i0 + i) % N], P[(i0 + i + 1) % N]
        m = max(1, int((b - a).length / .12))
        for q in range(m):
            fino.append(a.lerp(b, q / m))
    fino.append(fino[0].copy())
    corte = min(range(len(fino)), key=lambda i: (fino[i] - Vector((-1.9, -H / 2))).length)
    camino = fino[:corte + 1]
    resto = fino[corte:]
    ini = camino[0]
    # entrada: perforación afuera de la pieza y rampa hasta el contorno
    entrada = [ini + Vector((-.9, .9)) * (1 - j / 8) for j in range(8)]
    camino = entrada + camino
    kerf = .042

    def cinta2d(cam, w, redondo=True):
        iz, de = [], []
        for i, p in enumerate(cam):
            a, b = cam[max(0, i - 1)], cam[min(len(cam) - 1, i + 1)]
            t = (b - a).normalized()
            n = Vector((-t.y, t.x))
            iz.append(p + n * w)
            de.append(p - n * w)
        fin = []
        if redondo:
            t = (cam[-1] - cam[-2]).normalized()
            n = Vector((-t.y, t.x))
            fin = [cam[-1] + (n * math.cos(a) + t * math.sin(a)) * w for a in [math.pi * j / 8 for j in range(1, 8)]]
        return [(q.x, q.y) for q in iz + fin + de[::-1]]

    giro = 0.
    cx, cy = 0., 0.
    huecos = [cinta2d(camino, kerf)]
    huecos += interiores()

    def mover(p, dx, dy):
        return [(x + dx, y + dy) for x, y in p]
    paso_x, paso_y = W + 1.6, H + 1.6
    huecos.append(mover(ext, paso_x, 0))
    for dx, dy in ((0, paso_y), (paso_x, paso_y), (-paso_x, paso_y)):
        huecos.append(mover([(p.x, p.y) for p in fino[:-1]], dx, dy))
    borde = c.redondear([(-46, -H / 2 - 2.6), (30, -H / 2 - 2.6), (30, 46), (-46, 46)], .25, 6)
    ch = c.placa('chapa', borde, huecos, esp, .012, (ac, ct, fl), seg=2, z0=-esp)
    c.poner(ch, (cx, cy, 0), (0, 0, giro))
    for (dx, dy) in ((0, paso_y), (-paso_x, paso_y)):
        cc = [Vector(p) for p in ext]
        chico = [((p.x) * (1 - .075 / W * 2), (p.y) * (1 - .075 / H * 2)) for p in cc]
        o = c.placa('cortada', mover(chico, dx, dy), interiores(dx, dy), esp, .012, (ac, ct, fl), seg=2, z0=-esp - .004)
        c.poner(o, (cx, cy, 0), (0, 0, giro))

    marca = c.liso('marca', (.60, .62, .64), .50, metal=1.)
    m = c.placa('falta', cinta2d(resto[2:], .022), (), .002, .0004, (marca,), seg=1, z0=.0004)
    c.poner(m, (cx, cy, 0), (0, 0, giro))

    Rz = Matrix.Rotation(rad(giro), 4, 'Z')
    p0 = Rz @ Vector((fino[corte].x, fino[corte].y, 0))
    tg = (Rz @ (fino[corte] - fino[corte - 1]).to_3d()).normalized()

    vs, cs, br = [], [], []
    tramo = camino[-44:]
    for i, q in enumerate(tramo):
        for zz in (-.02, -esp + .03):
            w = Rz @ Vector((q.x, q.y, zz))
            vs.append(w)
            br.append((i / (len(tramo) - 1)) ** 2.6)
    for i in range(len(tramo) - 1):
        cs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    c.malla('brasa', vs, cs, (c.emisor('brasa', (1, .3, .05), 26., 'brillo', c.CALOR),), suave=None, attr={'brillo': br})

    pr = c.herramental('parrilla', base='#33302e', rug=.52, uso=.6)
    dientes = []
    n = 44
    pasoD = 2.6
    for i in range(n):
        x = -n * pasoD / 2 + i * pasoD
        dientes += [(x, -1.7), (x + pasoD * .42, -.02), (x + pasoD * .58, -.02), (x + pasoD, -1.7)]
    lam = [(-n * pasoD / 2, -9)] + [(n * pasoD / 2, -9)] + dientes[::-1]
    base = c.placa('lama', lam, (), .3, .02, (pr,), seg=1, z0=-.15)
    base.hide_render = True
    for i in range(16):
        o = c.copia(base, (R.uniform(-1, 1), -9.4 + i * 4.6, -esp - .01), (90, 0, R.uniform(-.5, .5)))
        o.hide_render = False

    cu = c.liso('cobre', (.93, .47, .26), .27, metal=1., var=.12, bump=.0010, bump_esc=1.5)
    cer = c.liso('ceramica', '#e6e1d6', .34, capa=.5, capa_rug=.14)
    ac2 = c.herramental('cuerpo', base='#9a9ea4', rug=.32)
    osc = c.herramental('cuerpo_osc', base='#50545a', rug=.36)
    h = .13
    cab = []
    cab.append(c.torno('boquilla', [(.10, h + .5), (.10, h), (.27, h), (.32, h + .04), (1.32, h + 1.95), (1.48, h + 2.0), (1.48, h + 2.75), (1.2, h + 2.8)], 192, (cu,), .035, 5))
    mol = [((1.53 + (.020 if i % 4 < 2 else -.020)) * math.cos(2 * math.pi * i / 320), (1.53 + (.020 if i % 4 < 2 else -.020)) * math.sin(2 * math.pi * i / 320)) for i in range(320)]
    cab.append(c.placa('moleta', mol, (), .52, .03, (cu,), seg=2, z0=h + 2.12))
    cab.append(c.torno('ceramica', [(1.2, h + 2.74), (1.62, h + 2.74), (1.72, h + 2.9), (2.05, h + 3.8), (2.05, h + 4.25), (1.5, h + 4.25)], 192, (cer,), .06, 5))
    mol2 = [((2.42 + (.030 if i % 6 < 3 else -.030)) * math.cos(2 * math.pi * i / 480), (2.42 + (.030 if i % 6 < 3 else -.030)) * math.sin(2 * math.pi * i / 480)) for i in range(480)]
    cab.append(c.placa('tuerca', mol2, (), 1.25, .07, (ac2,), seg=3, z0=h + 4.23))
    cab.append(c.torno('cuello', [(1.9, h + 5.4), (2.18, h + 5.4), (2.18, h + 5.9), (2.45, h + 6.05), (3.5, h + 9.4), (3.5, h + 10.3), (3.7, h + 10.4), (3.7, h + 40), (0, h + 40)], 192, (osc,), .07, 5))
    cab.append(c.torno('aro', [(3.6, h + 11.0), (3.9, h + 11.0), (3.9, h + 11.9), (3.6, h + 11.9)], 192, (ac2,), .05, 4))
    for o in cab:
        c.poner(o, (p0.x, p0.y, 0))

    bl = c.emisor('punto', (1., .95, .88), 700., muestrear=False)
    c.poner(c.torno('punto', [(0, -.02), (.06, -.02), (.075, .03), (.05, h + .02), (0, h + .02)], 32, (bl,), .0, 2), (p0.x, p0.y, 0))
    c.punto('luz_corte', (p0.x, p0.y, .16), 2.6, (1., .74, .46), .10)
    c.punto('luz_abajo', (p0.x - tg.x * .6, p0.y - tg.y * .6, -2.6), 1.6, (1., .42, .10), .5)
    atras = -tg
    o0 = (p0.x, p0.y, .03)
    c.chispas('chispas', o0, atras * 1. + Vector((0, 0, .34)), 64, (100, 360), 34, expo=.010, vida=(.003, .032), grosor=.014, fuerza=48, piso=0., semilla=3, estalla=.16)
    c.chispas('chispas2', o0, atras * .5 + Vector((.3, -.5, .55)), 22, (80, 240), 64, expo=.008, vida=(.003, .026), grosor=.011, fuerza=40, piso=0., semilla=9, estalla=.08)
    c.chispas('chispas_abajo', (p0.x, p0.y, -.5), Vector((0, 0, -1)) + atras * .7, 190, (200, 560), 34, expo=.013, vida=(.003, .06), grosor=.022, fuerza=70, semilla=5)

    az, el = 15, 27
    c.encuadre('16x9', (-.6, -4.2, 1.3), 32, az, el, corr=(.12, -.02), foco=(p0.x, p0.y - .2, .1))
    c.encuadre('4x5', (.1, -3.6, 1.5), 21.5, az, el, corr=(.02, 0), foco=(p0.x, p0.y - .2, .1))
    c.sinfin(az, z=-30, fondo=170, radio=60)
    c.estudio((p0.x, p0.y, 0), az, el, 1.05, principal=5.5, cenital=.9, recorte=18., izq=.9, atras=.45, der=.6, cielo=.5, base=.035, caras=[((0, 0, 1), .95, -16, .8), ((0, -1, 0), 1.6)])
    e.brillo = dict(fino=.30, medio=.09, amplio=.045)
    return dict(exposicion=0.)


def soldadura():
    e = c.E
    xt = 0.   # donde está la punta; lo soldado queda a la derecha

    def termico(n, vec, uv):
        """Colores de revenido según la distancia al cordón: azul cerca, violeta, pajizo y nada."""
        s = n.separar(vec)
        ruido = n.ruido(vec, .55, 4, .6)
        fino = n.ruido(vec, 2.6, 4, .6)
        d = n.m('SQRT', n.m('ADD', n.m('MULTIPLY', s[1], s[1]), n.m('MULTIPLY', s[2], s[2])))
        d = n.m('ADD', d, n.rango(ruido, .3, .7, -.34, .34))
        d = n.m('ADD', d, n.rango(fino, .3, .7, -.10, .10))
        frente = n.rango(s[0], xt - 1.6, xt + 2.2, 0, 1, suave=True)
        ancho_z = n.mezclaf(frente, .02, 3.3)
        t = n.m('DIVIDE', d, n.m('MAXIMUM', ancho_z, .02))
        col = n.rampa(t, [(0, (.055, .058, .064)), (.24, (.075, .085, .105)), (.34, (.045, .105, .26)), (.46, (.10, .075, .25)),
                          (.56, (.27, .10, .14)), (.66, (.42, .225, .075)), (.80, (.40, .32, .19)), (1., (.26, .275, .295))])
        f = n.m('MULTIPLY', n.rango(t, .72, 1.05, .92, 0, suave=True), frente)
        return f, col, .34

    ac = c.acero('chapa', rug=.38, claro=1.45, termico=termico)
    ct = c.canto('chapa_canto', paso=1.1, base='#a7abb0')
    fl = c.filo('filo')

    # las dos chapas terminan dentro del cuadro: de punta se ve la T
    t, xe = .8, 11.4
    c.placa('base', c.redondear([(-60, -9.5), (xe, -9.5), (xe, 26), (-60, 26)], .12, 4), (), t, .05, (ac, ct, fl), z0=-t)
    alma = c.placa('alma', c.redondear([(-60, .02), (xe, .02), (xe, 9.5), (-60, 9.5)], .12, 4), (), t, .05, (ac, ct, fl), z0=0)
    # de canto: XY -> XZ; el espesor queda de y=0 a y=t
    alma.data.transform(Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    alma.data.flip_normals()

    m = c.material_cordon('cordon', calor=16.)
    x0, x1 = xt - .05, xe - .5
    c.cordon('cordon', lambda s: (Vector((x0 + s, 0, 0)), Vector((0, -1, 0)), Vector((0, 0, 1))), x1 - x0, .62, (m,), paso=.27,
             fin=(False, True), atributo=lambda s: max(0., 1 - s / 1.9), semilla=8)

    pl = c.liso('pileta', (.9, .5, .3), .08, metal=1., emis=(1., .55, .20), fuerza=22.)
    pl.cycles.emission_sampling = 'NONE'
    import bmesh
    me = bpy.data.meshes.new('pileta')
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=1)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    pi = c.objeto('pileta', me, (pl,))
    pi.matrix_world = Matrix.Translation((xt - .02, -.27, .27)) @ Matrix.Rotation(rad(-45), 4, 'X') @ Matrix.Diagonal((.40, .34, .17, 1))

    tung = c.liso('tungsteno', '#8a8c90', .28, metal=1.)
    cer = c.liso('tobera', '#dcae9d', .34, capa=.5, capa_rug=.15)
    neg = c.liso('goma', '#1d1f22', .40, bump=.004, bump_esc=1, capa=.25, capa_rug=.22)
    lat = c.liso('laton', (.62, .42, .17), .28, metal=1.)
    punta = Vector((xt - .10, -.52, .52))
    eje = Vector((.36, -.64, .92)).normalized()
    mt = Matrix.Translation(punta) @ eje.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    piezas = [
        c.torno('tungsteno', [(0, 0), (.012, .0), (.12, .55), (.12, 3)], 48, (tung,), .01, 3),
        c.torno('tobera', [(.50, .95), (.56, .62), (.68, .62), (.78, 1.6), (.92, 2.6), (.92, 4.1), (.80, 4.2), (.5, 4.2), (.46, 1.2)], 128, (cer,), .05, 5),
        c.torno('collar', [(.7, 4.15), (1.02, 4.15), (1.02, 4.75), (.7, 4.75)], 128, (lat,), .05, 4),
        c.torno('cuerpo', [(.7, 4.7), (1.18, 4.75), (1.25, 5.1), (1.25, 8.6), (1.05, 9.0), (0, 9.0)], 128, (neg,), .12, 6),
        c.torno('capuchon', [(.62, 8.9), (.80, 9.0), (.72, 12.6), (.45, 13.2), (0, 13.2)], 96, (neg,), .12, 6),
    ]
    for o in piezas:
        o.matrix_world = mt @ o.matrix_world
    al = Vector((.80, -.35, .47)).normalized()
    ini = punta + eje * 7.0
    mango = [ini + al * s for s in (0, 1, 2.2, 3.5)] + [ini + al * s + Vector((0, 0, -.018 * (s - 3.5) ** 2)) for s in (6, 9, 12, 16, 20, 25, 30)]
    c.barrer('mango', c.circulo(1.15, 48), mango, mats=(neg,), bisel=.1)

    va = c.liso('varilla', (.60, .42, .30), .3, metal=1.)
    a0 = Vector((xt - .42, -.44, .36))
    dv = Vector((-.90, -.42, .30)).normalized()
    c.barrer('varilla', c.circulo(.10, 24), c.recta(a0, a0 + dv * 40, 12), mats=(va,), bisel=.03)

    arco = c.emisor('arco', (.72, .84, 1.), 1600.)
    ar = c.torno('arco', [(0, .02), (.05, -.02), (.12, -.14), (.20, -.30), (0, -.33)], 40, (arco,), .02, 3)
    ar.matrix_world = mt @ ar.matrix_world
    c.punto('luz_arco', punta + Vector((-.02, .06, -.03)), 11., (.70, .83, 1.), .10)
    c.punto('luz_pileta', punta + Vector((.2, .1, .2)), .8, (1., .45, .15), .25)

    az, el = 33, 24
    c.humo('humo', (xt - .2, -.3, .8), az, el, 15, 17, 5, 1.3, fuerza=.55, radio=3.2, semilla=3.)
    c.encuadre('16x9', (3.4, -.4, 1.7), 29, az, el, corr=(.12, -.02), foco=(xt + .9, -.6, .4))
    c.encuadre('4x5', (3.0, -.4, 1.9), 19.5, az, el, corr=(.02, .0), foco=(xt + .9, -.6, .4))
    c.sinfin(az, z=-14, fondo=130, radio=50)
    c.estudio((3, 0, 1), az, el, .95, principal=2.2, cenital=.7, recorte=30., izq=.35, atras=.3, der=.35, cielo=.3, base=.022, pared=1.1, caras=[((0, -1, 0), 1.0, -14, 1.), ((1, 0, 0), .9, 0, .7)])
    e.brillo = dict(fino=.42, medio=.20, amplio=.10)
    return dict(exposicion=0.)


import escenas_b  # noqa: E402
import escenas_c  # noqa: E402

ESCENAS = {
    **escenas_b.ESCENAS,
    **escenas_c.ESCENAS,
    'plegado': plegado,
    'corte-laser': corte_laser,
    'soldadura': soldadura,
}


def main():
    slug, formatos, modo, destino = sys.argv[sys.argv.index('--') + 1:]
    formatos = formatos.split(',')
    t = time.time()
    c.nueva(formatos[0])
    aj = ESCENAS[slug]() or {}
    print('GEOMETRIA', slug, round(time.time() - t, 1), 's', sum(len(o.data.polygons) for o in c.E.sc.objects if o.type == 'MESH'), 'caras')
    for f in formatos:
        t = time.time()
        c.usar(f)
        c.preparar(modo, **aj)
        # ajustes de revisión: MW_MUESTRAS, MW_PORC y MW_ZONA=x0,y0,x1,y1 (0 a 1, desde abajo a la izquierda)
        r = c.E.sc.render
        if os.environ.get('MW_MUESTRAS'):
            c.E.sc.cycles.samples = int(os.environ['MW_MUESTRAS'])
        if os.environ.get('MW_PORC'):
            r.resolution_percentage = int(os.environ['MW_PORC'])
            c.componer()
        if os.environ.get('MW_ZONA'):
            r.use_border = r.use_crop_to_border = True
            r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = (float(x) for x in os.environ['MW_ZONA'].split(','))
        if destino.endswith('.png'):
            c.render(destino)
        else:
            # se escribe aparte y se mueve al terminar: quien mira la carpeta nunca ve un PNG a medias
            tmp = os.path.join(destino, f'.{slug}-{f}.png')
            c.render(tmp)
            os.replace(tmp, os.path.join(destino, f'{slug}-{f}.png'))
        print('LISTO', slug, f, modo, round(time.time() - t, 1), 's', flush=True)

main()
