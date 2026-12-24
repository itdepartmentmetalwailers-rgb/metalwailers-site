"""Pintura a horno, familia de piezas, materiales y plano con pieza."""
import math
import random

import bpy
from mathutils import Matrix, Vector

import comun as c
import piezas as pz
from comun import rad


def pintura_a_horno():
    e = c.E

    # un solo material para toda la pieza: a la izquierda polvo recién aplicado, a la derecha ya curado
    m, n, b = c.material('pintura')
    vec = n.coord('Object', azar=False)
    s = n.separar(vec)
    borde = n.m('ADD', s[0], n.m('MULTIPLY', s[2], .10))
    borde = n.m('ADD', borde, n.rango(n.ruido(vec, .16, 4, .6), .3, .7, -3.2, 3.2))
    borde = n.m('ADD', borde, n.rango(n.ruido(vec, 1.6, 4, .65), .3, .7, -.55, .55))
    f = n.rango(borde, -1.5, 1.5, 0, 1, suave=True)          # 0 polvo, 1 curado
    ox = c.lin('#b03d0c')
    g = n.ruido(vec, .35, 4, .6)
    grumo = n.ruido(vec, 5.2, 5, .72)
    grano = n.ruido(vec, 46., 2, .6)
    piel = n.ruido(vec, 4.6, 2, .45)
    cur = n.v('SCALE', ox, escala=n.rango(g, .3, .7, .94, 1.07))
    pol = n.mezcla(n.rango(grumo, .35, .70, 0, 1), (.53, .175, .078), (.64, .25, .125))
    pol = n.mezcla(n.rango(grano, .52, .68, 0, .55), pol, (.72, .34, .20))
    n.pon(b.inputs['Base Color'], n.mezcla(f, pol, cur))
    n.pon(b.inputs['Roughness'], n.mezclaf(f, .96, n.rango(g, .3, .7, .20, .25)))
    n.pon(b.inputs['Specular IOR Level'], n.mezclaf(f, .12, .5))
    n.pon(b.inputs['Coat Weight'], n.m('MULTIPLY', f, .75))
    b.inputs['Coat Roughness'].default_value = .07
    n.pon(b.inputs['Sheen Weight'], n.m('MULTIPLY', n.m('SUBTRACT', 1., f), .35))
    b.inputs['Sheen Roughness'].default_value = .5
    b.inputs['Sheen Tint'].default_value = (1., .62, .42, 1)
    alto = n.m('ADD', n.m('MULTIPLY', n.m('ADD', n.m('MULTIPLY', grumo, .055), n.m('MULTIPLY', grano, .012)), n.m('SUBTRACT', 1., f)), n.m('MULTIPLY', piel, n.m('MULTIPLY', f, .0075)))
    bp = n.nodo('ShaderNodeBump', ent=dict(Strength=1., Distance=1., Height=alto))
    n.pon(b.inputs['Normal'], bp.outputs[0])
    n.pon(b.inputs['Coat Normal'], bp.outputs[0])
    gr = c.liso('grabado', (.035, .012, .006), .5)
    pz.pieza_muestra((m, m, m), gr, mat_cordon=m)

    # barra que cruza las dos alas por la segunda fila de agujeros, la más cercana al centro de gravedad,
    # y gancho en S al medio
    ac = c.herramental('gancho', base='#50545a', rug=.30)
    yb, zb = 4.45, 4.5 * 3.6 + 1.2 - .55
    c.barrer('barra', c.circulo(.55, 40), c.recta((-28, yb, zb), (28, yb, zb), 12), mats=(ac,), bisel=.12)
    base = Vector((0, yb, zb))
    s_ = []
    rr = 1.07
    for i in range(37):
        a = rad(140 + 220 * i / 36)
        s_.append(base + Vector((rr * math.cos(a), 0, rr * math.sin(a))))
    q0 = s_[-1].copy()
    for i in range(1, 14):
        t = i / 13
        s_.append(Vector((q0.x * (1 - t) ** 2, yb, q0.z + 12 * t)))
    s_.append(Vector((0, yb, q0.z + 60)))
    c.barrer('gancho', c.circulo(.5, 32), s_, arriba=(0, 1, 0), mats=(ac,), bisel=.1)

    # horno: boca de chapa con resistencias al fondo, lejos, para que el desenfoque las funda. Se arma en el
    # eje de la cámara para que el resplandor pase por el calado del MW.
    az, el = 32, 9
    padre = c.enlazar(bpy.data.objects.new('horno', None))
    acO = c.liso('horno', '#26282c', .46, metal=.4, var=.04)
    cal = c.emisor('resistencia', (1., .30, .045), 9., muestrear=True)
    par = c.liso('pared_horno', (.34, .22, .15), .6, metal=.5)
    y0, prof, an, al, cx, cz = 170., 300., 128., 136., 21., -3.
    h = []
    for nom, dim, loc in (('izq', (6, prof, al), (cx - an / 2, y0 + prof / 2, cz)), ('der', (6, prof, al), (cx + an / 2, y0 + prof / 2, cz)),
                          ('arr', (an, prof, 6), (cx, y0 + prof / 2, cz + al / 2)), ('aba', (an, prof, 6), (cx, y0 + prof / 2, cz - al / 2)), ('fondo', (an, 6, al), (cx, y0 + prof, cz))):
        h.append(c.caja('h_' + nom, dim, loc, bisel=.5, mats=(par,)))
    for nom, dim, loc in (('mi', (190, 14, al + 260), (cx - an / 2 - 92, y0 - 4, cz)), ('md', (60, 14, al + 260), (cx + an / 2 + 27, y0 - 4, cz)),
                          ('ma', (an + 10, 14, 60), (cx, y0 - 4, cz + al / 2 + 27)), ('mb', (an + 10, 14, 90), (cx, y0 - 4, cz - al / 2 - 42))):
        h.append(c.caja('h_' + nom, dim, loc, bisel=1.6, mats=(acO,), seg=5))
    for i in range(6):
        z = cz - al / 2 + 14 + i * 21.5
        h.append(c.barrer('resistencia', c.circulo(1.5, 16), c.recta((cx - an / 2 + 10, y0 + prof - 9, z), (cx + an / 2 - 10, y0 + prof - 9, z), 4), mats=(cal,), bisel=.3))
    for o in h:
        o.parent = padre
    c.poner(padre, (0, 0, 0), (0, 0, az))

    c.encuadre('16x9', (0, 6, 1.5), 118, az, el, corr=(.155, .0), foco=(4, -3, 0))
    c.encuadre('4x5', (2, 6, 2.0), 68, az, el, corr=(0, .0), foco=(4, -3, 0))
    c.sinfin(az, z=-190, fondo=620, radio=150, ancho=3000, alto=400)
    ob = Vector((0, 4, 0))
    c.luz('principal', ob, az - 56, 34, 230, 150, 130, 6.2, (1, .985, .96), borde=.75)
    # franja en la dirección espejo del frente: aparece nítida en lo curado y desaparece en el polvo
    c.luz('franja', (16.5, 0, 0), -az, -el, 220, 13, 210, 1.5, (1, .98, .95), borde=.55)
    c.luz('perfil', ob, az + 62, 16, 220, 30, 200, 1.5, (1, .93, .86), borde=.7)
    c.luz('horno', (12, 20, 0), 180 - 18, 6, 120, 120, 120, 3.6, (1., .47, .15), borde=.5)
    c.luz('recorte', ob, az + 140, 34, 190, 18, 170, 18., (1., .62, .34), borde=.4)
    # luz cálida adentro del cuerpo: sale por el MW y por el perforado
    c.punto('interior', (0, 12, 2), .55, (1., .52, .20), 4.)
    c.mundo(.05, [(az - 100, 25, 5., .5, c.NEUTRA), (az + 168, 30, 7., .35, c.TIBIA), (az + 60, 6, 7., .3, c.TIBIA)])
    e.brillo = dict(fino=.2, medio=.22, amplio=.16)
    return dict(exposicion=0.)


