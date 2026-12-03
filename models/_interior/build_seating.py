"""Seating and planting seen in photos of particular rooms (docs/research/places.md), placed by
viewer/src/interior/roomProps.ts.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/path/models/_interior/build_seating.py

Generic low-poly furniture: no logos or text. Same pipeline and frame as build_interior.py (-Y = front, origin on the
floor at the centre of the footprint). Writes models/_interior/<name>.glb, seating.blend (all models laid out for hand
editing; a rebuild overwrites it) and renders/seating.png.
"""

import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_interior as bi  # noqa: E402
from build_places import bar, disc  # noqa: E402  (also loads that palette: top, steel, dark, black, white)

PALETTE = {
    "greige": "CFCBC0", "pad": "8A4636", "stool": "D9772B", "chrome_post": "C4C6C6",
    "bed": "6E6A63", "soil": "4A3B2E", "trunk": "7A5C40", "leaf_a": "3F6B35", "leaf_b": "5C8A42",
}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})


def solid(M, faces, colour):
    """Faces of a convex solid, each turned away from its centre."""
    pts = [Vector(p) for f in faces for p in f]
    mid = sum(pts, Vector()) / len(pts)
    for f in faces:
        q = [Vector(p) for p in f]
        M.face(q, colour, sum(q, Vector()) / len(q) - mid)


