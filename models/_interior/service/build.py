"""Service-area fixtures (libraries, offices), from the photos in data/interiors/service.json refs.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/path/models/_interior/service/build.py

Doucette Library (EDC 370) pieces are from the Google Maps photosphere (gm_dou in the place's refs): curved service
desk, rounded-triangle study tables and their chairs. Colours sampled from it (magick -crop ... -scale 1x1), lifted a
little where the photo is dim. Sizes: desk 1.05 m to the ledge, tables 0.74 m, chairs scaled from the tables.
Same frame and pipeline as ../build_interior.py (+X across, -Y front, +Z up, origin on the floor).
Writes <name>.glb here, service.blend (all models laid out for hand editing; a rebuild overwrites it) and renders/.
"""

import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import build_interior as bi  # noqa: E402

PALETTE = {
    "dou_wood": "C1A84C",    # desk front (photo C1A84C)
    "dou_ledge": "C9BA85",   # desk top ledge (photo C9BA85)
    "dou_red": "9A2018",     # band under the ledge (photo 690606-824623, dim)
    "dou_shade": "4A3E22",   # inside the open shelf cubbies
    "dou_top": "70818B",     # table top (photo 70818B)
    "dou_navy": "1C2236",    # chairs (photo 0D0F1C, dim)
    "dou_leg": "2A2C30",     # table pedestal, chair legs
}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})


def strip(M, pts, z0, z1, colour, side):
    """Vertical faces along a polyline of (x, y) points; side +1/-1 picks which way they face (-Y for the front)."""
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        nx, ny = by - ay, -(bx - ax)  # +1 = right-hand side walking a->b (-Y for a left-to-right front)
        M.face([(ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1)], colour, (nx * side, ny * side, 0))


def band(M, front, back, z, colour):
    """Horizontal faces at height z between two polylines (front, back), facing up."""
    for (a, b), (c, d) in zip(zip(front, front[1:]), zip(back, back[1:])):
        M.face([(*a, z), (*b, z), (*d, z), (*c, z)], colour, (0, 0, 1))


def dou_desk(M):
    """Doucette service desk, 4.6 m chord bowed 0.5 m toward the front (-Y), 0.6 m deep: gold wood front, red band,
    light ledge at 1.05 m; an open cubby unit (three shelves) closes the left end (+X seen from the front is right)."""
    n, half, bow = 10, 2.3, 0.5

    def arc(off):
        return [(x, -0.3 - bow * (1 - (x / half) ** 2) + off) for x in (half * (2 * i / n - 1) for i in range(n + 1))]

    front, back, lip = arc(0.0), arc(0.6), arc(-0.04)
    strip(M, front, 0.0, 0.9, "dou_wood", 1)
    strip(M, front, 0.9, 1.0, "dou_red", 1)
    strip(M, lip, 1.0, 1.05, "dou_ledge", 1)
    strip(M, arc(0.64), 1.0, 1.05, "dou_ledge", -1)
    band(M, lip, arc(0.64), 1.05, "dou_ledge")
    for a, b in ((lip, front), (back, arc(0.64))):  # ledge undersides, joining the ledge to the body
        for (p, q), (r_, s_) in zip(zip(a, a[1:]), zip(b, b[1:])):
            M.face([(*p, 1.0), (*q, 1.0), (*s_, 1.0), (*r_, 1.0)], "dou_ledge", (0, 0, -1))
    strip(M, back, 0.0, 1.0, "dou_wood", -1)
    x, y0, y1 = front[-1][0], front[-1][1], back[-1][1]  # right end (the left end is glued to the cubby unit)
    M.face([(x, y0, 0), (x, y1, 0), (x, y1, 1.0), (x, y0, 1.0)], "dou_wood", (1, 0, 0))
    M.face([(*lip[0], 1.0), (*arc(0.64)[0], 1.0), (*arc(0.64)[0], 1.05), (*lip[0], 1.05)], "dou_ledge", (-1, 0, 0))
    M.face([(*lip[-1], 1.0), (*arc(0.64)[-1], 1.0), (*arc(0.64)[-1], 1.05), (*lip[-1], 1.05)], "dou_ledge", (1, 0, 0))
    # cubby unit at the left end of the desk (the photo's end, toward the arm of the room), 0.5 wide, 0.9 tall
    x0 = -half - 0.5
    M.box(x0, -half, front[0][1], back[0][1], 0, 0.95, "dou_wood", skip=("-z", "+x"))
    for k in range(3):
        z = 0.08 + k * 0.29
        M.box(x0 - 0.002, x0 - 0.001, front[0][1] + 0.05, back[0][1] - 0.05, z, z + 0.22, "dou_shade", skip=("+x",))


def dou_table(M):
    """Rounded-triangle study table, 1.1 m across, top 0.74 m, one dark pedestal on a cross foot."""
    pts = []
    for k in range(3):
        a = math.radians(90 + 120 * k)
        for d in (-25, 0, 25):
            b = a + math.radians(d)
            pts.append((0.42 * math.cos(a) + 0.16 * math.cos(b), 0.42 * math.sin(a) + 0.16 * math.sin(b)))
    M.face([(x, y, 0.74) for x, y in pts], "dou_top", (0, 0, 1))
    M.face([(x, y, 0.71) for x, y in pts], "dou_top", (0, 0, -1))
    ring = pts + pts[:1]
    for (ax, ay), (bx, by) in zip(ring, ring[1:]):
        M.face([(ax, ay, 0.71), (bx, by, 0.71), (bx, by, 0.74), (ax, ay, 0.74)], "dou_top", ((ax + bx), (ay + by), 0))
    M.box(-0.04, 0.04, -0.04, 0.04, 0.03, 0.71, "dou_leg", skip=("-z", "+z"))
    M.box(-0.3, 0.3, -0.04, 0.04, 0, 0.03, "dou_leg", skip=("-z",))
    M.box(-0.04, 0.04, -0.3, -0.04, 0, 0.03, "dou_leg", skip=("-z", "+y"))
    M.box(-0.04, 0.04, 0.04, 0.3, 0, 0.03, "dou_leg", skip=("-z", "-y"))


def dou_chair(M):
    """Navy upholstered chair, 0.55 wide, seat 0.46, back to 0.85, four thin dark legs; front -Y."""
    for x in (-0.23, 0.2):
        for y in (-0.22, 0.19):
            M.box(x, x + 0.03, y, y + 0.03, 0, 0.4, "dou_leg", skip=("-z", "+z"))
    prof = [(-0.26, 0.4), (0.31, 0.4), (0.31, 0.85), (0.24, 0.85), (0.24, 0.47), (-0.26, 0.47)]  # seat + back, (y, z)
    for x, sx in ((-0.275, -1), (0.275, 1)):
        M.face([(x, y, z) for y, z in prof], "dou_navy", (sx, 0, 0))
    for (ay, az), (by, bz) in zip(prof, prof[1:] + prof[:1]):
        M.face([(-0.275, ay, az), (0.275, ay, az), (0.275, by, bz), (-0.275, by, bz)], "dou_navy", (0, bz - az, ay - by))


MODELS = (dou_desk, dou_table, dou_chair)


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
    for obj, x in zip(objs, (-1.5, 1.6, 2.8)):
        obj.location = (x, 0, 0)
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = 900, 600
    bi.render(cam, os.path.join(HERE, "renders", "service.png"), (-1.5, -7, 3.2), (0.3, 0, 0.6), lens=35)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "service.blend"), compress=True)
    for k, v in stats.items():
        print("SVC", k, v["triangles"], v["bytes"])


if __name__ == "__main__":
    main()