def familia_de_piezas():
    ac = c.acero('chapa', rug=.35, claro=1.75, manchas=.5)
    ac2 = c.acero('chapa2', rug=.30, claro=2.1, manchas=.35)
    ct = c.canto('canto')
    fl = c.filo('filo')
    ox = c.pintura_oxido('oxido')
    M = (ac, ct, fl)
    M2 = (ac2, ct, fl)

    gab = []
    gw, gh, gd = 21., 27., 12.
    cu = c.caja('gab', (gw, gd, gh), (0, 0, gh / 2), bisel=.28, mats=(ac2, ac2), seg=5)
    gab.append(cu)
    rej = [c.ranura(6.2, .5, 0, 7.6 - i * 1.15, 0, 10) for i in range(5)]
    pu = c.placa('puerta', c.rect_red(gw - 1.5, gh - 1.5, .5), rej + [c.circulo(.85, 48, -7.6, -1.2)], .22, .05, M2)
    pu.data.transform(Matrix(((1, 0, 0, 0), (0, 0, -1, -gd / 2 - .06), (0, 1, 0, gh / 2), (0, 0, 0, 1))))
    gab.append(pu)
    osc = c.liso('hueco', '#08090a', .7)
    fo = c.caja('fondo', (gw - 2.2, .02, gh - 2.2), (0, -gd / 2 - .02, gh / 2), bisel=.004, mats=(osc,), seg=1)
    gab.append(fo)
    ce = c.torno('cerradura', [(0, .5), (.52, .5), (.80, .42), (.84, .0), (0, 0)], 64, (c.herramental('cer', base='#90959b', rug=.2),), .05, 4)
    ce.matrix_world = Matrix.Translation((-7.6, -gd / 2 - .25, gh / 2 - 1.2)) @ Matrix.Rotation(rad(90), 4, 'X')
    gab.append(ce)
    padre = c.enlazar(bpy.data.objects.new('gabinete', None))
    for o in gab:
        o.parent = padre
    c.poner(padre, (16.0, 16.0, 0), (0, 0, -14))

    sop = pz.plegada('soporte', [9.0, 11.], [90], 12., .4, .4,
                     {0: [c.ranura(3.0, 1.1, -3.4, 4.0, rad(90)), c.ranura(3.0, 1.1, 3.4, 4.0, rad(90))], 1: [c.circulo(2.3, 96, 0, 5.6), c.circulo(.55, 40, -4.3, 9.2), c.circulo(.55, 40, 4.3, 9.2)]},
                     (ox, ox, ox), .03, 1.3)
    car = []
    for sx in (-1, 1):
        q = c.placa('cartela', c.redondear([(.3, 0), (6.2, 0), (6.2, .8), (.5, 7.4), (-.4, 7.4), (-.4, .7)], [.05, .15, .3, .3, .15, .05], 5), (), .4, .03, (ox, ox, ox), z0=-.2)
        q.data.transform(Matrix(((0, 0, 1, sx * 5.4), (-1, 0, 0, 9.0 + .0), (0, 1, 0, .2), (0, 0, 0, 1))))
        car += [q] + pz.cordones_cartela(sx, 5.4, .4, 9.4, 5.8, 6.3, (ox,))
    sop = pz.unir([sop] + car, 'soporte')
    c.poner(sop, (1.6, -9.4, .2), (0, 0, 22))

    def brida(re, ri, esp, nb, rb, rp, mats):
        return c.placa('brida', c.circulo(re, 220), [c.circulo(ri, 180)] + [c.circulo(rb, 48, rp * math.cos(rad(360 * i / nb + 11)), rp * math.sin(rad(360 * i / nb + 11))) for i in range(nb)], esp, .07, mats)
    b1 = brida(7.2, 3.6, 1.3, 8, .62, 5.5, M2)
    c.poner(b1, (15.2, -7.0, 0), (0, 0, 10))
    b2 = brida(5.0, 2.3, 1.0, 6, .5, 3.75, M2)
    c.poner(b2, (14.7, -6.6, 1.3), (0, 0, 40))

    perf = [c.circulo(.42, 36, (i - 8.5) * 1.3 + (.325 if j % 2 else -.325), 1.95 + j * 1.13) for j in range(11) for i in range(18)]
    tap = pz.plegada('tapa', [2.6, 15.2, 2.6], [90, 90], 26., .2, .25, {1: perf}, M, .018, .3)
    c.poner(tap, (-9.6, 13.2, .1), (0, 0, 190))

    tb = c.acero('cano', rug=.27, claro=2.2, manchas=.6)
    cam = [Vector((0, 0, 0)), Vector((0, 0, 3)), Vector((0, 0, 7.5))]
    R0 = 6.2
    for i in range(1, 49):
        a = rad(90 * i / 48)
        cam.append(Vector((R0 - R0 * math.cos(a), 0, 7.5 + R0 * math.sin(a))))
    cam += [cam[-1] + Vector((s, 0, 0)) for s in (2.5, 6.5)]
    t = c.tubo('cano', cam, 1.7, 1.45, arriba=(0, 1, 0), mats=(tb, ct), bisel=.04, seg=96)
    c.poner(t, (28.0, 2.6, .9), (0, 0, 196))
    b3 = brida(3.4, 1.72, .9, 4, .45, 2.6, M2)
    c.poner(b3, (28.0, 2.6, 0), (0, 0, 20))

    ra = 6.6
    aro = c.torno('aro', [(ra - .4, -1.5), (ra, -1.5), (ra, 1.5), (ra - .4, 1.5)], 260, (ac2, ct), .05, 4, indices=lambda r, z, dr, dz: 0 if dz > .5 else 1, cerrado=True)
    # eje del aro hacia el frente, volcado 14 grados hacia atrás
    c.poner(aro, (10.6, 6.6, ra * math.cos(rad(14)) + 1.5 * math.sin(rad(14)) + .02), (90 - 14, 0, -14))

    om = pz.plegada('omega', [2.6, 3.4, 4.2, 3.4, 2.6], [90, -90, -90, 90], 17., .25, .3,
                    {0: [c.circulo(.42, 32, -6, 1.3), c.circulo(.42, 32, 0, 1.3), c.circulo(.42, 32, 6, 1.3)], 4: [c.circulo(.42, 32, -6, 1.3), c.circulo(.42, 32, 0, 1.3), c.circulo(.42, 32, 6, 1.3)],
                     2: [c.ranura(4.4, 1.2, -3.6, 2.1), c.ranura(4.4, 1.2, 3.6, 2.1)]}, M, .022, .4)
    c.poner(om, (1.0, -23.5, .13), (0, 0, -16))
    es = pz.plegada('escuadra', [4.6, 4.6], [90], 5.2, .3, .3, {0: [c.circulo(.5, 40, 0, 2.4)], 1: [c.circulo(.5, 40, 0, 2.6)]}, M2, .025, .6)
    c.poner(es, (22.6, -17.0, .15), (0, 0, 34))

    az, el = 18, 23
    c.encuadre('16x9', (6.4, 0, 9.0), 80, az, el, corr=(.125, .0), foco=(2, -5, 5))
    c.encuadre('4x5', (6.0, 0, 9.4), 60, az, el, corr=(0, .0), foco=(2, -5, 5))
    c.sinfin(az, z=0, fondo=150, radio=45, alto=2)
    c.estudio((6, 0, 6), az, el, 2.2)
    return dict(exposicion=0.)


