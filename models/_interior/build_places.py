"""Fit-out of the campus places (food counters, shops, desks, gyms), placed by viewer/src/interior/placeProps.ts.

    flatpak run org.blender.Blender -b --factory-startup --python models/_interior/build_places.py

Generic low-poly furniture: no logos or text (the viewer draws the name signs). Same pipeline and frame as
build_interior.py. Writes models/_interior/<name>.glb, places.blend (all models laid out for hand editing;
a rebuild overwrites it) and renders/places.png.
"""

import json
import math
import os
import random
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_interior as bi  # noqa: E402

PALETTE = {
    "wood": "B98A5A", "top": "DAD7D0", "steel": "B5B8BA", "steel_dk": "8E9295", "dark": "3A3D40", "black": "1A1A1A",
    "white": "F4F4F2", "screen": "3E6E8E", "lit": "E8E4D6", "red": "B5413A", "blue": "3F6C99", "green": "4C7A55",
    "yellow": "D9B145", "purple": "75598C", "orange": "D07C3C", "mat": "35383B", "seat": "5F6B78", "glass": "FFFFFF",
}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})
GOODS = ("red", "blue", "green", "yellow", "purple", "orange", "white")


def bar(M, a, b, t, colour):
    """Square tube (side t) from a to b, capped."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    u = d.orthogonal().normalized()
    v = d.cross(u)
    ring = lambda p: [p + (u * i + v * j) * t / 2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    r0, r1 = ring(a), ring(b)
    for i in range(4):
        q = [r0[i], r0[(i + 1) % 4], r1[(i + 1) % 4], r1[i]]
        M.face(q, colour, sum(q, Vector()) / 4 - (a + b) / 2)
    M.face(r0, colour, -d)
    M.face(r1, colour, d)


def disc(M, c, axis, r, length, colour, n=8):
    """Capped prism about the x, y or z axis, centred at c: wheels, weight plates, table tops."""
    i = "xyz".index(axis)
    def ring(s):
        out = []
        for k in range(n):
            a = 2 * math.pi * (k + 0.5) / n
            p = list(c)
            p[i] += s * length / 2
            p[(i + 1) % 3] += r * math.cos(a)
            p[(i + 2) % 3] += r * math.sin(a)
            out.append(Vector(p))
        return out
    r0, r1 = ring(-1), ring(1)
    for k in range(n):
        q = [r0[k], r0[(k + 1) % n], r1[(k + 1) % n], r1[k]]
        M.face(q, colour, sum(q, Vector()) / 4 - Vector(c))
    for s, rr in ((-1, r0), (1, r1)):
        M.face(rr, colour, [s * (j == i) for j in range(3)])


# ---------------------------------------------------------------- food, shops ----
def counter(M):
    """Service counter, one metre module (the viewer stretches x): kick, wood front, pale worktop."""
    M.box(-0.5, 0.5, -0.27, 0.27, 0, 0.1, "dark")
    M.box(-0.5, 0.5, -0.31, 0.31, 0.095, 1.0, "wood")
    M.box(-0.5, 0.5, -0.36, 0.34, 0.995, 1.05, "top")


def fascia(M):
    """Sign band over a counter, one metre module, hung from the 3.6 m ceiling; the name sign goes on its front."""
    M.box(-0.5, 0.5, -0.05, 0.05, 2.45, 2.95, "dark")
    for x in (-0.46, 0.46):
        M.box(x - 0.008, x + 0.008, -0.008, 0.008, 2.945, 3.6, "steel_dk")


def register(M):
    M.box(-0.2, 0.2, -0.15, 0.15, 0, 0.1, "dark")
    bar(M, (0, 0.02, 0.09), (0, 0.04, 0.22), 0.04, "steel_dk")
    M.box(-0.17, 0.17, 0.015, 0.06, 0.2, 0.43, "dark")
    M.box(-0.15, 0.15, 0.058, 0.065, 0.22, 0.41, "screen")       # faces the cashier
    M.box(0.195, 0.285, -0.14, -0.05, 0, 0.05, "black")           # card reader


def menu(M):
    """Three lit menu panels on a back wall (blank bars, no text)."""
    for i, x in enumerate((-0.58, 0, 0.58)):
        M.box(x - 0.27, x + 0.27, 0.26, 0.31, 1.95, 2.4, "black")
        for k in range(4):
            z = 2.31 - k * 0.09
            M.box(x - 0.21, x + (0.2, 0.08, 0.17, 0.12)[(i + k) % 4], 0.252, 0.263, z, z + 0.035, "lit" if k else "yellow")
    for x in (-0.86, 0.86):
        M.box(x - 0.015, x + 0.015, 0.28, 0.305, 0.9, 2.2, "steel_dk")


def back_counter(M):
    M.box(-0.9, 0.9, -0.28, 0.28, 0, 0.86, "steel_dk")
    M.box(-0.91, 0.91, -0.31, 0.31, 0.855, 0.9, "steel")
    for x in (-0.45, 0, 0.45):
        M.box(x - 0.012, x + 0.012, -0.288, -0.278, 0.08, 0.8, "dark")


def kitchen(M):
    """Back line of a food stall, 1.8 m: griddle, fryer wells, warming shelf, menu panels."""
    back_counter(M)
    M.box(-0.8, -0.2, -0.24, 0.18, 0.895, 0.98, "dark")                        # griddle
    M.box(-0.78, -0.22, -0.22, 0.16, 0.975, 0.99, "black")
    for x in (0.0, 0.26):                                                      # fryer wells
        M.box(x, x + 0.2, -0.22, 0.14, 0.895, 1.02, "steel_dk")
        M.box(x + 0.03, x + 0.17, -0.19, 0.11, 1.015, 1.025, "yellow")
        bar(M, (x + 0.1, -0.19, 1.03), (x + 0.1, -0.31, 1.12), 0.025, "black")
    M.box(0.52, 0.86, -0.2, 0.2, 0.895, 1.32, "steel")                         # warmer
    M.box(0.55, 0.83, -0.208, -0.195, 0.95, 1.26, "orange")
    menu(M)


def coffee(M):
    """Back line of a cafe, 1.8 m: espresso machine, grinders, cup stacks, menu panels."""
    back_counter(M)
    M.box(-0.68, 0.02, -0.18, 0.2, 0.895, 1.3, "steel")
    M.box(-0.66, 0.0, -0.22, 0.17, 1.295, 1.34, "dark")
    M.box(-0.62, -0.04, -0.192, -0.178, 1.12, 1.24, "black")
    for x in (-0.5, -0.16):
        disc(M, (x, -0.2, 1.08), "z", 0.04, 0.06, "dark")
        disc(M, (x, -0.2, 0.935), "z", 0.035, 0.075, "white")
    for x in (0.22, 0.42):                                                     # grinders
        M.box(x - 0.07, x + 0.07, -0.08, 0.12, 0.895, 1.16, "dark")
        disc(M, (x, 0.02, 1.24), "z", 0.07, 0.17, "steel_dk")
    for x in (0.62, 0.72, 0.82):
        disc(M, (x, -0.05, 1.01), "z", 0.038, 0.23, "white")
    menu(M)


def pastry(M):
    """Glass pastry case that sits on a counter (origin at its base)."""
    M.box(-0.45, 0.45, -0.2, 0.2, 0, 0.06, "dark")
    for k, x in enumerate((-0.3, -0.1, 0.1, 0.3)):
        disc(M, (x, -0.05, 0.085), "z", 0.07, 0.06, ("yellow", "orange")[k % 2])
        disc(M, (x, 0.1, 0.2), "z", 0.06, 0.05, ("orange", "yellow")[k % 2])
    M.box(-0.43, 0.43, 0.03, 0.18, 0.162, 0.178, "steel")
    M.box(-0.44, 0.44, -0.19, 0.19, 0.055, 0.34, "glass", skip=("-z",), mat=1)
    for x in (-0.44, 0.44):
        M.box(x - 0.012, x + 0.012, 0.15, 0.185, 0.055, 0.35, "steel")


def table(M):
    """Indoor dining table with four chairs."""
    disc(M, (0, 0, 0.02), "z", 0.25, 0.04, "dark")
    disc(M, (0, 0, 0.38), "z", 0.04, 0.7, "steel_dk")
    disc(M, (0, 0, 0.74), "z", 0.45, 0.045, "top", n=12)
    for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        cx, cy = dx * 0.65, dy * 0.65
        M.box(cx - 0.2, cx + 0.2, cy - 0.2, cy + 0.2, 0.43, 0.47, "seat")
        for sx in (-0.16, 0.16):
            for sy in (-0.16, 0.16):
                M.box(cx + sx - 0.015, cx + sx + 0.015, cy + sy - 0.015, cy + sy + 0.015, 0, 0.435, "dark")
        bx, by = cx + dx * 0.19, cy + dy * 0.19
        M.box(bx - (0.015 if dx else 0.19), bx + (0.015 if dx else 0.19), by - (0.015 if dy else 0.19), by + (0.015 if dy else 0.19), 0.465, 0.85, "seat")


def shelf(M):
    """Double-sided retail shelving, 1.2 m, boxed goods."""
    rnd = random.Random(3)
    M.box(-0.6, 0.6, -0.02, 0.02, 0, 1.6, "steel_dk")
    for x in (-0.6, 0.6):
        M.box(x - 0.015, x + 0.015, -0.27, 0.27, 0, 1.55, "steel")
    for z in (0.12, 0.5, 0.88, 1.26):
        M.box(-0.595, 0.595, -0.26, 0.26, z - 0.03, z, "top")
        for side in (-1, 1):
            x = -0.55
            while x < 0.45:
                w, h = rnd.uniform(0.1, 0.2), rnd.uniform(0.14, 0.28)
                y0, y1 = sorted((side * 0.04, side * 0.23))
                M.box(x, x + w, y0, y1, z - 0.004, z + h, rnd.choice(GOODS), skip=("-z",))
                x += w + 0.04


def rack(M):
    """Clothing rail, 1.4 m, hung garments."""
    for x in (-0.68, 0.68):
        bar(M, (x, 0, 0.03), (x, 0, 1.62), 0.045, "steel")
        M.box(x - 0.04, x + 0.04, -0.28, 0.28, 0, 0.05, "dark")
    bar(M, (-0.7, 0, 1.6), (0.7, 0, 1.6), 0.035, "steel")
    for k in range(9):
        x = -0.56 + k * 0.14
        M.box(x - 0.025, x + 0.025, -0.22, 0.22, 0.85, 1.5, GOODS[k % len(GOODS)])
        bar(M, (x, 0, 1.49), (x, 0, 1.59), 0.015, "steel_dk")


def bookshelf(M):
    """Library stack, 1 m, two metres high, books both sides."""
    rnd = random.Random(11)
    M.box(-0.5, 0.5, -0.015, 0.015, 0, 1.985, "wood")
    for x in (-0.5, 0.5):
        M.box(x - 0.018, x + 0.018, -0.2, 0.2, 0, 2.02, "wood")
    for z in (0.1, 0.48, 0.86, 1.24, 1.62, 2.0):
        M.box(-0.495, 0.495, -0.19, 0.19, z - 0.03, z, "wood")
        if z == 2.0:
            continue
        for side in (-1, 1):
            x = -0.46
            while x < 0.36:
                w, h = rnd.uniform(0.07, 0.14), rnd.uniform(0.22, 0.31)
                y0, y1 = sorted((side * 0.03, side * 0.17))
                M.box(x, x + w, y0, y1, z - 0.004, z + h, rnd.choice(GOODS), skip=("-z",))
                x += w + 0.006


def desk(M):
    """Service desk, 1.8 m: front panel, worktop, monitor and the staff chair behind."""
    M.box(-0.86, 0.86, -0.32, -0.26, 0, 1.05, "wood")
    M.box(-0.9, 0.9, -0.38, -0.2, 1.045, 1.09, "top")
    M.box(-0.87, 0.87, -0.265, 0.3, 0.72, 0.755, "top")
    for x in (-0.84, 0.84):
        M.box(x - 0.025, x + 0.025, -0.262, 0.28, 0, 0.725, "wood")
    bar(M, (0.3, 0, 0.75), (0.3, 0, 0.9), 0.04, "dark")
    M.box(0.06, 0.54, -0.035, -0.005, 0.88, 1.17, "dark")
    M.box(0.08, 0.52, -0.008, 0.003, 0.9, 1.15, "screen")
    disc(M, (-0.3, 0.65, 0.04), "z", 0.24, 0.05, "dark")
    bar(M, (-0.3, 0.65, 0.05), (-0.3, 0.65, 0.46), 0.05, "steel_dk")
    M.box(-0.52, -0.08, 0.44, 0.86, 0.45, 0.52, "seat")
    M.box(-0.5, -0.1, 0.82, 0.88, 0.515, 1.0, "seat")


# ------------------------------------------------------------------------ gym ----
def treadmill(M):
    M.box(-0.4, 0.4, -0.9, 0.9, 0, 0.18, "steel_dk")
    M.box(-0.28, 0.28, -0.55, 0.86, 0.175, 0.2, "black")
    M.box(-0.39, 0.39, -0.89, -0.6, 0.175, 0.3, "dark")
    for x in (-0.34, 0.34):
        bar(M, (x, -0.7, 0.25), (x, -0.82, 1.25), 0.06, "steel")
        bar(M, (x, -0.8, 1.0), (x, -0.25, 1.0), 0.045, "dark")
    M.box(-0.36, 0.36, -0.9, -0.76, 1.2, 1.45, "dark")
    M.box(-0.2, 0.2, -0.765, -0.752, 1.24, 1.41, "screen")


def bike(M):
    for y in (-0.5, 0.5):
        M.box(-0.28, 0.28, y - 0.05, y + 0.05, 0, 0.07, "dark")
    bar(M, (0, -0.5, 0.05), (0, 0.5, 0.05), 0.06, "steel_dk")
    disc(M, (0, -0.28, 0.36), "x", 0.3, 0.09, "red", n=12)
    bar(M, (0, -0.28, 0.35), (0, 0.15, 0.35), 0.08, "dark")
    bar(M, (0, 0.15, 0.06), (0, 0.32, 0.9), 0.07, "dark")
    M.box(-0.1, 0.1, 0.2, 0.46, 0.88, 0.95, "black")
    bar(M, (0, -0.32, 0.4), (0, -0.46, 1.1), 0.06, "dark")
    bar(M, (-0.25, -0.47, 1.1), (0.25, -0.47, 1.1), 0.045, "black")
    bar(M, (-0.18, 0.08, 0.3), (0.18, 0.08, 0.3), 0.04, "steel")


def barbell(M, y, z, half=1.0):
    bar(M, (-half, y, z), (half, y, z), 0.035, "steel")
    for s in (-1, 1):
        disc(M, (s * (half - 0.16), y, z), "x", 0.22, 0.07, "black", n=10)
        disc(M, (s * (half - 0.09), y, z), "x", 0.16, 0.05, "red", n=10)


def power_rack(M):
    for x in (-0.6, 0.6):
        for y in (-0.55, 0.55):
            bar(M, (x, y, 0), (x, y, 2.25), 0.08, "red")
        bar(M, (x, -0.55, 2.22), (x, 0.55, 2.22), 0.07, "dark")
        bar(M, (x, -0.55, 0.05), (x, 0.55, 0.05), 0.07, "dark")
        bar(M, (x, -0.55, 0.85), (x, 0.55, 0.85), 0.05, "steel_dk")
    for y in (-0.55, 0.55):
        bar(M, (-0.6, y, 2.18), (0.6, y, 2.18), 0.06, "dark")
    barbell(M, -0.6, 1.4)


def bench_press(M):
    M.box(-0.15, 0.15, -0.45, 0.75, 0.4, 0.5, "black")
    for y in (-0.3, 0.65):
        bar(M, (0, y, 0.02), (0, y, 0.41), 0.07, "steel_dk")
        M.box(-0.25, 0.25, y - 0.04, y + 0.04, 0, 0.05, "dark")
    for x in (-0.45, 0.45):
        bar(M, (x, -0.38, 0.02), (x, -0.38, 1.05), 0.07, "dark")
        M.box(x - 0.06, x + 0.06, -0.62, -0.14, 0, 0.05, "dark")
    barbell(M, -0.42, 1.07, 0.85)


def dumbbells(M):
    """Two-tier dumbbell rack, 2 m."""
    for x in (-0.95, 0.95):
        bar(M, (x, 0.2, 0.02), (x, 0.05, 0.9), 0.07, "dark")
        M.box(x - 0.05, x + 0.05, -0.28, 0.3, 0, 0.05, "dark")
    for y, z in ((-0.08, 0.45), (0.06, 0.82)):
        bar(M, (-0.97, y, z), (0.97, y, z), 0.07, "steel_dk")
        for k in range(6):
            x, r = -0.75 + k * 0.3, 0.06 + k * 0.007
            bar(M, (x, y - 0.13, z + 0.03 + r), (x, y + 0.13, z + 0.03 + r), 0.03, "steel")
            for s in (-0.12, 0.12):
                disc(M, (x, y + s, z + 0.03 + r), "y", r, 0.07, "black")


def hoop(M):
    """Portable basketball hoop; the rim (3.05 m) reaches out toward -Y."""
    M.box(-0.55, 0.55, 0.2, 1.5, 0, 0.35, "blue")
    bar(M, (0, 0.9, 0.3), (0, 0.45, 2.7), 0.18, "dark")
    bar(M, (0, 0.46, 2.65), (0, -0.28, 3.2), 0.12, "dark")
    M.box(-0.9, 0.9, -0.34, -0.29, 2.9, 3.55, "white")
    for x0, x1, z0, z1 in ((-0.3, 0.3, 3.05, 3.09), (-0.3, 0.3, 3.46, 3.5), (-0.3, -0.26, 3.088, 3.462), (0.26, 0.3, 3.088, 3.462)):
        M.box(x0, x1, -0.348, -0.338, z0, z1, "red")
    n, cy, r = 10, -0.59, 0.23
    pts = [(r * math.cos(2 * math.pi * k / n), cy + r * math.sin(2 * math.pi * k / n), 3.05) for k in range(n)]
    for a, b in zip(pts, pts[1:] + pts[:1]):
        bar(M, a, b, 0.025, "orange")
    bar(M, (0, -0.34, 3.05), (0, cy + r, 3.05), 0.05, "orange")


def climb(M):
    """Climbing wall panel, 2 m wide, standing against a wall: coloured holds, floor mat in front."""
    rnd = random.Random(5)
    M.box(-1.0, 1.0, 0.05, 0.2, 0, 3.5, "top")
    M.box(-1.0, 1.0, -0.9, 0.06, 0, 0.25, "blue")
    for row in range(10):
        for col in range(5):
            x = -0.8 + col * 0.4 + rnd.uniform(-0.12, 0.12)
            z = 0.42 + row * 0.31 + rnd.uniform(-0.08, 0.08)
            disc(M, (x, 0.02, z), "y", rnd.uniform(0.035, 0.075), 0.07, rnd.choice(GOODS[:6]), n=6)


MODELS = (counter, fascia, register, kitchen, coffee, pastry, table, shelf, rack, bookshelf, desk,
          treadmill, bike, power_rack, bench_press, dumbbells, hoop, climb)


def main():
    for block in list(bpy.data.objects):
        bpy.data.objects.remove(block)
    mats = bi.materials()
    cam = bi.render_setup()
    stats, objs = {}, []
    for build in MODELS:
        M = bi.Mesh()
        build(M)
        obj = bi.finish(M, build.__name__, mats)
        path = os.path.join(HERE, f"{build.__name__}.glb")
        bi.export(obj, path)
        stats[build.__name__] = bi.check(path)
        objs.append(obj)
    for i, obj in enumerate(objs):                                     # laid out in a grid, for editing and the overview
        obj.location = ((i % 6) * 2.8 - 7, -(i // 6) * 3.2 + 3.2, 0)
    bpy.data.objects["floor"].scale = (3, 3, 1)
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = 1800, 1100
    bi.render(cam, os.path.join(HERE, "renders", "places.png"), (-8, -19, 15), (0, 0, 0.8), lens=42)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "places.blend"), compress=True)
    for k, v in stats.items():
        print("PLACES", k, v["triangles"], v["bytes"])


if __name__ == "__main__":
    main()
