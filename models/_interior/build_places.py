"""Name-sign fascia and till register, placed by viewer/src/interior/placeProps.ts and bookstoreProps.ts (places' own
furniture is authored per area in models/_interior/<area>/build.py).

    flatpak run org.blender.Blender -b --factory-startup --python models/_interior/build_places.py

Generic low-poly furniture: no logos or text (the viewer draws the name signs). Same pipeline and frame as
build_interior.py. Writes models/_interior/<name>.glb, places.blend (all models laid out for hand editing;
a rebuild overwrites it) and renders/places.png.
"""

import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import interiorkit as bi  # noqa: E402

PALETTE = {
    "wood": "B98A5A", "top": "DAD7D0", "steel": "B5B8BA", "steel_dk": "8E9295", "dark": "3A3D40", "black": "1A1A1A",
    "white": "F4F4F2", "screen": "3E6E8E", "lit": "E8E4D6", "red": "B5413A", "blue": "3F6C99", "green": "4C7A55",
    "yellow": "D9B145", "purple": "75598C", "orange": "D07C3C", "mat": "35383B", "seat": "5F6B78", "glass": "FFFFFF",
}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})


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


MODELS = (fascia, register)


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