def materiales():
    # hierro laminado en caliente: cascarilla azulada oscura, mate y despareja
    hi = c.acero('hierro', base='#3b3f45', rug=.46, claro=.95, cascarilla=.8, manchas=1.5, aniso=.25, rayas=.6)
    hc = c.canto('hierro_canto', base='#7d8085', rug=.36, paso=.8, estria=1.4)
    hf = c.filo('hierro_filo', base='#8a8d92', rug=.32)
    # inoxidable cepillado: claro, con la veta larga
    ino = c.acero('inox', base='#c9cccf', rug=.26, claro=1., manchas=.22, aniso=.85, rayas=.4, grano=2.2)
    ic = c.canto('inox_canto', base='#e0e2e4', rug=.20, paso=1.3, estria=.6)
    iff = c.filo('inox_filo', base='#e6e8ea', rug=.18, uso=.2)

    def pila(x0, sentido, mats, espesores, sem, w=60):
        r = random.Random(sem)
        z = 0
        for i, t in enumerate(espesores):
            h = 70
            cont = c.redondear([(0, 0), (sentido * w, 0), (sentido * w, h), (0, h)] if sentido > 0 else [(sentido * w, 0), (0, 0), (0, h), (sentido * w, h)], .12, 4)
            o = c.placa('chapa', cont, (), t, min(.03, t * .2), mats, z0=0)
            c.poner(o, (x0 + r.uniform(-.30, .30), r.uniform(-.55, .45) + i * .16, z), (0, 0, r.uniform(-.7, .7)))
            z += t + .012
        return z
    zi = pila(-1.1, -1, (hi, hc, hf), (1.2, 1.2, .8, .8, .5, .5, .5, .3, .3), 3)
    zd = pila(1.1, 1, (ino, ic, iff), (1.0, 1.0, .6, .6, .6, .4, .4, .4, .2, .2, .2), 9, 15.5)

    def tubo_cuadrado(nombre, a, t, largo, mats, r=.35):
        o = c.placa(nombre, c.rect_red(a, a, r, n=8), [c.rect_red(a - 2 * t, a - 2 * t, max(.05, r - t), n=8)], largo, .025, mats, z0=-largo / 2, largo_como_cara=.0001, puntas=())
        return o

    def perfil(nombre, pts, r, largo, mats):
        return c.placa(nombre, c.redondear(pts, r, 6), (), largo, .025, mats, z0=-largo / 2, largo_como_cara=.0001, puntas=())
    # perfiles arriba: eje a lo largo de Y, puntas hacia la cámara
    A_Y = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    hz = c.acero('hierro_p', base='#3b3f45', rug=.46, claro=.95, cascarilla=.8, manchas=1.5, aniso=.25, rayas=.6)
    iz = c.acero('inox_p', base='#c9cccf', rug=.24, claro=1., manchas=.2, aniso=.85, rayas=.4, grano=2.2)
    Hm, Im = (hz, hc, hf), (iz, ic, iff)

    def upn(w, h, t):
        return [(0, 0), (w, 0), (w, h), (w - t, h), (w - t, t), (t, t), (t, h), (0, h)], [.05, .05, .15, .15, .4, .4, .15, .15]
    def y_en(o, x, y, z, g=0):
        c.poner(o, (x, y, z), (0, 0, g), A_Y)
    L = 58
    p, r = upn(6.4, 3.4, .5)
    y_en(perfil('upn', p, r, L, Hm), -9.4, L / 2 + 1.6, zi, 1.2)
    y_en(tubo_cuadrado('tubo_h', 4., .3, L, Hm), -13.6, L / 2 + 2.4, zi + 2.0, -.8)
    o = perfil('redondo', c.circulo(1.25, 96), 0, L, Hm)
    y_en(o, -17.9, L / 2 + 1.4, zi + 1.25, .5)
    o = perfil('redondo2', c.circulo(1.25, 96), 0, L, Hm)
    # tangente a la otra y con la punta a la misma altura: corrida, en perspectiva se pisan y parecen un corazón
    y_en(o, -20.403, L / 2 + 1.4, zi + 1.25, .5)
    y_en(tubo_cuadrado('tubo_i', 4., .2, L, Im, .3), 4.4, L / 2 + 1.8, zd + 2.0, .5)
    y_en(tubo_cuadrado('tubo_i2', 2.6, .2, L, Im, .25), 8.0, L / 2 + 2.9, zd + 1.3, -.4)
    t = c.tubo('cano_i', [Vector((0, y, 0)) for y in (0, 10, 30, L)], 1.7, 1.5, mats=(c.acero('inox_cano', base='#c9cccf', rug=.22, claro=1., manchas=.2, aniso=.8, rayas=.4, grano=2.), ic), bisel=.03, seg=128)
    c.poner(t, (11.7, 2.2, zd + 1.7), (0, 0, .4))

    az, el = 32, 24
    c.encuadre('16x9', (3, 2, 4.2), 42, az, el, corr=(.10, .0), foco=(2.4, .4, zi))
    c.encuadre('4x5', (2, 2, 4.4), 29, az, el, corr=(0, .0), foco=(2.4, .4, zi))
    c.sinfin(az, z=0, fondo=150, radio=45, alto=2)
    c.estudio((1, 2, 3), az, el, 1.35)
    return dict(exposicion=0.)


