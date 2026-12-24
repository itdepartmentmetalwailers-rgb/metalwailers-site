"""Punzonado, balancinado, curvado, cilindrado, rolado, guillotinado y corte por plasma."""
import math
import random

import bpy
import numpy as np
from mathutils import Matrix, Vector

import comun as c
import piezas as pz
from comun import rad


def oculto(ob):
    ob.hide_render = True
    for h in ob.children:
        h.hide_render = True
    return ob


def visible(ob, loc, rot=(0, 0, 0)):
    t = c.copia_con_hijos(ob, loc, rot)
    t.hide_render = False
    for h in t.children:
        h.hide_render = False
    return t


def basicos(rug=.37, claro=1.45, **k):
    ac = c.acero('chapa', rug=rug, claro=claro, **k)
    ct = c.canto('chapa_canto')
    fl = c.filo('filo')
    hta = c.herramental('hta', base='#6b7077', rug=.27)
    osc = c.herramental('osc', base='#3d4147', rug=.36)
    neg = c.liso('negro', '#101113', .42, metal=.6)
    return ac, ct, fl, hta, osc, neg


def punzonado():
    R = random.Random(12)
    esp, r, paso = .25, .62, 2.6
    ac, ct, fl, hta, osc, neg = basicos(rug=.33, claro=1.6, manchas=.5)
    pul = c.herramental('pulido', base='#9a9ea4', rug=.16, uso=.4)

    mesa = -3.0
    ja = -2      # primera fila, la de adelante
    hue = []
    for j in range(ja, 6):
        for i in range(-3, 9):
            hecho = j > 0 or (j == 0 and i > 0)
            if hecho:
                hue.append(c.circulo(r, 72, i * paso, j * paso))
    y0 = ja * paso - 1.9
    cont = c.redondear([(-44, y0), (8 * paso + 2.6, y0), (8 * paso + 2.6, 5 * paso + 2.4), (-44, 5 * paso + 2.4)], .5, 8)
    c.placa('chapa', cont, hue, esp, .022, (ac, ct, fl), z0=-esp)

    mk = c.liso('marca', (.05, .052, .056), .5, metal=.8)
    for j in range(ja, 1):
        for i in range(-3, 9):
            if j < 0 or (j == 0 and i < 0):
                o = c.torno('centro', [(0, .0005), (.05, .001), (.062, .004), (.078, .0045), (.095, .0005)], 24, (mk,), 0)
                o.location = (i * paso, j * paso, 0)

    c.torno('matriz', [(r + .03, -esp - 2.6), (r + .03, -esp - .005), (2.05, -esp - .005), (2.2, -esp - .2), (2.2, -esp - 1.8), (2.9, -esp - 1.9), (2.9, mesa), (r + .4, mesa)], 128, (hta, fl), .05, 4)
    for x, y in ((-12, y0 + 2), (15, y0 + 1.8), (-13, 14), (18, 12), (4, 16)):
        o = c.torno('apoyo', [(0, -esp - .004), (.8, -esp - .004), (.95, -esp - .15), (.95, mesa + .7), (1.5, mesa + .6), (1.5, mesa), (0, mesa)], 64, (hta,), .06, 4)
        o.location = (x, y, 0)
    ms = c.herramental('mesa', base='#34373c', rug=.40, uso=.35)
    c.caja('mesa', (190, 120, 6), (-20, 18, mesa - 3), bisel=.15, mats=(ms, fl))

    z = .55
    c.torno('punta', [(0, z), (r - .02, z), (r - .02, z + 2.6), (1.15, z + 3.3), (1.15, z + 4.6), (0, z + 4.6)], 128, (pul, fl), .03, 4)
    c.torno('porta', [(.9, z + 4.4), (2.05, z + 4.4), (2.35, z + 4.8), (2.35, z + 7.0), (1.9, z + 7.4), (1.9, z + 8.3), (3.1, z + 8.7), (3.1, z + 13), (0, z + 13)], 160, (hta, fl), .09, 5)
    c.torno('ariete', [(0, z + 12.9), (3.9, z + 12.9), (3.9, z + 40), (0, z + 40)], 160, (osc,), .12, 5)
    pr = oculto(c.allen('prisionero', .9, .5, (neg, neg)))
    for a in (24, 144, 264):
        p = c.direccion(a, 0)
        visible(pr, (p.x * 2.30, p.y * 2.30, z + 5.9), (90, 0, a))

    # tapones: el metal que salió de cada agujero, caídos con física
    tp = c.acero('tapon', rug=.34, claro=1.8, manchas=.6)
    modelo = c.torno('tapon', [(0, 0), (r - .02, 0), (r - .02, esp), (0, esp)], 56, (tp, ct), .025, 3, indices=lambda rr, zz, dr, dz: 1 if dz > dr else 0)
    act = []
    for i in range(46):
        o = bpy.data.objects.new(f'tapon{i}', modelo.data)
        c.enlazar(o)
        if i < 30:
            x, y = R.gauss(2.0, 3.4), y0 - 3.4 + R.gauss(0, 1.0)
        else:
            x, y = R.uniform(-8, 15), y0 - R.uniform(1.4, 6.5)
        y = min(y, y0 - 1.0)
        o.matrix_world = Matrix.Translation((x, y, mesa + 1.0 + (i % 10) * .8)) @ Matrix.Rotation(R.uniform(0, 3), 4, 'X') @ Matrix.Rotation(R.uniform(0, 3), 4, 'Y')
        act.append(o)
    modelo.hide_render = True
    modelo.location = (0, 0, -900)
    suelo = c.caja('suelo_fisico', (190, 120, 6), (-20, 18, mesa - 3), bisel=.01)
    suelo.modifiers.clear()
    pz.asentar(act, [suelo], 190)
    bpy.data.objects.remove(suelo)

    az, el = 26, 29
    c.encuadre('16x9', (1.2, -3.4, -.2), 37, az, el, corr=(.12, 0), foco=(0, -.9, .1))
    c.encuadre('4x5', (1.6, -3.4, -.2), 25, az, el, corr=(0, .0), foco=(0, -.9, .1))
    c.sinfin(az, z=mesa - 40, fondo=150, radio=60)
    c.estudio((1, -1, 0), az, el, 1.05, principal=8., cenital=.8, recorte=30., atras=.35, cielo=.5, izq=.8, base=.04, pared=1., caras=[((0, 0, 1), 1.7, -12, .52), ((0, -1, 0), 2.4, 10)])
    return dict(exposicion=0.)