def spindle(M, a, b, side, up, colour):
    """Flattened octahedron from a to b, half width side and half thickness up at the middle: fronds, bushes."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    s = (d.cross(Vector((0, 0, 1))) if abs(d.z) < 0.99 else Vector((1, 0, 0))).normalized()
    u = s.cross(d)
    c = (a + b) / 2
    ring = [c + s * side, c + u * up, c - s * side, c - u * up]
    solid(M, [(end, ring[i], ring[(i + 1) % 4]) for end in (a, b) for i in range(4)], colour)


def shell(M, cy, away, z0, z1, r, colour, t=0.025):
    """Curved chair back: an arc of radius r about (0, cy), bulging toward y = away (+1 or -1)."""
    angles = [math.radians(a) for a in (-55, -20, 20, 55)]
    ring = lambda rr: [(rr * math.sin(a), cy + away * rr * math.cos(a)) for a in angles]
    inner, outer = ring(r - t), ring(r)
    at = lambda p, z: Vector((p[0], p[1], z))
    for i in range(3):
        mid = (angles[i] + angles[i + 1]) / 2
        out = Vector((math.sin(mid), away * math.cos(mid), 0))
        for pts, n in ((outer, out), (inner, -out)):
            M.face([at(pts[i], z0), at(pts[i + 1], z0), at(pts[i + 1], z1), at(pts[i], z1)], colour, n)
        for z, n in ((z0, -1), (z1, 1)):
            M.face([at(inner[i], z), at(inner[i + 1], z), at(outer[i + 1], z), at(outer[i], z)], colour, (0, 0, n))
    for i, side in ((0, -1), (3, 1)):
        a = angles[i]
        M.face([at(inner[i], z0), at(outer[i], z0), at(outer[i], z1), at(inner[i], z1)], colour,
               (side * math.cos(a), -side * away * math.sin(a), 0))


# ---------------------------------------------------------------- MacHall food court ----
def long_table(M):
    """Food court table, 1.8 m: grey-beige top with a dark edge, three backless round stools fixed to each side."""
    M.box(-0.9, 0.9, -0.38, 0.38, 0.705, 0.74, "dark")                          # edge band
    M.box(-0.87, 0.87, -0.35, 0.35, 0.735, 0.75, "greige")
    for x in (-0.55, 0.55):
        M.box(x - 0.03, x + 0.03, -0.03, 0.03, 0, 0.71, "dark")                 # legs
    M.box(-0.62, 0.62, -0.025, 0.025, 0.14, 0.19, "dark")                       # beam
    for x in (-0.6, 0, 0.6):
        M.box(x - 0.022, x + 0.022, -0.64, 0.64, 0.16, 0.2, "dark")             # arm under both stools
        for y in (-0.62, 0.62):
            M.box(x - 0.025, x + 0.025, y - 0.025, y + 0.025, 0.195, 0.43, "dark")
            disc(M, (x, y, 0.45), "z", 0.17, 0.05, "black")


# ---------------------------------------------------------------- KNA 102D ----
def stool_table(M):
    """Square charcoal table with four round grey swivel stools on arms of its steel frame, one per side (Good Earth
    Kinesiology photo, 2025)."""
    M.box(-0.4, 0.4, -0.4, 0.4, 0.71, 0.75, "dark")
    disc(M, (0, 0, 0.36), "z", 0.04, 0.7, "steel", n=8)                       # pedestal
    for a in (0, math.pi / 2):
        c, s = math.cos(a), math.sin(a)
        bar(M, (-0.62 * c, -0.62 * s, 0.22), (0.62 * c, 0.62 * s, 0.22), 0.045, "steel")
    for a in (0, math.pi / 2, math.pi, 3 * math.pi / 2):
        x, y = 0.62 * math.cos(a), 0.62 * math.sin(a)
        disc(M, (x, y, 0.11), "z", 0.025, 0.22, "steel", n=6)                 # foot under the arm end
        disc(M, (x, y, 0.33), "z", 0.025, 0.22, "steel", n=6)
        disc(M, (x, y, 0.465), "z", 0.18, 0.05, "mid", n=12)


# ---------------------------------------------------------------- EEEL 112 ----
def cafe_table(M):
    """Small low white-topped table with two white shell chairs: thin metal legs, red-brown seat pads."""
    disc(M, (0, 0, 0.015), "z", 0.22, 0.03, "steel_dk")
    disc(M, (0, 0, 0.37), "z", 0.03, 0.69, "steel")
    M.box(-0.325, 0.325, -0.325, 0.325, 0.71, 0.74, "white")
    for s in (-1, 1):
        cy = s * 0.6
        M.box(-0.21, 0.21, cy - 0.2, cy + 0.2, 0.42, 0.45, "white")
        M.box(-0.17, 0.17, cy - 0.16, cy + 0.16, 0.445, 0.47, "pad")
        for x in (-0.18, 0.18):
            for y in (-0.17, 0.17):
                M.box(x - 0.01, x + 0.01, cy + y - 0.01, cy + y + 0.01, 0, 0.425, "steel")
        shell(M, cy, s, 0.44, 0.82, 0.215, "white")


def high_table(M):
    """High table on a chrome post with two orange bar stools: low back, chrome pedestal, round base."""
    disc(M, (0, 0, 0.015), "z", 0.25, 0.03, "chrome_post")
    disc(M, (0, 0, 0.53), "z", 0.04, 1.01, "chrome_post")
    disc(M, (0, 0, 1.05), "z", 0.32, 0.04, "top", n=12)
    for s in (-1, 1):
        cy = s * 0.6
        disc(M, (0, cy, 0.012), "z", 0.2, 0.024, "chrome_post")
        disc(M, (0, cy, 0.385), "z", 0.03, 0.73, "chrome_post")
        disc(M, (0, cy, 0.3), "z", 0.13, 0.02, "chrome_post")                   # foot ring
        disc(M, (0, cy, 0.77), "z", 0.19, 0.06, "stool")
        shell(M, cy, s, 0.78, 0.98, 0.2, "stool")


def steel_counter(M):
    """Free-standing stainless bar-height counter unit, 2.4 m."""
    M.box(-1.14, 1.14, -0.27, 0.27, 0, 0.1, "dark")
    M.box(-1.17, 1.17, -0.31, 0.31, 0.095, 1.035, "steel_dk")
    M.box(-1.2, 1.2, -0.35, 0.35, 1.03, 1.07, "steel")


# ---------------------------------------------------------------- AD 109 ----
def bed(M, seed):
    """Planting bed 1.6 x 0.8 m with dense low bushes."""
    M.box(-0.8, 0.8, -0.4, 0.4, 0, 0.25, "bed")
    M.box(-0.75, 0.75, -0.35, 0.35, 0.22, 0.265, "soil")
    for k, x in enumerate((-0.55, -0.2, 0.18, 0.54)):
        y, h = (0.1, -0.12, 0.08, -0.06)[(k + seed) % 4], (0.45, 0.65, 0.35, 0.55)[(k + seed) % 4]
        spindle(M, (x, y, 0.24), (x, y, 0.26 + h), 0.23, 0.2, ("leaf_a", "leaf_b")[(k + seed) % 2])


def planter(M):
    """Planting bed with low bushes only."""
    bed(M, 0)


def palm(M):
    """Indoor palm about 3.2 m in a planting bed."""
    bed(M, 0)
    bar(M, (0, 0, 0.25), (0.05, 0.02, 2.65), 0.13, "trunk")
    top = Vector((0.05, 0.02, 2.62))
    for k in range(7):
        a = 2 * math.pi * k / 7
        out = Vector((math.cos(a), math.sin(a), 0))
        knee = top + out * 0.5 + Vector((0, 0, 0.4))
        leaf = ("leaf_a", "leaf_b")[k % 2]
        spindle(M, top, knee, 0.1, 0.025, leaf)
        spindle(M, knee - out * 0.08, top + out * 1.05 + Vector((0, 0, 0.05)), 0.13, 0.02, leaf)


def indoor_tree(M):
    """Broad-leaf indoor tree about 3 m in a planting bed."""
    bed(M, 1)
    bar(M, (0, 0, 0.25), (0, 0, 2.0), 0.11, "trunk")
    spindle(M, (0, 0, 1.55), (0, 0, 3.05), 0.7, 0.62, "leaf_a")
    spindle(M, (0.25, 0.1, 1.5), (0.3, 0.12, 2.6), 0.45, 0.45, "leaf_b")


MODELS = (long_table, stool_table, cafe_table, high_table, steel_counter, planter, palm, indoor_tree)


def main():
    for block in list(bpy.data.objects):
        bpy.data.objects.remove(block)
    mats = bi.materials()[:1]                                                  # no glass: one draw call each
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
    for i, obj in enumerate(objs):                                             # laid out in a grid, for editing and the overview
        obj.location = ((i % 4) * 2.8 - 4.2, -(i // 4) * 3.0 + 1.5, 0)
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = 1400, 900
    bi.render(cam, os.path.join(HERE, "renders", "seating.png"), (-4, -11, 8), (0, 0, 0.8), lens=45)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "seating.blend"), compress=True)
    for k, v in stats.items():
        print("SEATING", k, v["triangles"], v["bytes"])


main()