def dibujo_plano():
    """
    Plano genérico de la misma pieza plegada: vistas, desarrollo, isométrica y rótulo vacío. Sin texto.
    La vista de frente va donde la cámara la ve entera y en foco, al lado de la pieza real.
    """
    L = pz.Lamina(59.4, 42.0, 62)
    f, g = .105, .040
    eje, eje_c = (.7, .12, .12, .12), (.35, .1, .1, .1)
    L.poli([(-28.7, -20.0), (28.7, -20.0), (28.7, 20.0), (-28.7, 20.0)], f)
    L.poli([(10.2, -20.0), (28.7, -20.0), (28.7, -13.4), (10.2, -13.4)], f)
    for y in (-15.2, -16.8, -18.4):
        L.linea(10.2, y, 28.7, y, g)
    for x, y0, y1 in ((15.4, -20, -13.4), (21.2, -18.4, -13.4), (24.8, -20, -15.2)):
        L.linea(x, y0, x, y1, g)
    for i in range(1, 8):
        for s in (-1, 1):
            L.linea(-28.7 + i * 7.175, s * 20, -28.7 + i * 7.175, s * 20.45, g)
    for i in range(1, 6):
        for s in (-1, 1):
            L.linea(s * 28.7, -20 + i * 6.67, s * 29.15, -20 + i * 6.67, g)

    def frente(ox, oy, k):
        w, h = 12. * k, 9.4 * k
        L.poli(c.redondear([(ox - w / 2, oy - h / 2), (ox + w / 2, oy - h / 2), (ox + w / 2, oy + h / 2), (ox - w / 2, oy + h / 2)], [0, 0, 1.3 * k, 1.3 * k], 10), f)
        yc, r, xa, ya, ra = oy + .9 * k, 2.3 * k, 4.3 * k, oy + 3. * k, .55 * k
        L.arco(ox, yc, r, g=f)
        L.linea(ox - r - .8, yc, ox + r + .8, yc, g, 1, eje)
        L.linea(ox, yc - r - .8, ox, yc + r + .8, g, 1, eje)
        for s in (-1, 1):
            L.arco(ox + s * xa, ya, ra, g=f)
            L.linea(ox + s * xa - ra - .4, ya, ox + s * xa + ra + .4, ya, g, 1, eje_c)
            L.linea(ox + s * xa, ya - ra - .4, ox + s * xa, ya + ra + .4, g, 1, eje_c)
            for u in (5.2, 5.6):
                L.linea(ox + s * u * k, oy - h / 2 + .8 * k, ox + s * u * k, oy + 2.2 * k, g, .9, (.28, .14))
        L.linea(ox - w / 2, oy - h / 2 + .8 * k, ox + w / 2, oy - h / 2 + .8 * k, g, .9)
        L.cota(ox - w / 2, oy - h / 2, ox + w / 2, oy - h / 2, -1.5, g)
        L.cota(ox - w / 2, oy + h / 2, ox - w / 2, oy - h / 2, -1.5, g)
        L.cota(ox - xa, ya, ox + xa, ya, 2.9 * k, g)

    def planta(ox, oy, k):
        w, d = 12. * k, 8.8 * k
        L.poli(c.redondear([(ox - w / 2, oy - d / 2), (ox + w / 2, oy - d / 2), (ox + w / 2, oy + d / 2), (ox - w / 2, oy + d / 2)], [1.3 * k, 1.3 * k, 0, 0], 10), f)
        L.linea(ox - w / 2, oy + d / 2 - .8 * k, ox + w / 2, oy + d / 2 - .8 * k, g, .9)
        for s in (-1, 1):
            L.poli(c.ranura(3. * k, 1.1 * k, ox + s * 3.4 * k, oy - .4 * k, rad(90)), f)
            L.linea(ox + s * 3.4 * k, oy - 2.6 * k, ox + s * 3.4 * k, oy + 1.8 * k, g, 1, eje_c)
            for u in (5.2, 5.6):
                L.linea(ox + s * u * k, oy + d / 2, ox + s * u * k, oy - 1.8 * k, g, .9, (.28, .14))
        L.cota(ox + w / 2, oy - d / 2, ox + w / 2, oy + d / 2, -1.5, g)
        L.cota(ox - 3.4 * k, oy - .4 * k, ox + 3.4 * k, oy - .4 * k, 1.2, g)

    def lateral(ox, oy, k):
        h, t = 9.4 * k, .4 * k
        L.poli([(ox - t / 2, oy + h / 2), (ox + t / 2, oy + h / 2), (ox + t / 2, oy - h / 2 + 2 * t), (ox + t * 1.5, oy - h / 2 + t), (ox + 8.8 * k, oy - h / 2 + t),
                (ox + 8.8 * k, oy - h / 2), (ox + t * 1.5, oy - h / 2), (ox - t / 2, oy - h / 2 + 2 * t)], f)
        L.poli([(ox + t / 2, oy + 3. * k), (ox + 6.2 * k, oy - h / 2 + 3 * t), (ox + 6.2 * k, oy - h / 2 + t)], f, cerrada=False)
        L.cota(ox - t / 2, oy - h / 2, ox + 8.8 * k, oy - h / 2, -1.5, g)
        L.cota(ox - t / 2, oy + h / 2, ox - t / 2, oy - h / 2, -1.5, g)

    def desarrollo(ox, oy, k):
        a, b = 6. * k, 9.1 * k
        L.poli(c.redondear([(ox - a, oy - b), (ox + a, oy - b), (ox + a, oy + b), (ox - a, oy + b)], 1.3 * k, 8), f)
        for y in (-.45 * k, .45 * k):
            L.linea(ox - a, oy + y, ox + a, oy + y, g, 1, (.5, .16))
        L.arco(ox, oy + 5.2 * k, 2.3 * k, g=f)
        for s in (-1, 1):
            L.arco(ox + s * 4.3 * k, oy + 7.5 * k, .55 * k, g=f)
            L.poli(c.ranura(3. * k, 1.1 * k, ox + s * 3.4 * k, oy - 5. * k, rad(90)), f)
        L.cota(ox + a, oy - b, ox + a, oy + b, -1.4, g)
        L.cota(ox - a, oy + b, ox + a, oy + b, 1.4, g)

    def isometrica(ix, iy, k):
        def iso(x, y, z):
            return (ix + (x - y) * .866 * k, iy + ((x + y) * .5 + z) * k)
        a, d, H, T = 6., 8.8, 9.4, .4
        L.poli([iso(-a, 0, 0), iso(a, 0, 0), iso(a, 0, H - 1), iso(a - 1, 0, H), iso(-a + 1, 0, H), iso(-a, 0, H - 1)], f)
        L.poli([iso(-a, 0, 0), iso(-a, -d + 1, 0), iso(-a + 1, -d, 0), iso(a - 1, -d, 0), iso(a, -d + 1, 0), iso(a, 0, 0)], f, cerrada=False)
        L.poli([iso(-a, -d + 1, 0), iso(-a, -d + 1, -T), iso(-a + 1, -d, -T), iso(a - 1, -d, -T), iso(a, -d + 1, -T), iso(a, 0, -T), iso(a, 0, 0)], f, cerrada=False)
        for s in (-1, 1):
            L.poli([iso(s * 5.4, 0, 7.4), iso(s * 5.4, -6.2, .8), iso(s * 5.4, -6.2, 0)], f, cerrada=False)
            L.poli([iso(s * 3.4 + x, -5.2 + y, 0) for x, y in c.ranura(3., 1.1, 0, 0, rad(90))], f)
            L.poli([iso(s * 4.3 + x, 0, 7.7 + z) for x, z in c.circulo(.55, 36)], f)
        L.poli([iso(x, 0, 5.6 + z) for x, z in c.circulo(2.3, 72)], f)

    frente(-6.4, -10.4, .85)
    lateral(-25.0, -12.0, .85)
    planta(-6.4, 2.6, .85)
    desarrollo(-21.6, 8.4, .85)
    isometrica(13.5, 5.2, .92)
    return L


