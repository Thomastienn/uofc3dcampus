"""STR_KNA_BIKES: the bike parking at the Kinesiology A east entrance: four pale concrete pads with
30 grey square-cornered inverted-U stands (OSM node/9712638481, capacity=60) and the repair station
(node/9712638482) at the plaza end of the north pad. References: refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_KNA_BIKES/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon. Built standing on z = 0 for the
AO bake, then lowered by DROP onto the plaza the viewer draws there (the Kinesiology plan ground,
z = -0.3) with the pads run down to -0.85 for the map ground under it.
Writes <CODE>.glb, meta.json, <CODE>.blend and renders/.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = {"centroid_latlon": [51.07733, -114.1323046], "osm": {"id": "node/9712638481"}}
REFS = 0                         # committable photos in refs/ (all view-only)

STEEL = (0.52, 0.56, 0.60)       # [seen] grey painted stands
PYLON = (0.24, 0.25, 0.28)       # [seen] dark repair station
PAD = (0.86, 0.87, 0.86)         # [seen] new concrete, paler than the pavers
BEARING = 61.5                   # rows run this way, plaza end last [seen, aerial]
U = (math.sin(math.radians(BEARING)), math.cos(math.radians(BEARING)))   # along a row
V = (-U[1], U[0])                                                        # across it, north side +
PAD_W, PAD_H = 0.95, 0.03
HALF, TOP, R = 0.38, 0.92, 0.03  # stand: half width, height, tube radius [seen, fitted photo]
# pads: building-end corner of the centre line (m from the origin), length, stands (m from that end)
ROWS = (
    ((-5.56, 2.12), 6.86, [6.86 - 1.2 - 0.77 * i for i in range(7, -1, -1)]),   # north pad, with the repair station
    ((-1.50, 1.25), 3.69, [0.35 + 0.75 * i for i in range(5)]),
    ((-0.75, -2.25), 5.99, [0.37 + 0.75 * i for i in range(8)]),
    ((-0.75, -4.75), 7.10, [0.39 + 0.79 * i for i in range(9)]),
)
STATION = 6.86 - 0.45            # on the north pad
DROP = 0.29
HEIGHT = 1.6 - DROP               # repair station arm


def box(B, o, u0, u1, v0, v1, z0, z1, sw, tint=(1, 1, 1), bottom=False):
    """Box in a row's frame: u along it from `o`, v across it."""
    pt = lambda u, v, z: (o[0] + u * U[0] + v * V[0], o[1] + u * U[1] + v * V[1], z)
    ring = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    faces = [[pt(*a, z0), pt(*b, z0), pt(*b, z1), pt(*a, z1)] for a, b in zip(ring, ring[1:] + ring[:1])]
    faces.append([pt(*a, z1) for a in ring])
    if bottom:
        faces.append([pt(*a, z0) for a in ring])
    c = pt((u0 + u1) / 2, (v0 + v1) / 2, (z0 + z1) / 2)
    for q in faces:
        out = tuple(sum(p[k] for p in q) / 4 - c[k] for k in range(3))
        B.face(q, B.uv_flat(sw, q) or [(0.5, sum(B.strip(sw)) / 2)] * 4, tint, out)


def stand(B, o, u):
    """One square-tube inverted U with chamfered shoulders, across the row at `u`, feet sunk into the pad."""
    path = [(-HALF, PAD_H - 0.01), (-HALF, TOP - 0.13), (-HALF + 0.13, TOP), (HALF - 0.13, TOP),
            (HALF, TOP - 0.13), (HALF, PAD_H - 0.01)]
    rings = []
    for i, (v, z) in enumerate(path):
        a, b = path[max(i - 1, 0)], path[min(i + 1, len(path) - 1)]
        k = math.hypot(b[0] - a[0], b[1] - a[1])
        nv, nz = -(b[1] - a[1]) / k, (b[0] - a[0]) / k          # mitre in the plane of the U
        m = R / (1.0 if i in (0, len(path) - 1) else math.cos(math.pi / 8))
        rings.append([(o[0] + (u + su * R) * U[0] + (v + sn * m * nv) * V[0],
                       o[1] + (u + su * R) * U[1] + (v + sn * m * nv) * V[1], z + sn * m * nz)
                      for su, sn in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    flat = lambda q: B.uv_flat("neutral", q) or [(0.5, sum(B.strip("neutral")) / 2)] * len(q)
    centre = lambda ps: tuple(sum(p[k] for p in ps) / len(ps) for k in range(3))
    for a, b in zip(rings, rings[1:]):
        c = centre(a + b)
        for j in range(4):
            q = [a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]]
            B.face(q, flat(q), STEEL, tuple(x - y for x, y in zip(centre(q), c)))
    for end, inner in ((rings[0], rings[1]), (rings[-1], rings[-2])):
        B.face(end, flat(end), STEEL, tuple(x - y for x, y in zip(centre(end), centre(inner))))


def build(B):
    for o, length, stands in ROWS:
        box(B, o, 0, length, -PAD_W / 2, PAD_W / 2, 0, PAD_H, "neutral", PAD)
        for u in stands:
            stand(B, o, u)
    o, s = ROWS[0][0], STATION
    z = PAD_H
    box(B, o, s - 0.15, s + 0.15, -0.24, 0.24, z - 0.01, z + 0.03, "neutral", PYLON)                # foot plate
    box(B, o, s - 0.07, s + 0.07, -0.14, 0.12, z + 0.02, 1.48, "neutral", PYLON)                    # pylon
    box(B, o, s - 0.05, s + 0.05, 0.11, 0.24, z + 0.02, 0.95, "neutral", PYLON)                     # pump housing
    box(B, o, s - 0.03, s + 0.03, -0.12, -0.06, 1.47, 1.56, "neutral", PYLON)                       # arm post
    box(B, o, s - 0.04, s + 0.04, -0.13, 0.45, 1.54, 1.60, "neutral", PYLON, bottom=True)           # hanger arm
    box(B, o, s + 0.069, s + 0.078, -0.1, 0.08, 0.45, 1.0, "neutral", (0.82, 0.84, 0.86), bottom=True)  # tool chart


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=2000, max_bytes=250_000):
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    for v in obj.data.vertices:
        v.co.z = -0.85 if v.co.z < 0.001 else v.co.z - DROP
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS)
    mk.bpy.context.preferences.filepaths.save_version = 0
    blend = os.path.join(OUT, f"{CODE}.blend")
    mk.bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
    mk.bpy.ops.file.make_paths_relative()
    mk.bpy.ops.wm.save_mainfile(compress=True)
    if render:
        mk.render_setup()
        obj.location.z = DROP                     # back onto the render ground (after the save)
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((11.0, -9.0, 8.0), (-0.5, -0.8, 0.0), 40.0), (960, 640))
        mk.render(os.path.join(OUT, "renders", "close.png"), ((4.5, 3.8, 1.1), (-1.0, -0.2, 0.0), 32.0), (960, 640))
    print("MODEL", meta)
    return meta


if __name__ == "__main__":
    main()