def balancinado():
    R = random.Random(5)
    ac, ct, fl, hta, osc, neg = basicos(rug=.32, claro=1.7)
    pul = c.herramental('pulido', base='#8f949a', rug=.17, uso=.5)
    ac.name = 'estampada'

    esp = .2
    sec, _ = c.perfil_chapa([(.95, -2.1), (2.35, -2.1), (2.35, 0), (3.9, 0)], esp, .38, 12, .025)

    def cazoleta():
        o = c.torno('cazoleta', sec, 192, (ac, ct), 0, indices=lambda r, z, dr, dz: 1 if (abs(r - .95) < .06 and z < -1.9) or abs(r - 3.9) < .06 else 0, cerrado=True, suave=50)
        cor = []
        for a in range(4):
            q = c.torno('cor', [(0, -1), (.27, -1), (.27, 1), (0, 1)], 40, (ct,), 0)
            q.location = (3.22 * math.cos(rad(45 + 90 * a)), 3.22 * math.sin(rad(45 + 90 * a)), 0)
            cor.append(q)
        bpy.context.view_layer.update()
        pz.c.restar(o, cor)
        c.biselar(o, .018, 2, -1, 50)
        c.aplicar(o)
        return o
    caz = cazoleta()

    B = (25., 19., 3.2)
    c.caja('zapata_inf', B, (0, 0, -B[2] / 2 - 4.4), bisel=.14, mats=(osc, fl))
    c.placa('bloque_inf', c.rect_red(12.5, 11, 1.0), [c.circulo(2.62, 128)], 4.4, .10, (hta, hta, fl), z0=-4.4)
    c.torno('aro_matriz', [(2.52, -3), (2.52, -.16), (2.70, .0), (2.7, .03), (4.55, .03), (4.7, -.1), (4.7, -.4), (2.9, -.5)], 192, (pul,), .05, 4)
    c.torno('eyector', [(0, -2.2), (2.4, -2.2), (2.4, -3.8), (0, -3.8)], 96, (pul,), .06, 3)
    caz.location = (0, 0, 1.55)
    c.torno('eyector_perno', [(0, -.68), (1.7, -.68), (1.7, -2.4), (0, -2.4)], 96, (pul,), .06, 3)

    ya = 8.0   # luz entre matriz y contramatriz
    c.caja('zapata_sup', B, (0, 0, ya + 4.6 + B[2] / 2), bisel=.14, mats=(osc, fl))
    c.placa('bloque_sup', c.rect_red(12.5, 11, 1.0), (), 3.0, .10, (hta, hta, fl), z0=ya + 1.6)
    c.torno('pisador', [(2.3, ya + .1), (4.6, ya + .1), (4.75, ya + .3), (4.75, ya + 1.7), (2.3, ya + 1.7)], 192, (pul,), .06, 4)
    c.torno('punzon', [(0, ya - 3.4), (1.75, ya - 3.4), (2.2, ya - 2.95), (2.2, ya + 2), (0, ya + 2)], 192, (pul,), .08, 5)
    c.torno('espiga', [(0, ya + 7.7), (2.6, ya + 7.7), (2.6, ya + 30), (0, ya + 30)], 128, (hta,), .15, 5)
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * 10.1, sy * 7.2
            o = c.torno('columna', [(0, -5), (1.05, -5), (1.05, ya + 8.8), (.95, ya + 9), (0, ya + 9)], 96, (pul,), .05, 4)
            o.location = (x, y, 0)
            o = c.torno('buje', [(1.06, ya + 2.9), (1.62, ya + 2.9), (1.62, ya + 4.7), (1.06, ya + 4.7)], 96, (c.liso('bronce', (.55, .36, .15), .27, metal=1.),), .06, 4)
            o.location = (x, y, 0)
            o = c.torno('casquillo', [(1.06, -4.45), (1.75, -4.45), (1.75, -3.5), (1.6, -3.35), (1.06, -3.35)], 96, (hta,), .06, 4)
            o.location = (x, y, 0)
    al = oculto(c.allen('allen', .95, .8, (neg, neg)))
    for sx in (-1, 1):
        for sy in (-1, 1):
            visible(al, (sx * 5.0, sy * 4.3, .0))

    piso = -4.4 - B[2]
    ms = c.herramental('mesa', base='#34373c', rug=.40, uso=.35)
    c.caja('mesa', (190, 130, 6), (-20, 14, piso - 3), bisel=.15, mats=(ms, fl))
    def pila(x, y, n, giro=0):
        L = [c.copia(caz, (x + R.gauss(0, .025), y + R.gauss(0, .025), piso + 2.2 + i * .47), (R.gauss(0, .5) * (i > 0), R.gauss(0, .5) * (i > 0), giro + R.uniform(-16, 16))) for i in range(n)]
        sube = c.asentar(L[0], piso)
        for o in L[1:]:
            o.matrix_world = Matrix.Translation((0, 0, sube)) @ o.matrix_world
    pila(7.6, -14.6, 9)
    pila(16.6, -12.0, 6, 30)
    pila(17.2, -3.2, 11, 10)
    c.asentar(c.copia(caz, (-5.17, -14.53, piso), (180, 0, 20)), piso)
    # la volcada se sostiene sola: se busca la inclinación en la que el borde del ala y el fondo tocan la mesa a la vez
    co = c.vertices(caz)
    ala, fondo = np.hypot(co[:, 0], co[:, 1]) > 3.5, co[:, 2] < -1.5
    lo, hi = 40., 60.
    for _ in range(30):
        t = (lo + hi) / 2
        z = co[:, 1] * math.sin(rad(t)) + co[:, 2] * math.cos(rad(t))
        lo, hi = (t, hi) if z[ala].min() > z[fondo].min() else (lo, t)
    c.asentar(c.copia(caz, (-.4, -17.71, piso), (lo, 0, 28)), piso)

    az, el = 27, 22
    c.encuadre('16x9', (4.0, -4, 1.4), 56, az, el, corr=(.12, 0), foco=(0, -3.6, 1.6))
    c.encuadre('4x5', (4.2, -4, 1.4), 40, az, el, corr=(0, .03), foco=(0, -3.6, 1.6))
    c.sinfin(az, z=piso - 40, fondo=170, radio=60)
    c.estudio((2, -3, 2), az, el, 1.65, general=1.15, cenital=1.3, recorte=30., atras=.6, base=.05, caras=[((0, 0, 1), 1.7, -10, .5), ((0, -1, 0), .95, 12, .8), ((1, 0, 0), .6, 0, .8)])
    return dict(exposicion=0.)