def calibre(mats):
    """Calibre pie de rey: regla con divisiones, cursor, mordazas y tornillo. Largo en +X, apoyado en z=0."""
    ac = mats[0]
    obs = []
    t = .34
    regla = [(-1.0, -4.0), (-.15, -4.2), (.02, -4.0), (.02, -.8), (23.2, -.8), (23.2, .8), (.02, .8), (.02, 1.7), (-.35, 2.9), (-.9, 1.9), (-1.6, .8), (-1.6, -.8), (-1.5, -2.2)]
    obs.append(c.placa('regla', c.redondear(regla, [.1, .1, .02, .12, .12, .12, .05, .05, .06, .2, .3, .5, .5], 6), (), t, .03, mats))
    ab = 5.2
    cur = [(ab + 1.0, -4.0), (ab + .15, -4.2), (ab, -4.0), (ab, -1.15), (ab, 1.15), (ab + .02, 1.7), (ab + .37, 2.9), (ab + .9, 1.9), (ab + 1.5, 1.25), (ab + 6.4, 1.25), (ab + 6.4, -1.15), (ab + 2.2, -1.35), (ab + 1.5, -2.2)]
    obs.append(c.placa('cursor', c.redondear(cur, [.1, .1, .02, .0, .0, .05, .06, .2, .3, .2, .2, .5, .5], 6), [c.redondear([(ab + 1.9, -.15), (ab + 5.9, -.15), (ab + 5.9, .62), (ab + 1.9, .62)], .10, 5)], .20, .03, mats, z0=t + .01))
    neg = c.liso('tinta', (.02, .021, .023), .45)
    V, F = [], []

    def raya(x, y0, y1, z, a=.012):
        k = len(V)
        V.extend([(x - a, y0, z), (x + a, y0, z), (x + a, y1, z), (x - a, y1, z)])
        F.append((k, k + 1, k + 2, k + 3))
    for i in range(0, 201):
        l = .50 if i % 10 == 0 else (.40 if i % 5 == 0 else .27)
        raya(1.2 + i * .1, -.76, -.76 + l, t + .0012, .016)
    for i in range(0, 129):
        l = .42 if i % 8 == 0 else (.32 if i % 4 == 0 else .2)
        raya(1.2 + i * .15875, .76 - l, .76, t + .0012, .014)
    for i in range(0, 21):
        raya(ab + 1.95 + i * .195, -.62 if i % 5 else -.72, -.18, t + .2112, .015)
    obs.append(c.malla('divisiones', V, F, (neg,), suave=None))
    mol = [((.42 + (.02 if i % 4 < 2 else -.02)) * math.cos(2 * math.pi * i / 128), (.42 + (.02 if i % 4 < 2 else -.02)) * math.sin(2 * math.pi * i / 128)) for i in range(128)]
    tr = c.placa('traba', mol, (), .8, .05, mats, z0=0)
    tr.matrix_world = Matrix.Translation((ab + 4.2, 1.22, t + .05)) @ Matrix.Rotation(rad(-90), 4, 'X')
    obs.append(tr)
    mol = [((.62 + (.025 if i % 4 < 2 else -.025)) * math.cos(2 * math.pi * i / 160), (.62 + (.025 if i % 4 < 2 else -.025)) * math.sin(2 * math.pi * i / 160)) for i in range(160)]
    ru = c.placa('rueda', mol, (), .36, .04, mats, z0=.06)
    ru.location = (ab + 5.4, -1.45, 0)
    obs.append(ru)
    obs.append(c.caja('sonda', (6.4, .16, .12), (25.6, 0, .2), bisel=.02, mats=(ac,)))
    padre = c.enlazar(bpy.data.objects.new('calibre', None))
    for o in obs:
        o.parent = padre
    return padre


