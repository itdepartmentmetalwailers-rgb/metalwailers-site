"""
Piezas armadas con comun.py: chapa plegada con agujeros, física de reposo, la pieza de muestra
(PIEZA.md + docs/src/cine/logo.json) y el dibujo técnico del plano.
"""
import hashlib
import json
import math
import os

import bpy
import numpy as np
from mathutils import Matrix, Vector

import comun as c
from comun import rad


def unir(obs, nombre=None):
    """Une mallas en un solo objeto (la textura 3D queda continua entre tramos)."""
    obs = [o for o in obs if o]
    a = obs[0]
    if len(obs) > 1:
        with bpy.context.temp_override(active_object=a, object=a, selected_objects=obs, selected_editable_objects=obs):
            bpy.ops.object.join()
    if nombre:
        a.name = nombre
    return a


def plegada(nombre, tramos, giros, largo, esp=.3, ri=.3, agujeros=None, mats=(), bisel=.022, r_esq=.6, contornos=None, n=16):
    """
    Chapa plegada con agujeros. tramos: largos planos (sin contar los pliegues); giros: ángulo de
    cada pliegue en grados (+ hacia la izquierda del avance). agujeros[i]: contornos en coordenadas
    (u a lo largo, v desde el inicio del tramo). contornos[i]: contorno propio del tramo, mismas coordenadas.

    Queda con el largo en X, el primer tramo arrancando en el origen y avanzando en +Y, la normal
    izquierda en +Z. Los planos y los pliegues son mallas aparte apenas encajadas (0,0002 cm) y después
    se unen: así cada agujero tiene bisel real sin pasar por booleanas.
    """
    agujeros = agujeros or {}
    contornos = contornos or {}
    obs = []
    p = Vector((0, 0))
    ang = 0.
    enc = .0002
    sol = .06
    M = len(tramos)
    for i, L in enumerate(tramos):
        t = Vector((math.cos(ang), math.sin(ang)))
        nn = Vector((-t.y, t.x))
        ini, fin = i == 0, i == M - 1
        if i in contornos:
            cont = contornos[i]
        else:
            rr = [r_esq if ini else 0, r_esq if ini else 0, r_esq if fin else 0, r_esq if fin else 0]
            cont = c.redondear([(-largo / 2, 0), (largo / 2, 0), (largo / 2, L), (-largo / 2, L)], rr, 10)
        o = c.placa(nombre, cont, agujeros.get(i, ()), esp, bisel, mats, z0=-esp / 2)
        # local (u, v, w) -> X=u, avance=v, normal=w
        o.data.transform(Matrix(((1, 0, 0, 0), (0, t.x, nn.x, p.x), (0, t.y, nn.y, p.y), (0, 0, 0, 1))))
        obs.append(o)
        p = p + t * L
        if i < M - 1:
            g = rad(giros[i])
            sg = 1 if g > 0 else -1
            rm = ri + esp / 2
            cen = p + nn * sg * rm
            ex, inn = [], []
            for k in range(n + 1):
                a = g * k / n
                ca, sa = math.cos(a), math.sin(a)
                rv = Vector((-nn.x * sg, -nn.y * sg))
                rv = Vector((rv.x * ca - rv.y * sa, rv.x * sa + rv.y * ca))
                ex.append(cen + rv * (rm + esp / 2 - enc))
                inn.append(cen + rv * (rm - esp / 2 + enc))
            t2 = Vector((math.cos(ang + g), math.sin(ang + g)))
            ex = [ex[0] - t * sol] + ex + [ex[-1] + t2 * sol]
            inn = [inn[0] - t * sol] + inn + [inn[-1] + t2 * sol]
            pol = [(q.x, q.y) for q in ex] + [(q.x, q.y) for q in reversed(inn)]
            if sg < 0:
                pol = pol[::-1]
            b = c.placa(nombre + '_p', pol, (), largo, bisel, (mats[1], mats[0], mats[2]) if len(mats) > 2 else mats[::-1], z0=-largo / 2)
            # perfil (y, z) y largo en X
            b.data.transform(c.PERFIL_A_X)
            if len(mats) > 1:
                # el orden de materiales del pliegue es otro: se reindexa al de las caras planas
                idx = np.empty(len(b.data.polygons), dtype=np.int32)
                b.data.polygons.foreach_get('material_index', idx)
                idx = np.where(idx == 0, 1, np.where(idx == 1, 0, idx))
                b.data.materials.clear()
                for x in mats:
                    b.data.materials.append(x)
                b.data.polygons.foreach_set('material_index', idx.astype(np.int32))
            obs.append(b)
            ang += g
            p = cen + Vector(((-nn.x * sg) * math.cos(g) - (-nn.y * sg) * math.sin(g), (-nn.x * sg) * math.sin(g) + (-nn.y * sg) * math.cos(g))) * rm
    return unir(obs, nombre)