def curvado():
    e = c.E
    _, ct, fl, hta, osc, neg = basicos()
    tb = c.acero('cano', rug=.28, claro=2.0, manchas=.25, aniso=.5, bandas=.6, varia=.35)
    R0, re, esp = 11., 1.6, .2
    ang = 136.

    # caño: tramo recto que viene de la izquierda, abraza la matriz y sale con un tramo recto corto
    cam = [Vector((x, -R0, 0)) for x in (-60, -45, -30, -20, -12, -6, -2)]
    n = 90
    for i in range(n + 1):
        a = rad(-90 + ang * i / n)
        cam.append(Vector((R0 * math.cos(a), R0 * math.sin(a), 0)))
    a = rad(-90 + ang)
    t = Vector((-math.sin(a), math.cos(a), 0))
    fin = cam[-1].copy()
    for s in (1.5, 4, 7.2, 9.6):
        cam.append(fin + t * s)
    c.tubo('cano', cam, re, re - esp, mats=(tb, ct), bisel=.04, seg=128)

    def torneado(nombre, base, rug):
        m, n_, b = c.material(nombre)
        vec = n_.coord('Object', azar=False)
        s = n_.separar(vec)
        rr = n_.m('SQRT', n_.m('ADD', n_.m('MULTIPLY', s[0], s[0]), n_.m('MULTIPLY', s[1], s[1])))
        surcos = n_.ruido(n_.juntar(n_.m('MULTIPLY', rr, 16.), 0., n_.m('MULTIPLY', s[2], 9.)), 1, 3, .7)
        g = n_.ruido(vec, .3, 5, .6)
        n_.pon(b.inputs['Base Color'], n_.v('SCALE', c.lin(base), escala=n_.m('MULTIPLY', n_.rango(g, .3, .7, .82, 1.15), n_.rango(surcos, .3, .7, .92, 1.08))))
        n_.pon(b.inputs['Metallic'], 1.)
        n_.pon(b.inputs['Roughness'], n_.m('ADD', rug, n_.rango(g, .3, .7, -.05, .06)))
        n_.pon(b.inputs['Anisotropic'], .75)
        tg = n_.nodo('ShaderNodeTangent', dict(direction_type='RADIAL', axis='Z'))
        n_.pon(b.inputs['Tangent'], tg.outputs[0])
        b.inputs['Anisotropic Rotation'].default_value = .25
        bp = n_.nodo('ShaderNodeBump', ent=dict(Strength=1., Distance=1., Height=n_.m('MULTIPLY', surcos, .0011)))
        n_.pon(b.inputs['Normal'], bp.outputs[0])
        return m
    tor = torneado('torneado', '#474b51', .27)
    # la pestaña de arriba es más baja y más chica que la de abajo: así el caño se ve en toda la vuelta
    h = 1.85
    prof = [(3.2, -2.3), (R0 - .1, -2.3), (R0 + .02, -2.18), (R0 + .02, -re)]
    for i in range(1, 33):
        a = -math.pi / 2 - rad(150) * i / 32
        prof.append((R0 + .02 + re * 1.004 * math.cos(a), re * 1.004 * math.sin(a)))
    prof += [(R0 - .92, h - .13), (R0 - 1.05, h), (7.6, h), (7.5, h - .35), (4.6, h - .35), (4.5, h), (3.2, h)]
    c.torno('matriz', prof, 320, (tor,), .03, 3, cerrado=True)
    c.torno('eje', [(0, 3.7), (1.5, 3.7), (1.65, 3.5), (1.65, h + .5), (3.4, h + .5), (3.55, h + .35), (3.55, h + .0), (3.0, h), (3.0, -14), (0, -14)], 128, (hta,), .07, 4)
    al = oculto(c.allen('allen', 1.0, .85, (neg, neg)))
    for k in range(6):
        a = rad(60 * k + 12)
        visible(al, (6.05 * math.cos(a), 6.05 * math.sin(a), h - .35), (0, 0, 60 * k))

    def media_cana(nombre, w, alto, largo, mats):
        p = [(re * .96, -alto / 2), (re * .96 + w, -alto / 2), (re * .96 + w, alto / 2), (re * .96, alto / 2), (re * .30, alto / 2), (re * .30, re * .955)]
        p = [(.35, -alto / 2), (w, -alto / 2), (w, alto / 2), (.35, alto / 2), (.35, re)]
        for i in range(1, 24):
            a = math.pi / 2 - math.pi * i / 24
            x = (re + .01) * math.cos(a)
            if x > .36:
                p.append((x, (re + .01) * math.sin(a)))
        p.append((.35, -re))
        q = c.redondear(p, [.1, .12, .12, .1, .06] + [0] * (len(p) - 6) + [.06], 5)
        return c.placa(nombre, q, (), largo, .07, mats, z0=-largo / 2)
    mo = media_cana('mordaza', 5.2, 4.7, 6.4, (hta, hta, fl))
    a = rad(-90 + ang)
    cen = fin + t * 3.6
    rd = Vector((math.cos(a), math.sin(a), 0))
    mo.matrix_world = Matrix(((rd.x, 0, t.x, cen.x), (rd.y, 0, t.y, cen.y), (0, 1, 0, 0), (0, 0, 0, 1)))
    # rodillo seguidor: aprieta el caño en el punto de tangencia
    r2, h2 = 2.7, 2.15
    pr = [(.9, -h2), (r2 + re - .25, -h2), (r2 + re - .12, -h2 + .13)]
    for i in range(1, 32):
        a_ = -math.pi / 2 - math.pi * i / 32
        pr.append((r2 + re + re * 1.004 * math.cos(a_), re * 1.004 * math.sin(a_)))
    pr += [(r2 + re - .12, h2 - .13), (r2 + re - .25, h2), (2.5, h2), (2.4, h2 - .3), (.9, h2 - .3)]
    xs, ys = -1.6, -(R0 + re + r2)
    seg = c.torno('seguidor', pr, 200, (tor,), .03, 3, cerrado=True)
    seg.location = (xs, ys, 0)
    ej = c.torno('eje_seg', [(0, h2 + .75), (1.25, h2 + .75), (1.4, h2 + .6), (1.4, h2 - .28), (.92, h2 - .3), (.92, -6), (0, -6)], 96, (hta,), .06, 4)
    ej.location = (xs, ys, 0)
    ms = c.herramental('mesa', base='#34373c', rug=.40, uso=.35)
    c.caja('mesa', (190, 130, 8), (-20, 14, -2.3 - 2.6 - 4), bisel=.2, mats=(ms, fl))
    c.caja('guia', (9.5, 12.5, 2.4), (xs, ys + .6, -3.55), bisel=.1, mats=(osc, fl))
    c.caja('brazo', (9, 11, 2.55), (cen.x + rd.x * 2.6, cen.y + rd.y * 2.6, -3.62), (0, 0, math.degrees(a)), bisel=.1, mats=(osc, fl))
    c.torno('plato', [(0, -2.35), (9.6, -2.35), (9.8, -2.5), (9.8, -4.95), (0, -4.95)], 200, (osc,), .1, 4)

    # espejado: el tramo recto entra por la derecha y la izquierda del cuadro queda libre
    bpy.context.view_layer.update()
    for o in e.sc.objects:
        if o.parent is None:
            o.matrix_world = Matrix.Diagonal((-1, 1, 1, 1)) @ o.matrix_world

    az, el = 24, 30
    c.encuadre('16x9', (1.0, -3.0, 0), 55, az, el, corr=(.12, .03), foco=(-1.5, -R0 + .4, 1.3))
    c.encuadre('4x5', (1.2, -3.0, 0), 34, az, el, corr=(0, .0), foco=(-1.5, -R0 + .4, 1.3))
    c.sinfin(az, z=-50, fondo=170, radio=60)
    c.estudio((0, -3, 0), az, el, 1.45, cenital=1.2, recorte=30., atras=.5, base=.045, caras=[((0, 0, 1), 1.3, -10, .5), ((0, -1, .35), 1.2, 0, .6)])
    return dict(exposicion=.25)


