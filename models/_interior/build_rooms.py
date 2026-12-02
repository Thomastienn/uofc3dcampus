"""Room fixtures (washroom stalls, toilets and basins, bottle refill stations), placed by
viewer/src/interior/roomProps.ts.

    flatpak run org.blender.Blender -b --factory-startup --python models/_interior/build_rooms.py

Generic low-poly fixtures: no logos or text. Same pipeline and frame as build_interior.py (-Y = front, origin on the
floor at the centre of the footprint). Instanced by the thousand, so a few boxes each. Writes
models/_interior/<name>.glb, rooms.blend (all models laid out for hand editing; a rebuild overwrites it) and
renders/rooms.png.
"""

import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_interior as bi  # noqa: E402

PALETTE = {"panel": "5F6B78", "porcelain": "F4F4F2", "counter": "DAD7D0", "mirror": "9FC4C8", "water": "3F6C99"}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})


def prism(M, cx, cy, rx, ry, z0, z1, colour, n=8):
    """Capped upright n-gon: bowls."""
    ring = [(cx + rx * math.cos(2 * math.pi * (k + 0.5) / n), cy + ry * math.sin(2 * math.pi * (k + 0.5) / n)) for k in range(n)]
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        M.face([(ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1)], colour, ((ax + bx) / 2 - cx, (ay + by) / 2 - cy, 0))
    for z, up in ((z0, -1), (z1, 1)):
        M.face([(x, y, z) for x, y in ring], colour, (0, 0, up))


def bowl(M, back):
    """Tank-type toilet whose tank's back face is at y = back."""
    M.box(-0.2, 0.2, back - 0.18, back, 0.38, 0.8, "porcelain")                    # tank
    M.box(-0.11, 0.11, back - 0.42, back - 0.14, 0, 0.39, "porcelain")             # pedestal
    prism(M, 0, back - 0.45, 0.18, 0.23, 0.34, 0.42, "porcelain")
    prism(M, 0, back - 0.46, 0.12, 0.16, 0.415, 0.428, "steel_dk")                 # opening


def toilet(M):
    bowl(M, 0.35)


def stall(M):
    """Cubicle 0.9 x 1.45 m: two side panels, pilasters, closed door, toilet inside."""
    for s in (-1, 1):
        x0, x1 = sorted((s * 0.425, s * 0.445))
        M.box(x0, x1, -0.705, 0.725, 0.15, 1.95, "panel")
        x0, x1 = sorted((s * 0.34, s * 0.449))
        M.box(x0, x1, -0.725, -0.69, 0, 2.05, "steel")                             # pilaster, on the floor
    M.box(-0.345, 0.345, -0.715, -0.7, 0.18, 1.92, "panel")                        # door
    M.box(0.24, 0.28, -0.735, -0.713, 1.0, 1.08, "chrome")                         # latch
    bowl(M, 0.7)


def basin(M):
    """Vanity module 0.75 m: counter, bowl, tap and mirror on a thin back panel."""
    M.box(-0.35, 0.35, 0.22, 0.25, 0, 1.9, "counter")                              # back panel
    M.box(-0.375, 0.375, -0.25, 0.23, 0.76, 0.86, "counter")
    prism(M, 0, -0.04, 0.2, 0.15, 0.855, 0.875, "porcelain")
    prism(M, 0, -0.04, 0.15, 0.1, 0.87, 0.882, "steel_dk")
    M.box(-0.02, 0.02, 0.14, 0.18, 0.855, 1.0, "chrome")                           # tap
    M.box(-0.015, 0.015, 0.04, 0.15, 0.97, 0.995, "chrome")
    M.box(-0.3, 0.3, 0.205, 0.225, 1.08, 1.82, "mirror")


def refill(M):
    """Wall bottle refill station: steel pedestal, basin, filler hood above."""
    M.box(-0.19, 0.19, -0.14, 0.18, 0, 0.9, "steel")
    M.box(-0.22, 0.22, -0.18, 0.19, 0.88, 0.98, "steel_dk")
    M.box(-0.19, 0.19, 0.08, 0.18, 0.97, 1.45, "steel")
    M.box(-0.16, 0.16, -0.06, 0.09, 1.33, 1.43, "water")                           # filler head
    M.box(-0.13, 0.13, 0.068, 0.085, 1.06, 1.26, "dark")                           # alcove face


MODELS = (stall, toilet, basin, refill)


def main():
    for block in list(bpy.data.objects):
        bpy.data.objects.remove(block)
    mats = bi.materials()[:1]                                                      # no glass: one draw call each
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
    for i, obj in enumerate(objs):                                                 # side by side, for editing and the overview
        obj.location = ((i - 1.5) * 1.6, 0, 0)
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = 1400, 800
    bi.render(cam, os.path.join(HERE, "renders", "rooms.png"), (-3.5, -6.5, 4), (0, 0, 0.8), lens=45)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "rooms.blend"), compress=True)
    for k, v in stats.items():
        print("ROOMS", k, v["triangles"], v["bytes"])


main()