def cordones_cartela(sx, x, esp, y, largo, alto, mats, z=.2, cateto=.25):
    """Filetes a los dos lados de una cartela: contra la base (hacia -Y) y contra el ala vertical (hacia +Z)."""
    obs = []
    for lado in (-1, 1):
        cara, d = sx * x + lado * esp / 2, Vector((lado, 0, 0))
        obs.append(c.cordon('filete', lambda s: (Vector((cara, y - .5 - s, z)), d, Vector((0, 0, 1))), largo, cateto, mats, paso=.17, n_por=8, nv=12, semilla=5 + lado))
        obs.append(c.cordon('filete', lambda s: (Vector((cara, y, z + .7 + s)), d, Vector((0, -1, 0))), alto, cateto, mats, paso=.17, n_por=8, nv=12, semilla=9 + lado))
    return obs


def asentar(activos, pasivos, cuadros=160, friccion=.55, rebote=.12, masa=.05, forma='CONVEX_HULL', fps=120):
    """Deja caer las piezas con física real y las congela donde quedaron. El reposo queda guardado en la caché."""
    sc = c.E.sc
    bpy.context.view_layer.update()
    firma = [[len(o.data.vertices)] + [round(x, 4) for f in o.matrix_world for x in f] for o in list(activos) + list(pasivos)]
    clave = hashlib.sha1(json.dumps([firma, cuadros, friccion, rebote, masa, forma, fps]).encode()).hexdigest()[:16]
    guardado = os.path.join(c.CACHE, f'reposo_{clave}.json')
    if os.path.exists(guardado):
        with open(guardado) as a:
            for o, m in zip(activos, json.load(a)):
                o.matrix_world = Matrix(m)
        return
    sc.gravity = (0, 0, -981)
    sc.render.fps = fps
    bpy.ops.rigidbody.world_add()
    rw = sc.rigidbody_world
    col = bpy.data.collections.new('fisica')
    sc.collection.children.link(col)
    rw.collection = col
    rw.substeps_per_frame = 12
    rw.solver_iterations = 30
    rw.point_cache.frame_start = 1
    rw.point_cache.frame_end = cuadros + 1
    for o in list(activos) + list(pasivos):
        col.objects.link(o)
    bpy.context.view_layer.update()
    for o in list(activos) + list(pasivos):
        rb = o.rigid_body
        act = o in activos
        rb.type = 'ACTIVE' if act else 'PASSIVE'
        rb.collision_shape = forma if act else ('MESH' if len(o.data.polygons) < 60000 else 'BOX')
        rb.friction = friccion
        rb.restitution = rebote
        rb.use_margin = True
        rb.collision_margin = .004
        if act:
            rb.mass = masa
            rb.linear_damping = .08
            rb.angular_damping = .25
    for f in range(1, cuadros + 1):
        sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    m = {o.name: o.evaluated_get(dg).matrix_world.copy() for o in activos}
    bpy.ops.rigidbody.world_remove()
    sc.frame_set(1)
    for o in list(activos) + list(pasivos):
        col.objects.unlink(o)
        if o.name not in sc.collection.objects:
            sc.collection.objects.link(o)
    for o in activos:
        o.matrix_world = m[o.name]
    bpy.data.collections.remove(col)
    os.makedirs(c.CACHE, exist_ok=True)
    with open(guardado, 'w') as a:
        json.dump([[list(f) for f in m[o.name]] for o in activos], a)