def plano_y_pieza():
    im = dibujo_plano().imagen('plano')
    W, H = 59.4, 42.0
    nx, ny = 180, 128
    V, F, UV = [], [], []
    def alto(x, y):
        z = .035
        z += .16 * max(0, (x - 17) / 12.7) ** 2.4 * max(0, (y + 6) / 27) ** 1.4
        z += .55 * max(0, (-x - 19) / 10.7) ** 2.2 * max(0, (-y - 4) / 17) ** 2
        z += .020 * math.exp(-((x) / .35) ** 2) + .016 * math.exp(-((y - .6) / .35) ** 2)
        z += .012 * math.sin(x * .21 + .6) * math.sin(y * .17)
        return z + .012
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = -W / 2 + W * i / nx, -H / 2 + H * j / ny
            V.append((x, y, alto(x, y)))
            UV.append((i / nx, j / ny))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            F.append((a, a + 1, a + nx + 2, a + nx + 1))
    m, n, b = c.material('papel')
    vec = n.coord('Object', azar=False)
    tx = n.nodo('ShaderNodeTexImage', dict(image=im, interpolation='Cubic'))
    n.pon(tx.inputs['Vector'], n.nodo('ShaderNodeTexCoord').outputs['UV'])
    fib = n.ruido(vec, 9, 4, .7)
    n.pon(b.inputs['Base Color'], n.mezcla(1., tx.outputs['Color'], n.rampa(fib, [(.3, (.90, .90, .90)), (.7, (1, 1, 1))]), 'MULTIPLY'))
    b.inputs['Roughness'].default_value = .82
    b.inputs['Specular IOR Level'].default_value = .25
    bp = n.nodo('ShaderNodeBump', ent=dict(Strength=1., Distance=1., Height=n.m('MULTIPLY', fib, .004)))
    n.pon(b.inputs['Normal'], bp.outputs[0])
    pa = c.malla('papel', V, F, (m,), suave=60, uv=UV)
    sm = pa.modifiers.new('esp', 'SOLIDIFY')
    sm.thickness = .012
    sm.offset = -1
    c.poner(pa, (27.9, 3.4, 0), (0, 0, -12))

    ac = c.acero('chapa', rug=.33, claro=1.9, manchas=.4)
    ct = c.canto('canto')
    fl = c.filo('filo')
    M = (ac, ct, fl)
    cor = c.material_cordon('cordon')
    sop = pz.plegada('soporte', [9.0, 9.0], [90], 12., .4, .4,
                     {0: [c.ranura(3.0, 1.1, -3.4, 4.0, rad(90)), c.ranura(3.0, 1.1, 3.4, 4.0, rad(90))], 1: [c.circulo(2.3, 128, 0, 4.7), c.circulo(.55, 48, -4.3, 7.0), c.circulo(.55, 48, 4.3, 7.0)]},
                     M, .03, 1.3)
    car = []
    for sx in (-1, 1):
        q = c.placa('cartela', c.redondear([(.3, 0), (6.0, 0), (6.0, .8), (.5, 6.6), (-.4, 6.6), (-.4, .7)], [.05, .15, .3, .3, .15, .05], 5), (), .4, .03, M, z0=-.2)
        q.data.transform(Matrix(((0, 0, 1, sx * 5.4), (-1, 0, 0, 9.0), (0, 1, 0, .2), (0, 0, 0, 1))))
        car += [q] + pz.cordones_cartela(sx, 5.4, .4, 9.4, 5.6, 5.5, (cor,))
    sop = pz.unir([sop] + car, 'soporte')
    c.poner(sop, (7.6, -1.6, .29), (0, 0, 30))

    ino = c.acero('inox', base='#8d9196', rug=.25, claro=1., manchas=.25, aniso=.7, rayas=.5, grano=1.6)
    cal = calibre((ino, c.canto('inox_canto', base='#a4a8ad', rug=.22, estria=.4), c.filo('inox_filo', base='#d2d5d8', rug=.18, uso=.2)))
    c.poner(cal, (1.8, -10.6, .07), (0, 0, -12))

    ms = c.herramental('mesa', base='#292b2f', rug=.42, uso=.3)
    c.caja('mesa', (260, 170, 6), (0, 20, -3), bisel=.2, mats=(ms, fl))

    az, el = 14, 33
    c.encuadre('16x9', (8, -3.4, 3.3), 50, az, el, corr=(.10, .0), foco=(9, -6.0, 2), fstop=5.6)
    c.encuadre('4x5', (9.4, -3.2, 3.0), 35.5, az, el, corr=(-.02, .0), foco=(9, -6.0, 2), fstop=5.6)
    c.sinfin(az, z=-40, fondo=190, radio=60)
    c.estudio((7, -3, 2), az, el, 1.5, principal=5., cenital=1.2)
    # tela en la dirección espejo de lo horizontal, del tamaño justo para la base y el calibre: la mesa de la
    # izquierda queda afuera del reflejo y oscura
    c.luz('tela', (7, -3, 2), az + 175, el + 5, 126, 64, 46, .85, c.NEUTRA, borde=.9)
    # el ala vertical refleja la base, y la base esta caja: sin ella el fondo de la pieza queda negro
    c.luz('rebote', (7, -3, 2), 60 - az, el, 126, 84, 60, 1.9, c.NEUTRA, borde=.8)
    return dict(exposicion=0.)


ESCENAS = {
    'pintura-a-horno': pintura_a_horno,
    'familia-de-piezas': familia_de_piezas,
    'materiales': materiales,
    'plano-y-pieza': plano_y_pieza,
}
