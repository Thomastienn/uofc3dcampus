"""STR_KNA_TABLES: the four wooden picnic tables at the south end of the Kinesiology A east plaza
(OSM node/12259750117, leisure=outdoor_seating), with six loose benches: two tables have a bench on
both sides, two on one side only. References: refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_KNA_TABLES/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon. Built standing on z = 0 for the
AO bake, then lowered by DROP onto the plaza the viewer draws there (as STR_KNA_BIKES) with the
ground runners run down to -0.85 for the map ground under it.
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
O = {"centroid_latlon": [51.0772626, -114.1322507], "osm": {"id": "node/12259750117"}}
REFS = 0                         # committable photos in refs/ (all view-only)
EXTRA = {"name": "Picnic tables (Kinesiology plaza)",
         "note": "positions from a camera fitted to a June 2026 photosphere and the satellite view, about 0.4 m"}

WOOD = (0.82, 0.80, 0.73)        # [seen] weathered pale planks
FRAME = (0.29, 0.26, 0.22)       # [seen] dark brown legs
BEARING = 134.0                  # long axis, degrees east of north [seen, fitted photo and aerial]
U = (math.sin(math.radians(BEARING)), math.cos(math.radians(BEARING)))   # along a table
V = (-U[1], U[0])                                                        # across it, north-east side +
LENGTH = 1.7                     # tables and benches [seen, fit]
TOP, TOP_W = 0.76, 0.8           # [inferred height, fit consistent]
SEAT, SEAT_W, SIDE = 0.45, 0.34, 0.65   # bench height, width, centre line from the table's
DROP = 0.29
HEIGHT = TOP - DROP
# table centre (m from the origin), the sides that have a bench (+1 north-east, -1 south-west) [seen]
TABLES = (
    ((0.69, 1.71), (-1,)),          # north
    ((2.82, 0.21), (-1, 1)),        # east
    ((-2.92, -0.16), (-1, 1)),      # west, by the planter
    ((-0.60, -1.78), (1,)),         # south
)


def box(B, o, u0, u1, v0, v1, z0, z1, tint, bottom=True):
    """Box in a table's frame: u along it from its centre `o`, v across it."""
    pt = lambda u, v, z: (o[0] + u * U[0] + v * V[0], o[1] + u * U[1] + v * V[1], z)
    ring = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    faces = [[pt(*a, z0), pt(*b, z0), pt(*b, z1), pt(*a, z1)] for a, b in zip(ring, ring[1:] + ring[:1])]
    faces.append([pt(*a, z1) for a in ring])
    if bottom:
        faces.append([pt(*a, z0) for a in ring])
    c = pt((u0 + u1) / 2, (v0 + v1) / 2, (z0 + z1) / 2)
    for q in faces:
        out = tuple(sum(p[k] for p in q) / 4 - c[k] for k in range(3))
        B.face(q, B.uv_flat("neutral", q) or [(0.5, sum(B.strip("neutral")) / 2)] * 4, tint, out)


def slats(B, o, v, width, n, top):
    """`n` planks along the table, `width` across in all, centred on `v`, upper face at `top`."""
    w = (width - 0.015 * (n - 1)) / n
    for i in range(n):
        a = v - width / 2 + i * (w + 0.015)
        box(B, o, -LENGTH / 2, LENGTH / 2, a, a + w, top - 0.05, top, WOOD)


def end(B, o, u, v, half, top, leg):
    """One dark end frame under planks: a ground runner, two legs `half` either side of `v`, a bearer."""
    box(B, o, u - 0.045, u + 0.045, v - half - 0.06, v + half + 0.06, 0, 0.07, FRAME, bottom=False)
    for s in (-1, 1):
        c = v + s * (half - leg / 2)
        box(B, o, u - 0.04, u + 0.04, c - leg / 2, c + leg / 2, 0.06, top - 0.09, FRAME, bottom=False)
    box(B, o, u - 0.035, u + 0.035, v - half - 0.015, v + half + 0.015, top - 0.1, top - 0.04, FRAME)


def build(B):
    for o, sides in TABLES:
        slats(B, o, 0, TOP_W, 5, TOP)
        for u in (-LENGTH / 2 + 0.1, LENGTH / 2 - 0.1):
            end(B, o, u, 0, TOP_W / 2 - 0.05, TOP, 0.08)
            for s in sides:
                end(B, o, u, s * SIDE, SEAT_W / 2 - 0.04, SEAT, 0.11)       # chunky bench supports
        for s in sides:
            slats(B, o, s * SIDE, SEAT_W, 3, SEAT)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=2000, max_bytes=250_000):
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    for v in obj.data.vertices:
        v.co.z = -0.85 if v.co.z < 0.001 else v.co.z - DROP
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS, **EXTRA)
    mk.bpy.context.preferences.filepaths.save_version = 0
    blend = os.path.join(OUT, f"{CODE}.blend")
    mk.bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
    mk.bpy.ops.file.make_paths_relative()
    mk.bpy.ops.wm.save_mainfile(compress=True)
    if render:
        mk.render_setup()
        obj.location.z = DROP                     # back onto the render ground (after the save)
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((7.5, 6.0, 4.2), (0.0, -0.2, 0.2), 40.0), (960, 640))
        mk.render(os.path.join(OUT, "renders", "close.png"), ((5.0, 3.4, 1.4), (1.0, 0.4, 0.4), 40.0), (960, 640))
    print("MODEL", meta)
    return meta


if __name__ == "__main__":
    main()