def cilindrado():
    ac = c.acero('chapa', rug=.30, claro=1.75, aniso=.6, manchas=.12, bandas=.6, varia=.25)
    ct = c.canto('chapa_canto', paso=1.1)
    fl = c.filo('filo')
    osc = c.herramental('osc', base='#3d4147', rug=.36)
    rod = c.herramental('rodillo', base='#5c6067', rug=.22, uso=1.2)
    pul = c.herramental('munon', base='#8f949a', rug=.18)

    esp, R0 = .4, 15.
    largo = 46.
    # centro del cilindro en el origen (plano YZ); el rodillo de arriba apoya por dentro abajo
    abre = 23.
    a0, a1 = rad(90 + abre * .35), rad(90 - abre * .65 + 360)
    n = 300
    ex = [((R0 + esp / 2) * math.cos(a0 + (a1 - a0) * i / n), (R0 + esp / 2) * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    inn = [((R0 - esp / 2) * math.cos(a0 + (a1 - a0) * i / n), (R0 - esp / 2) * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    pol = ex + inn[::-1]
    r = [0] * len(pol)
    for i in (0, n, n + 1, 2 * n + 1):
        r[i] = .03
    pol = c.redondear(pol, r, 3)
    puntas = [(R0 * math.cos(a), R0 * math.sin(a)) for a in (a0, a1)]
    ob = c.placa('chapa', pol, (), largo, .03, (ac, ct), z0=-largo / 2, puntas=puntas, largo_como_cara=esp * .56)
    x_c = 0.
    c.poner(ob, (x_c, 0, 0), base=c.PERFIL_A_X)

    rs = 4.6
    def rodillo(y, z, x0, x1):
        o = c.torno('rodillo', [(0, x0 - 9), (2.1, x0 - 9), (2.3, x0 - 8.8), (2.3, x0 - 1.2), (2.9, x0 - 1.0), (2.9, x0), (rs - .15, x0), (rs, x0 + .15), (rs, x1 - .15), (rs - .15, x1),
                                 (2.9, x1), (2.9, x1 + 1.), (2.3, x1 + 1.2), (2.3, x1 + 8.8), (2.1, x1 + 9), (0, x1 + 9)], 200, (rod, pul), .05, 3,
                    indices=lambda r, z, dr, dz: 0 if r > rs - .3 else 1)
        o.data.transform(Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 0, 1))))
        return c.poner(o, (0, y, z))
    x0, x1 = -70., 29.
    zs = -(R0 - esp / 2 - rs)
    rodillo(0, zs, x0, x1)
    sep = 5.6
    d = R0 + esp / 2 + rs
    zi = -math.sqrt(d * d - sep * sep)
    for s in (-1, 1):
        rodillo(s * sep, zi, x0, x1)
    c.caja('cama', (190, 40, 8), (-30, 0, zi - rs - 9), bisel=.2, mats=(osc, fl))

    az, el = 60, 17
    c.encuadre('16x9', (9, 0, -3.4), 74, az, el, corr=(.12, .0), foco=(largo / 2, -6, -6))
    c.encuadre('4x5', (8.5, 0, -3.4), 52, az, el, corr=(0, .0), foco=(largo / 2, -6, -6))
    c.sinfin(az, z=-60, fondo=230, radio=80)
    c.estudio((10, 0, 0), az, el, 2.2, principal=5., cenital=1., recorte=16., izq=.5, atras=.5, der=.6, base=.045, caras=[((1, 0, 0), .9, 0, .8)])
    # En un cilindro de eje X sólo dan línea las luces que están sobre el cono del eje, del lado de -X.
    c.luz('linea_afuera', (0, -8, 8), -70, 29, 150, 26, 26, 7.5, c.NEUTRA, borde=.5)
    c.luz('linea_lomo', (0, 0, 15), -120, 17, 150, 9, 30, 16., c.FRIA, borde=.4)
    c.luz('linea_adentro', (0, 14.3, -4.4), -57, 3, 76, 60, 7, 20., c.FRIA, borde=.35)
    return dict(exposicion=0.)


def rolado():
    ac = c.acero('planchuela', rug=.25, claro=1.45, manchas=.30, aniso=.65, varia=.6)
    lat = c.acero('planchuela_canto', rug=.33, claro=1.3, manchas=.5, aniso=.5)
    ct = c.canto('corte')
    rod = c.herramental('rodillo', base='#7b7f86', rug=.20, uso=.35, aniso=.6)
    pul = c.herramental('pulido', base='#8f949a', rug=.18)
    neg = c.liso('negro', '#101113', .42, metal=.6)

    # plano de curvado XZ; ejes de los rodillos en Y
    e_b, a_b, Rm = 1.7, 6.8, 38.
    # recta de entrada hasta el rodillo de arriba y arco amplio a la salida
    inc = rad(-7.)
    cam = []
    for s in (-95, -80, -60, -40, -24, -12, -4):
        cam.append(Vector((s * math.cos(inc), 0, s * math.sin(inc))))
    cen = Vector((-Rm * math.sin(inc), 0, Rm * math.cos(inc)))
    tot = 72.
    for i in range(141):
        a = inc + rad(tot) * i / 140
        cam.append(cen + Vector((Rm * math.sin(a), 0, -Rm * math.cos(a))))
    # con arriba=+Y la sección va (espesor, ancho)
    sec = c.redondear([(-e_b / 2, -a_b / 2), (e_b / 2, -a_b / 2), (e_b / 2, a_b / 2), (-e_b / 2, a_b / 2)], .10, 5)
    k = len(sec)
    cantos = {j for j in range(k) if abs(sec[(j + 1) % k][0] - sec[j][0]) > e_b / 2}
    c.barrer('planchuela', sec, cam, arriba=(0, 1, 0), mats=(ac, ct, lat), bisel=.06, indices=lambda j, p: 1 if j < 0 else 2 if j in cantos else 0, suave=30)

    def rodillo(x, z, r, nombre='rodillo'):
        w = a_b / 2 + .06
        p = [(2.0, -w - 1.5), (r + .9, -w - 1.5), (r + 1.1, -w - 1.3), (r + 1.1, -w - .15), (r + .95, -w), (r, -w), (r, w), (r + .95, w), (r + 1.1, w + .15), (r + 1.1, w + 1.3), (r + .9, w + 1.5),
             (r - 1.2, w + 1.5), (r - 1.4, w + 1.2), (3.3, w + 1.2), (3.1, w + 1.5), (2.0, w + 1.5)]
        o = c.torno(nombre, p, 220, (rod,), .07, 4, cerrado=True)
        o.data.transform(Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
        c.poner(o, (x, 0, z))
        y = -(w + 1.5)
        ej = c.torno('eje', [(0, w + 3.3), (1.75, w + 3.3), (1.95, w + 3.1), (1.95, -40), (0, -40)], 96, (pul,), .06, 4)
        ej.data.transform(Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
        c.poner(ej, (x, 0, z))
        tu = c.placa('tuerca', c.redondear(c.circulo(3.0, 6, fase=.3), .25, 5), [c.circulo(1.97, 64)], 1.3, .12, (neg,), z0=0)
        c.poner(tu, (x, y, z), (90, 0, 0))
    rr = 6.2
    ejes = []
    nrm = Vector((-math.sin(inc), 0, math.cos(inc)))
    p = nrm * (e_b / 2 + rr)
    ejes.append((p.x, p.z))
    s = 14.5
    q = Vector((-s * math.cos(inc), 0, -s * math.sin(inc))) - nrm * (e_b / 2 + rr)
    ejes.append((q.x, q.z))
    a = inc + math.asin(s / Rm) * 1.02
    q = cen + Vector((math.sin(a), 0, -math.cos(a))) * (Rm + e_b / 2 + rr)
    ejes.append((q.x, q.z))
    for x, z in ejes:
        rodillo(x, z, rr)
    # frente de la máquina: sigue fuera del cuadro por los cuatro lados (con los bordes a la vista parece una tabla)
    yf = 13.
    cu = c.liso('cuerpo', '#2a2c30', .46, metal=.35, var=.05)
    tapa = c.liso('tapa', '#3b3e44', .36, metal=.65, var=.05)
    c.caja('cuerpo', (420, 26, 320), (0, yf + 13, 0), bisel=1.8, mats=(cu,), seg=8)
    A_FRENTE = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    ta = c.placa('tapa', c.rect_red(56, 52, 2.2), (), 1.6, .16, (tapa, tapa, tapa))
    c.poner(ta, (0, yf, -7), base=A_FRENTE)
    al = oculto(c.allen('allen', 1.15, .8, (neg, neg)))
    yt = yf - 1.6
    for x, z in [(sx * 25., z) for sx in (-1, 1) for z in (-30, -7, 16)] + [(-8.5, 16.8), (10.2, 16.8)]:
        visible(al, (x, yt, z), (90, 0, 0))
    chico = oculto(c.allen('allen_brida', .62, .5, (neg, neg)))
    bri = c.herramental('brida', base='#55595f', rug=.30, uso=.6)
    for x, z in ejes[1:]:
        o = c.torno('brida', [(2.1, -yt - .2), (6.4, -yt - .2), (6.4, -yt + 1.3), (3.5, -yt + 1.3), (3.5, -yt + 2.1), (2.1, -yt + 2.1)], 160, (bri,), .10, 5, cerrado=True)
        o.data.transform(A_FRENTE)
        c.poner(o, (x, 0, z))
        for i in range(6):
            q = rad(30 + 60 * i)
            visible(chico, (x + 5.0 * math.cos(q), yt - 1.3, z + 5.0 * math.sin(q)), (90, 0, 0))
    # el rodillo de arriba es el que baja a apretar: su eje corre en una guía vertical
    x, z = ejes[0]
    gu = c.placa('guia', c.rect_red(13.6, 21, 1.0), [c.rect_red(5.4, 15.5, .5)], 1.5, .12, (bri, bri, bri))
    c.poner(gu, (x, yt, z - 2.2), base=A_FRENTE)
    c.caja('patin', (5.2, 2.0, 7.4), (x, yt - .75, z), bisel=.16, mats=(pul,))
    for sx in (-1, 1):
        for q in (-11.2, 6.8):
            visible(chico, (x + sx * 4.9, yt - 1.5, z + q), (90, 0, 0))

    az, el = 30, 15
    c.encuadre('16x9', (9, 0, 5.5), 98, az, el, corr=(.16, .03), foco=(3, -4, -1))
    c.encuadre('4x5', (12, 0, 6), 64, az, el, corr=(0, .0), foco=(3, -4, -1))
    c.sinfin(az, z=-90, fondo=260, radio=110)
    c.estudio((4, 0, 0), az, el, 2.6, general=1.5, principal=8., recorte=26., atras=.7, base=.06, caras=[((0, -1, 0), 2.4, 10, .5), ((1, 0, 0), .6, 0, .7)])
    # luz fría escondida entre los rodillos y la máquina: se refleja en la cara de arriba de la planchuela y les
    # dibuja el borde a las tres ruedas. Es angosta a propósito: pareja en todo el largo, la barra parece papel
    pn = c.luz('panel', (0, 0, 0), 0, 0, 1, 58, 22, 2.3, c.FRIA, borde=1.)
    pn.matrix_world = Matrix(((1, 0, 0, 3), (0, 0, 1, 8.6), (0, -1, 0, 7), (0, 0, 0, 1)))
    return dict(exposicion=.55)


def guillotinado():
    esp = .3
    ac, ct, fl, _, osc, neg = basicos(rug=.32, claro=1.7, manchas=.4)
    cu = c.herramental('cuchilla', base='#8d9298', rug=.24, uso=.5)
    pul = c.herramental('filo_rectificado', base='#c6c9cd', rug=.17, uso=.2)
    ure = c.liso('uretano', '#1b1c1f', .5)

    # X corre a lo largo del filo. La chapa entra desde +Y; la tira ya cortada cae hacia -Y, hacia la cámara.
    x1 = 15.
    a_tira = 6.4
    c.placa('chapa', c.redondear([(-90, .0), (x1 - 1.2, .0), (x1 - 1.2, 62), (-90, 62)], [.05, .05, .3, .3], 4), (), esp, .014, (ac, ct, fl), z0=-esp)

    # la tira en el aire: vencida del lado libre, con la torsión y la comba que deja el corte
    nx, ny = 220, 18
    xa, xb = -88., x1 - 1.2
    V, F, idx = [], [], []
    b = .016
    perf = [(b / a_tira, 0), *[(j / ny, 0) for j in range(1, ny)], (1 - b / a_tira, 0), (1, b / esp), (1, 1 - b / esp), (1 - b / a_tira, 1), *[(j / ny, 1) for j in range(ny - 1, 0, -1)], (b / a_tira, 1), (0, 1 - b / esp), (0, b / esp)]
    k = len(perf)
    for i in range(nx + 1):
        x = xa + (xb - xa) * i / nx
        t = (xb - x) / 60.
        g = rad(33 - 13 * t)
        yb, zb = -2.1 + 1.1 * t, -2.5 + 1.5 * t - .9 * t * t
        for (v, w) in perf:
            y, z = -a_tira * v, -w * esp
            z += .10 * math.sin(math.pi * v)
            V.append((x, yb + y * math.cos(g) + z * math.sin(g), zb + y * math.sin(g) + z * math.cos(g)))
    for i in range(nx):
        for j in range(k):
            jj = (j + 1) % k
            F.append((i * k + j, i * k + jj, (i + 1) * k + jj, (i + 1) * k + j))
            idx.append(1 if abs(perf[j][1] - perf[jj][1]) > .5 else 0)
    F += [tuple(range(k))[::-1], tuple(range(nx * k, (nx + 1) * k))]
    idx += [1, 1]
    c.malla('tira', V, F, (ac, ct), idx, suave=30)

    def prisma(nombre, y0, y1, zinf, zsup, mats, bis=.05, x0=-92., xf=x1):
        v = [(x0, y0, zinf(x0)), (xf, y0, zinf(xf)), (xf, y1, zinf(xf)), (x0, y1, zinf(x0)), (x0, y0, zsup(x0)), (xf, y0, zsup(xf)), (xf, y1, zsup(xf)), (x0, y1, zsup(x0))]
        f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        o = c.malla(nombre, v, f, mats, suave=None)
        return c.biselar(o, bis, 3, 1 if len(mats) > 1 else -1)
    # cuchilla de arriba, inclinada: más cerca de la chapa hacia el fondo
    ang = math.tan(rad(2.3))
    zf = lambda x: 5.9 - (x1 - x) * ang
    prisma('cuchilla_sup', -1.95, -.012, lambda x: zf(x) + 1.55, lambda x: zf(x) + 7.4, (cu, fl), .03)
    prisma('cuchilla_filo', -2.1, -.012, zf, lambda x: zf(x) + 1.6, (pul, fl), .025)
    prisma('ariete', -3.6, 3.0, lambda x: zf(x) + 7.42, lambda x: zf(x) + 40, (osc, fl), .12)
    prisma('ariete_alma', .0, 2.6, lambda x: zf(x) + 2.4, lambda x: zf(x) + 7.5, (osc, fl), .06)
    al = oculto(c.allen('allen', 1.25, .45, (neg, neg)))
    for i in range(14):
        x = x1 - 4.2 - i * 7.6
        visible(al, (x, -1.95, zf(x) + 4.5), (90, 0, 0))
    prisma('cuchilla_inf', .02, 2.4, lambda x: -esp - 6.4, lambda x: -esp - .004, (cu, fl), .03)
    prisma('mesa', 2.42, 70, lambda x: -esp - 12, lambda x: -esp - .02, (osc, fl), .1)
    prisma('cama', .9, 60, lambda x: -40, lambda x: -esp - 6.42, (osc, fl), .14)
    for i in range(14):
        x = x1 - 4.2 - i * 7.6
        visible(al, (x, .02, -esp - 3.6), (90, 0, 0))
    for i in range(10):
        x = x1 - 5.0 - i * 8.6
        for nom, pf, mt in (('pison', [(0, .0), (1.70, .0), (1.85, .15), (1.85, .8), (0, .8)], ure),
                            ('pison_v', [(0, .78), (2.0, .78), (2.1, .9), (2.1, 1.9), (1.2, 2.2), (1.2, 12), (0, 12)], cu),
                            ('pison_c', [(1.22, 5.4), (2.6, 5.4), (2.75, 5.6), (2.75, 30), (1.22, 30)], osc)):
            o = c.torno(nom, pf, 96, (mt,), .06, 4)
            o.location = (x, 6.2, 0)

    piso = -15.
    for (dx, dy, dz, gx, gz) in ((0, -8, .17, 0, 2.5), (3, -12.5, .17, 0, -3), (-5, -9.6, .62, 4.5, 5), (1.5, -15.4, .55, -3.6, -1)):
        o = c.placa('tira_caida', c.redondear([(-80, -a_tira / 2), (x1 - 4, -a_tira / 2), (x1 - 4, a_tira / 2), (-80, a_tira / 2)], .05, 3), (), esp, .02, (ac, ct, fl), z0=-esp / 2)
        c.poner(o, (dx, dy, piso + dz), (gx, 0, gz))
    ms = c.herramental('piso', base='#2e3135', rug=.44, uso=.35)
    c.caja('piso', (240, 90, 4), (-20, -44, piso - 2), bisel=.2, mats=(ms, fl))

    az, el = 40, 19
    c.encuadre('16x9', (3.5, -2, -.9), 40, az, el, corr=(.13, .0), foco=(6, -.6, 0))
    c.encuadre('4x5', (4.4, -2, -.9), 25.5, az, el, corr=(0, .0), foco=(6, -.6, 0))
    c.sinfin(az, z=-60, fondo=190, radio=60)
    c.estudio((5, -3, 0), az, el, 1.35, principal=6., cenital=.9, recorte=26., atras=.45, izq=.55, base=.045, caras=[((0, -1, 0), 1.25, 14, .6), ((0, -.54, .84), 1.7, -6, .5), ((0, 0, 1), .8, -14, .5), ((1, 0, 0), .6, 0, .6)])
    # entra luz por debajo de la cuchilla: se ven los pisones y la cara de la chapa
    c.luz('garganta', (4, 9, 1), 180 - 12, 12, 60, 90, 16, 4.5, (.92, .96, 1), borde=.6)
    return dict(exposicion=0.)


def corte_plasma():
    e = c.E
    esp = 2.
    R = random.Random(6)

    yp = 5.2    # la antorcha avanzó hacia el fondo; el corte abre en el frente (y = 0)

    def termico(n, vec, uv):
        s = n.separar(vec)
        ru = n.ruido(vec, .7, 4, .6)
        d = n.m('ABSOLUTE', s[0])
        dy = n.m('MAXIMUM', n.m('SUBTRACT', s[1], yp), 0.)
        d = n.m('SQRT', n.m('ADD', n.m('MULTIPLY', d, d), n.m('MULTIPLY', dy, dy)))
        d = n.m('ADD', d, n.rango(ru, .3, .7, -.22, .22))
        t = n.m('DIVIDE', d, 1.75)
        col = n.rampa(t, [(0, (.05, .05, .055)), (.30, (.07, .09, .13)), (.42, (.06, .10, .24)), (.55, (.17, .09, .20)), (.68, (.33, .17, .07)), (.85, (.30, .24, .15)), (1, (.2, .21, .22))])
        return n.rango(t, .72, 1.02, .85, 0, suave=True), col, .36
    ac = c.acero('chapa', rug=.42, claro=1.25, cascarilla=.55, termico=termico)
    ct = c.canto('canto_plasma', base='#8f9196', rug=.34, paso=1.3, estria=2.6, grueso=.65, calor=.35)
    fl = c.filo('filo')

    k = .22
    fin = [(k * math.cos(a), yp + k * math.sin(a)) for a in [math.pi * i / 12 for i in range(1, 12)]]
    cont = [(-60, 0), (-k * 1.25, 0)] + [(-k, yp)] + [(x, y) for x, y in fin[::-1]] + [(k, yp), (k * 1.25, 0), (17, 0), (17, 40), (-60, 40)]
    r = [.1, .05] + [0] * (len(cont) - 7) + [0, .05, 1.2, .2, .1]
    c.placa('chapa', c.redondear(cont, r, 6), [c.circulo(3.2, 160, 9.6, 8.4)], esp, .05, (ac, ct, fl), z0=-esp)
    esc = c.liso('escoria', (.035, .032, .031), .55, metal=.7, bump=.03, bump_esc=.5)
    for i in range(170):
        x = R.uniform(-50, 16.5)
        if abs(x) < .5:
            continue
        s = R.uniform(.05, .15)
        o = c.torno('gota', [(0, -1), (.6, -.8), (1, -.1), (.7, .8), (0, 1)], 10, (esc,), 0, suave=80) if i == 0 else c.enlazar(bpy.data.objects.new('gota', bpy.data.objects['gota'].data))
        o.matrix_world = Matrix.Translation((x, .06, -esp - s * .35)) @ Matrix.Diagonal((s * R.uniform(1, 2.4), s * .8, s * R.uniform(.7, 1.7), 1))

    V, F, B = [], [], []
    n = 40
    for lado in (-1, 1):
        b0 = len(V)
        for i in range(n + 1):
            y = yp * i / n
            for z in (-.06, -esp + .02):
                V.append((lado * (k * (1.25 - .25 * i / n) - .006), y, z))
                B.append(.16 + .84 * (i / n) ** 2.4)
        for i in range(n):
            q = (b0 + 2 * i, b0 + 2 * i + 2, b0 + 2 * i + 3, b0 + 2 * i + 1)
            F.append(q if lado > 0 else q[::-1])
    c.malla('brasa', V, F, (c.emisor('brasa', (1, .3, .05), 16., 'brillo', c.CALOR),), suave=None, attr={'brillo': B})
    fr = [(k * .97 * math.cos(math.pi * i / 16), yp + k * .97 * math.sin(math.pi * i / 16)) for i in range(17)]
    V = [(x, y, z) for x, y in fr for z in (-.03, -esp + .02)]
    F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(16)]
    c.malla('frente_corte', V, F, (c.emisor('frente', (1., .80, .52), 130.),), suave=None)

    cob = c.liso('cobre', (.72, .30, .15), .28, metal=1., var=.2, bump=.0014, bump_esc=1.4)
    ret = c.liso('reten', '#1a1b1d', .42, bump=.003, bump_esc=1)
    lat = c.herramental('laton', base='#8b8f94', rug=.24)
    h = .55
    tz = [c.torno('escudo', [(.16, h + .4), (.16, h), (.62, h), (.80, h + .12), (1.55, h + 1.25), (1.75, h + 1.5), (1.75, h + 2.1), (1.4, h + 2.2)], 160, (cob,), .06, 5)]
    tz.append(c.torno('reten', [(1.5, h + 2.05), (2.05, h + 2.1), (2.35, h + 2.6), (2.35, h + 5.6), (2.1, h + 5.8), (1.5, h + 5.8)], 160, (ret,), .1, 5))
    est = [((2.40 + (.05 if i % 8 < 4 else -.05)) * math.cos(2 * math.pi * i / 256), (2.40 + (.05 if i % 8 < 4 else -.05)) * math.sin(2 * math.pi * i / 256)) for i in range(256)]
    tz.append(c.placa('grafila', est, (), 2.2, .08, (ret,), z0=h + 3.0))
    tz.append(c.torno('aro', [(1.6, h + 5.75), (2.2, h + 5.75), (2.2, h + 6.35), (1.6, h + 6.35)], 160, (lat,), .06, 4))
    tz.append(c.torno('cuerpo', [(1.6, h + 6.3), (1.95, h + 6.35), (1.95, h + 40), (0, h + 40)], 160, (lat,), .08, 4))
    for o in tz:
        c.poner(o, (0, yp, 0))

    c.poner(c.torno('arco', [(0, -.2), (.07, -.2), (.055, h * .5), (.09, h + .1), (0, h + .1)], 32, (c.emisor('nucleo', (.80, .90, 1.), 1500.),), .01, 2), (0, yp, 0))
    c.punto('luz_arco', (0, yp - .1, .32), 10., (.60, .76, 1.), .12)
    c.punto('luz_ranura', (0, yp - 1.6, -.9), 1.5, (1., .50, .16), .12)
    c.punto('luz_abajo', (0, yp - .6, -esp - 1.8), 5., (1., .46, .13), .5)

    # chispas pesadas, para abajo y hacia atrás del avance (hacia la cámara)
    piso = -17.
    o0 = (0, yp - .3, -esp)
    c.chispas('chispas', o0, (0, -.55, -1), 330, (240, 760), 30, expo=.014, vida=(.004, .085), grosor=.045, fuerza=80, piso=piso, semilla=3, estalla=.2)
    c.chispas('chorro', o0, (0, -.30, -1), 150, (420, 900), 11, expo=.010, vida=(.002, .03), grosor=.05, fuerza=120, piso=piso, semilla=8, estalla=.05)
    c.chispas('arriba', (0, yp - .15, .05), (.1, -.6, .7), 60, (80, 300), 60, expo=.010, vida=(.004, .05), grosor=.018, fuerza=70, piso=0., semilla=11, estalla=.15)
    pr = c.herramental('parrilla', base='#2d2a28', rug=.55, uso=.6)
    for x in (-38, -22, -8.5, 12.5):
        c.caja('lama', (.6, 60, 9), (x, 29, -esp - 4.55), bisel=.05, mats=(pr,))
    ms = c.herramental('cuba', base='#2a2c30', rug=.46, uso=.35)
    c.caja('cuba', (240, 160, 4), (-20, 30, piso - 2), bisel=.2, mats=(ms, fl))
    az, el = 26, 20
    c.humo('humo', (0, yp + .6, .3), az, el, 22, 20, 5, 1.8, fuerza=.32, radio=4., boca=1.6, semilla=5.)
    c.encuadre('16x9', (1.0, 1.0, -1.4), 38, az, el, corr=(.13, .03), foco=(0, yp - 1.8, .1))
    c.encuadre('4x5', (.6, 1.0, -1.6), 23.5, az, el, corr=(0, .03), foco=(0, yp - 1.8, .1))
    c.sinfin(az, z=-60, fondo=170, radio=60)
    c.estudio((1, 2, 0), az, el, 1.2, principal=2.4, cenital=.6, recorte=12., izq=.35, atras=.25, der=.3, cielo=.3, base=.02, pared=.8)
    e.brillo = dict(fino=.40, medio=.13, amplio=.06)
    return dict(exposicion=0.)


ESCENAS = {
    'corte-plasma': corte_plasma,
    'guillotinado': guillotinado,
    'punzonado': punzonado,
    'balancinado': balancinado,
    'curvado': curvado,
    'cilindrado': cilindrado,
    'rolado': rolado,
}
