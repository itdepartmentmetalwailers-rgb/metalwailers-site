#!/usr/bin/env python3
"""
Regenera las imágenes de la web de Metalwailers con Blender 4.2 LTS (Cycles), de a un Blender por vez
y los dos formatos de cada escena en el mismo proceso.

  python3 renders/hacer.py                      las 28 finales (1600x900 y 896x1120) y la hoja de contacto
  python3 renders/hacer.py plegado soldadura    sólo esas escenas (los dos formatos)
  python3 renders/hacer.py plegado --formato 4x5
  python3 renders/hacer.py --previa plegado     640 px con pocas muestras, en salida/previas/
  python3 renders/hacer.py --faltan             sólo las que no están en salida/
  python3 renders/hacer.py --contacto           sólo la hoja de contacto

MW_DISPOSITIVO=cpu renderiza en procesador (por defecto GPU con Metal).
La primera vez en GPU, macOS compila los kernels de Cycles: puede tardar y no es un cuelgue.
"""
import argparse
import os
import re
import subprocess
import sys
import time

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, 'salida')
BLENDER = os.environ.get('BLENDER', '/Applications/Blender.app/Contents/MacOS/Blender')
SLUGS = ['corte-laser', 'soldadura', 'plegado', 'pintura-a-horno', 'punzonado', 'cilindrado', 'familia-de-piezas',
         'corte-plasma', 'plano-y-pieza', 'materiales', 'guillotinado', 'curvado', 'balancinado', 'rolado']


def contacto():
    from PIL import Image
    alto, sep, fondo = 330, 14, (20, 21, 23)
    a169, a45 = round(alto * 16 / 9), round(alto * 4 / 5)
    celda = a169 + sep + a45
    cols = 2
    filas = (len(SLUGS) + cols - 1) // cols
    hoja = Image.new('RGB', (cols * celda + (cols + 1) * sep * 2, filas * (alto + sep * 2) + sep * 2), fondo)
    for i, s in enumerate(SLUGS):
        x = sep * 2 + (i % cols) * (celda + sep * 2)
        y = sep * 2 + (i // cols) * (alto + sep * 2)
        for f, w, dx in (('16x9', a169, 0), ('4x5', a45, a169 + sep)):
            r = os.path.join(SALIDA, f'{s}-{f}.png')
            if os.path.exists(r):
                hoja.paste(Image.open(r).convert('RGB').resize((w, alto), Image.LANCZOS), (x + dx, y))
    hoja.save(os.path.join(SALIDA, 'contacto.jpg'), quality=92)


def lanzar(cmd, **k):
    # Con la máquina al tope de procesos, abrir otro falla por un rato (EAGAIN): se espera en vez de cortar la fila.
    while True:
        try:
            return subprocess.call(cmd, **k)
        except BlockingIOError:
            time.sleep(10)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('slugs', nargs='*')
    p.add_argument('--formato', choices=['16x9', '4x5'])
    p.add_argument('--previa', action='store_true')
    p.add_argument('--faltan', action='store_true')
    p.add_argument('--contacto', action='store_true')
    p.add_argument('--sin-contacto', action='store_true')
    a = p.parse_args()
    if a.contacto:
        return contacto()
    malos = [s for s in a.slugs if s not in SLUGS]
    if malos:
        sys.exit(f'No existe: {", ".join(malos)}. Escenas: {", ".join(SLUGS)}')
    carpeta = os.path.join(SALIDA, 'previas') if a.previa else SALIDA
    os.makedirs(carpeta, exist_ok=True)
    fallas = []
    for s in a.slugs or SLUGS:
        fs = [f for f in ([a.formato] if a.formato else ['4x5', '16x9']) if not (a.faltan and os.path.exists(os.path.join(carpeta, f'{s}-{f}.png')))]
        if not fs:
            continue
        t = time.time()
        reg = os.path.join(carpeta, f'{s}.log')
        with open(reg, 'w') as lg:
            cod = lanzar([BLENDER, '-b', '-t', '8', '-P', os.path.join(AQUI, 'escenas.py'),
                          '--', s, ','.join(fs), 'previa' if a.previa else 'final', carpeta], stdout=lg, stderr=subprocess.STDOUT)
        with open(reg) as lg:
            hechas = re.findall(r'^LISTO \S+ (\S+) \S+ (\S+)', lg.read(), re.M)
        bien = cod == 0 and len(hechas) == len(fs)
        print(f'{s}: {", ".join(f"{f} {x} s" for f, x in hechas) or "nada"}{"" if bien else " | FALLO, ver " + reg} (total {time.time() - t:.0f} s)', flush=True)
        if bien:
            os.remove(reg)
        else:
            fallas.append(s)
    if not a.previa and not a.sin_contacto:
        contacto()
    if fallas:
        sys.exit('Fallaron: ' + ', '.join(fallas))


if __name__ == '__main__':
    main()