def logo():
    with open(os.path.join(c.AQUI, '..', 'docs', 'src', 'cine', 'logo.json')) as f:
        return json.load(f)


def letras(escala=20 / 230, r=.06):
    """Contornos de la M y la W en cm, centrados, con la y hacia arriba."""
    lg = logo()
    cx, cy = lg['centro']
    sal = []
    for k in 'MW':
        p = [((x - cx) * escala, -(y - cy) * escala) for x, y in lg[k]]
        a = sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))
        if a < 0:
            p = p[::-1]
        sal.append(c.redondear(p, r, 5))
    return sal


def palabra(escala=20 / 230, pasos=10):
    """Trazos cerrados de METALWAILERS a partir del path (M, L, C absolutos), en cm."""
    lg = logo()
    cx, cy = lg['centro']
    tk = lg['palabra'].replace(',', ' ').split()
    sub, cur, i, cmd = [], [], 0, None
    pos = (0, 0)
    while i < len(tk):
        if tk[i] in 'MLCZ':
            cmd = tk[i]
            i += 1
            if cmd == 'M' and cur:
                sub.append(cur)
                cur = []
            continue
        if cmd in 'ML':
            pos = (float(tk[i]), float(tk[i + 1]))
            cur.append(pos)
            i += 2
            if cmd == 'M':
                cmd = 'L'
        elif cmd == 'C':
            a = [float(x) for x in tk[i:i + 6]]
            i += 6
            p0, p1, p2, p3 = pos, a[:2], a[2:4], a[4:]
            for k in range(1, pasos + 1):
                t = k / pasos
                u = 1 - t
                cur.append(tuple(u ** 3 * p0[j] + 3 * u * u * t * p1[j] + 3 * u * t * t * p2[j] + t ** 3 * p3[j] for j in (0, 1)))
            pos = tuple(p3)
    if cur:
        sub.append(cur)
    sal = []
    for s in sub:
        p = []
        for x, y in s:
            q = ((x - cx) * escala, -(y - cy) * escala)
            if not p or math.hypot(q[0] - p[-1][0], q[1] - p[-1][1]) > .002:
                p.append(q)
        if math.hypot(p[0][0] - p[-1][0], p[0][1] - p[-1][1]) < .002:
            p.pop()
        if len(p) > 2:
            sal.append(p)
    return sal


def pieza_muestra(mats, mat_grabado, mats_aro=None, mat_cordon=None):
    """
    La pieza de PIEZA.md. Frente en el plano XZ mirando a -Y (cara exterior en y=0), centro del logo en el
    origen, alas hacia +Y. Devuelve el conjunto en un objeto vacío padre.
    """
    esp, ri = .3, .6
    A, H, P = 46., 52., 22.
    fuera = ri + esp
    plano = A - 2 * fuera
    ala = P - fuera
    ch = 1.2
    # perforado al tresbolillo: 4 columnas a 4 cm y 12 filas a 3,6 cm
    perf = []
    for i in range(12):
        for j in range(4):
            u = (i - 5.5) * 3.6
            v = ala / 2 + (j - 1.5) * 4. + (1. if i % 2 else -1.)
            perf.append((u, v))
    m, w = letras()
    # en el frente u es la altura (z) y v el ancho (x)
    gira = lambda pts: [(y, x + plano / 2) for x, y in pts]
    ag = {
        0: [c.circulo(1.2, 48, u, ala - v) for u, v in perf],
        1: [gira(m)[::-1], gira(w)[::-1]],
        2: [c.circulo(1.2, 48, u, v) for u, v in perf],
    }
    cont = {
        0: c.redondear([(-H / 2 + ch, 0), (H / 2 - ch, 0), (H / 2, ch), (H / 2, ala), (-H / 2, ala), (-H / 2, ch)], [.15, .15, .15, 0, 0, .15], 5),
        2: c.redondear([(-H / 2, 0), (H / 2, 0), (H / 2, ala - ch), (H / 2 - ch, ala), (-H / 2 + ch, ala), (-H / 2, ala - ch)], [0, 0, .15, .15, .15, .15], 5),
    }
    ob = plegada('pieza', [ala, plano, ala], [90, 90], H, esp, ri, ag, mats, .03, 0, cont, 24)
    # plegada(): largo en X, primer tramo en +Y con normal +Z. Se lleva a: largo en Z, frente mirando a -Y.
    # tramo 0 avanza +Y; después del pliegue el frente avanza +Z; la cara interior queda hacia -Y local.
    me = ob.data
    ys = [v.co.y for v in me.vertices]
    ymax = max(ys)
    zmed = (min(v.co.z for v in me.vertices) + max(v.co.z for v in me.vertices)) / 2
    # X local (largo) -> Z mundo; Z local -> X mundo; Y local (hacia el frente) -> -Y mundo
    me.transform(Matrix(((0, 0, 1, -zmed), (0, -1, 0, ymax), (1, 0, 0, 0), (0, 0, 0, 1))))
    if me.polygons and np.linalg.det(np.array([[0, 0, 1], [0, -1, 0], [1, 0, 0]])) < 0:
        me.flip_normals()
    obs = [ob]

    pal = palabra()
    gr = c.placa('grabado', pal[0], pal[1:], .004, .0004, (mat_grabado,), seg=1, z0=0)
    gr.data.transform(Matrix(((1, 0, 0, 0), (0, 0, -1, .0015), (0, 1, 0, 0), (0, 0, 0, 1))))
    obs.append(gr)

    ma = mats_aro or mats
    aro = c.torno('aro', [(19.7, 0), (20., 0), (20., 7.), (19.7, 7.)], 360, (ma[0], ma[1]), .03, 3,
                  indices=lambda r, z, dr, dz: 0 if dz > 1 else 1, cerrado=True)
    aro.data.transform(Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    obs.append(aro)
    per = 2 * math.pi * 20.
    co = c.cordon('cordon_aro', lambda s: (Vector((20 * math.cos(s / 20), 20 * math.sin(s / 20), 0)), Vector((math.cos(s / 20), math.sin(s / 20), 0)), Vector((0, 0, 1))),
                  per, .42, (mat_cordon or mats[0],), paso=.30, n_por=12, nv=16, cerrado=True)
    co.data.transform(Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    obs.append(co)
    return obs


class Lamina:
    """Dibujo de línea rasterizado con suavizado propio. Coordenadas en cm desde el centro de la hoja."""

    def __init__(self, ancho, alto, ppc=60):
        self.w, self.h, self.k = ancho, alto, ppc
        self.a = np.zeros((int(alto * ppc), int(ancho * ppc)), dtype=np.float32)

    def _zona(self, x0, y0, x1, y1, m):
        k = self.k
        i0 = max(0, int((min(x0, x1) - m + self.w / 2) * k))
        i1 = min(self.a.shape[1], int((max(x0, x1) + m + self.w / 2) * k) + 2)
        j0 = max(0, int((min(y0, y1) - m + self.h / 2) * k))
        j1 = min(self.a.shape[0], int((max(y0, y1) + m + self.h / 2) * k) + 2)
        if i1 <= i0 or j1 <= j0:
            return None
        X, Y = np.meshgrid((np.arange(i0, i1) + .5) / k - self.w / 2, (np.arange(j0, j1) + .5) / k - self.h / 2)
        return (slice(j0, j1), slice(i0, i1)), X, Y

    def _pinta(self, z, d, g, t=1.):
        v = np.clip((g / 2 - d) * self.k + .5, 0, 1) * t
        self.a[z] = np.maximum(self.a[z], v)

    def linea(self, x0, y0, x1, y1, g=.035, t=1., trazo=None):
        q = self._zona(x0, y0, x1, y1, g)
        if not q:
            return
        z, X, Y = q
        dx, dy = x1 - x0, y1 - y0
        L = math.hypot(dx, dy) or 1e-6
        s = ((X - x0) * dx + (Y - y0) * dy) / L
        d = np.hypot(X - x0 - np.clip(s, 0, L) * dx / L, Y - y0 - np.clip(s, 0, L) * dy / L)
        if trazo:
            on = np.zeros_like(s, dtype=bool)
            per = sum(trazo)
            f = np.mod(s, per)
            ac = 0
            for i, l in enumerate(trazo):
                if i % 2 == 0:
                    on |= (f >= ac) & (f < ac + l)
                ac += l
            d = np.where(on, d, 9.)
        self._pinta(z, d, g, t)

    def arco(self, cx, cy, r, a0=0, a1=360, g=.035, t=1., trazo=None):
        q = self._zona(cx - r, cy - r, cx + r, cy + r, g)
        if not q:
            return
        z, X, Y = q
        d = np.abs(np.hypot(X - cx, Y - cy) - r)
        a = np.mod(np.degrees(np.arctan2(Y - cy, X - cx)) - a0, 360)
        d = np.where(a <= (a1 - a0), d, 9.)
        if trazo:
            s = np.radians(a) * r
            d = np.where(np.mod(s, trazo[0] + trazo[1]) < trazo[0], d, 9.)
        self._pinta(z, d, g, t)

    def poli(self, pts, g=.035, t=1., cerrada=True, trazo=None):
        n = len(pts)
        for i in range(n if cerrada else n - 1):
            self.linea(*pts[i], *pts[(i + 1) % n], g, t, trazo)

    def flecha(self, x, y, ang, l=.62, a=.13):
        q = self._zona(x - l, y - l, x + l, y + l, .02)
        if not q:
            return
        z, X, Y = q
        ca, sa = math.cos(rad(ang)), math.sin(rad(ang))
        u = -((X - x) * ca + (Y - y) * sa)
        v = -(X - x) * sa + (Y - y) * ca
        d = np.maximum(np.abs(v) - a * u / l, np.maximum(-u, u - l))
        self._pinta(z, d + .5 / self.k, 1. / self.k)

    def cota(self, x0, y0, x1, y1, sep, g=.035):
        """Cota completa: líneas auxiliares, línea con flechas y el hueco donde iría la medida."""
        dx, dy = x1 - x0, y1 - y0
        L = math.hypot(dx, dy)
        tx, ty = dx / L, dy / L
        nx, ny = -ty, tx
        sg = 1 if sep > 0 else -1
        for (x, y) in ((x0, y0), (x1, y1)):
            self.linea(x + nx * .12 * sg, y + ny * .12 * sg, x + nx * (sep + .18 * sg), y + ny * (sep + .18 * sg), g, .85)
        a, b = (x0 + nx * sep, y0 + ny * sep), (x1 + nx * sep, y1 + ny * sep)
        self.linea(*a, *b, g, .85)
        an = math.degrees(math.atan2(ty, tx))
        self.flecha(*a, an + 180)
        self.flecha(*b, an)

    def imagen(self, nombre, papel=(.90, .89, .86), tinta=(.045, .055, .085)):
        h, w = self.a.shape
        t = np.clip(self.a, 0, 1)[..., None]
        px = np.ones((h, w, 4), dtype=np.float32)
        px[..., :3] = np.array(papel, dtype=np.float32) * (1 - t) + np.array(tinta, dtype=np.float32) * t
        im = bpy.data.images.new(nombre, w, h, alpha=False, float_buffer=False)
        im.colorspace_settings.name = 'sRGB'
        s = np.where(px <= .0031308, px * 12.92, 1.055 * np.power(np.maximum(px, 1e-6), 1 / 2.4) - .055)
        s[..., 3] = 1
        im.pixels.foreach_set(s.astype(np.float32).ravel())
        im.update()
        return im
