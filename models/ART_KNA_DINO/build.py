"""ART_KNA_DINO: the red Tyrannosaurus statue under the crabapple at the Kinesiology A east entrance:
yellow belly, white teeth, on a low pale base with a small lectern plaque (no text modelled).
References and the position estimate: refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/ART_KNA_DINO/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon. Built standing on z = 0 for the
AO bake, then lowered by DROP onto the plaza the viewer draws there (the Kinesiology plan ground,
z = -0.3) with the base run down to -0.85 for the map ground under it.
Writes <CODE>.glb, meta.json, <CODE>.blend and renders/.
"""

import math
import os
import sys

import bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = {"centroid_latlon": [51.0774258, -114.1324377], "osm": None}
REFS = 0                         # committable photos in refs/ (all view-only)
EXTRA = {"name": "Dinosaur statue (Kinesiology entrance)",
         "note": "position from a 2025 UCalgary photo fitted to the paving, about 1.5 m"}

RED = (0.80, 0.11, 0.08)         # [seen] glossy red
YELLOW = (1.0, 0.86, 0.20)       # [seen] belly from jaw to under the tail
WHITE = (1.0, 0.98, 0.93)
MOUTH = (0.42, 0.05, 0.05)
BLACK = (0.16, 0.16, 0.17)
STONE = (0.84, 0.83, 0.80)       # [seen] pale base
PLAQUE = (0.86, 0.87, 0.88)
HEADING = 30.0                   # nose, degrees east of north [seen, three photos, about 20 deg]
DROP = 0.29
HEIGHT = 2.25 - DROP              # top of head 2.25 m above the paving [seen, fitted photo]


def P(s, t, z):
    """Statue frame (s forward, t left, z up) -> model frame."""
    a = math.radians(HEADING)
    return (s * math.sin(a) - t * math.cos(a), s * math.cos(a) + t * math.sin(a), z)


def face(B, pts, tint, centre, sw="neutral"):
    """Planar polygon in the statue frame, facing away from `centre`."""
    q = [P(*p) for p in pts]
    out = np.mean(q, 0) - np.array(P(*centre))
    uv = B.uv_flat(sw, q) or [(0.5, sum(B.strip(sw)) / 2)] * len(q)
    f = B.face(q, uv, tint, tuple(out))
    if len(q) > 3:
        bmesh.ops.triangulate(B.bm, faces=[f])


def hull(B, pts, tint, sw="neutral"):
    """Closed convex solid around the points."""
    bm = bmesh.new()
    for p in pts:
        bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    c = tuple(np.mean(pts, 0))
    for f in bm.faces:
        face(B, [tuple(v.co) for v in f.verts], tint, c, sw)
    bm.free()


def loft(B, rings, belly=None, n=10):
    """Closed tube along the s-z plane through rings (s, t, z, half-width, half-depth). The three
    faces on the under/front side take the `belly` tint."""
    out = []
    for i, (s, t, z, rt, rv) in enumerate(rings):
        a, b = rings[max(i - 1, 0)], rings[min(i + 1, len(rings) - 1)]
        ds, dz = b[0] - a[0], b[2] - a[2]
        k = math.hypot(ds, dz)
        vs, vz = dz / k, -ds / k                                 # towards the belly
        ang = [2 * math.pi * (j - 0.5) / n for j in range(n)]
        out.append([(s + rv * math.cos(q) * vs, t + rt * math.sin(q), z + rv * math.cos(q) * vz) for q in ang])
    for i in range(len(rings) - 1):
        c = tuple((rings[i][k] + rings[i + 1][k]) / 2 for k in range(3))
        for j in range(n):
            quad = [out[i][j], out[i][(j + 1) % n], out[i + 1][(j + 1) % n], out[i + 1][j]]
            tint = belly if belly and j in (0, 1, n - 1) else RED
            face(B, quad[:3], tint, c)                           # triangles: a bent tube's quads are not flat
            face(B, [quad[0], quad[2], quad[3]], tint, c)
    face(B, out[0], RED, rings[1][:3])
    face(B, out[-1], RED, rings[-2][:3])


def spike(B, base, tip, r, tint=WHITE):
    """Four-sided pyramid: a tooth or claw, its base sunk into the body."""
    s, t, z = base
    pts = [(s - r, t, z), (s, t - r, z), (s + r, t, z), (s, t + r, z), tip]
    hull(B, pts, tint)


def box(B, c, ds, dt, dz, tint, sw="neutral"):
    hull(B, [(c[0] + i * ds / 2, c[1] + j * dt / 2, c[2] + k * dz / 2) for i in (-1, 1) for j in (-1, 1)
             for k in (-1, 1)], tint, sw)


def build(B):
    # base: low oval slab
    hull(B, [(0.82 * math.cos(math.pi * k / 6), 0.64 * math.sin(math.pi * k / 6), z)
             for k in range(12) for z in (0.0, 0.1)], STONE)
    # tail, hips, chest and neck in one tube [seen shape; depth inferred]
    loft(B, [(-1.62, 0, 0.025, 0.02, 0.02), (-1.25, 0, 0.14, 0.07, 0.08), (-0.80, 0, 0.50, 0.14, 0.16),
             (-0.40, 0, 0.92, 0.24, 0.28), (-0.05, 0, 1.12, 0.31, 0.38), (0.25, 0, 1.37, 0.27, 0.32),
             (0.44, 0, 1.63, 0.18, 0.22), (0.57, 0, 1.88, 0.16, 0.19)], belly=YELLOW)
    # head with the mouth open
    loft(B, [(0.46, 0, 2.00, 0.14, 0.15), (0.70, 0, 2.04, 0.21, 0.22), (0.95, 0, 2.01, 0.18, 0.17),
             (1.22, 0, 1.96, 0.13, 0.12)])
    loft(B, [(0.52, 0, 1.76, 0.14, 0.10), (0.85, 0, 1.65, 0.13, 0.08), (1.14, 0, 1.60, 0.09, 0.055)],
         belly=YELLOW)
    box(B, (0.63, 0, 1.79), 0.2, 0.22, 0.14, MOUTH)
    for side in (-1, 1):
        for s, t in ((0.84, 0.095), (0.95, 0.088), (1.06, 0.07), (1.16, 0.05)):
            spike(B, (s, side * t, 1.89), (s, side * t, 1.76), 0.03)
        for s, t in ((0.84, 0.07), (0.95, 0.055), (1.05, 0.04)):
            low = 1.69 - 0.26 * (s - 0.84)
            spike(B, (s, side * t, low), (s, side * t, low + 0.09), 0.024)
        box(B, (0.77, side * 0.19, 2.11), 0.11, 0.05, 0.07, WHITE)                       # eye
        box(B, (0.785, side * 0.218, 2.11), 0.045, 0.02, 0.045, BLACK)
        # leg: thigh, shin, foot, three claws
        loft(B, [(-0.12, side * 0.25, 1.14, 0.13, 0.22), (0.20, side * 0.31, 0.68, 0.10, 0.13),
                 (-0.02, side * 0.31, 0.22, 0.075, 0.09)], n=8)
        hull(B, [(s, side * 0.31 + j * w, z) for s, w, z in ((-0.12, 0.10, 0.09), (-0.12, 0.09, 0.27),
                 (0.40, 0.13, 0.09), (0.40, 0.11, 0.17)) for j in (-1, 1)], RED)
        for j in (-1, 0, 1):
            spike(B, (0.37, side * 0.31 + j * 0.085, 0.13), (0.50, side * 0.31 + j * 0.1, 0.1), 0.03)
        # small arm reaching forward, two claws
        loft(B, [(0.34, side * 0.22, 1.42, 0.08, 0.09), (0.55, side * 0.27, 1.20, 0.05, 0.055),
                 (0.78, side * 0.24, 1.30, 0.035, 0.04)], n=6)
        for j in (-1, 1):
            spike(B, (0.76, side * 0.24 + j * 0.022, 1.30), (0.87, side * 0.24 + j * 0.03, 1.27), 0.018)
    # lectern plaque beside it, facing out to the plaza
    s, t = 0.74, -0.72
    box(B, (s, t, 0.48), 0.05, 0.05, 0.96, (0.62, 0.64, 0.66))
    v, n = (-math.cos(math.radians(35)), -math.sin(math.radians(35))), (-math.sin(math.radians(35)), math.cos(math.radians(35)))
    hull(B, [(s + i * 0.23, t + j * 0.15 * v[0] + k * 0.015 * n[0], 0.96 + j * 0.15 * v[1] + k * 0.015 * n[1])
             for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)], PLAQUE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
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
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((5.4, -2.9, 2.4), (-0.1, 0.1, 1.0), 45.0), (960, 640))
        mk.render(os.path.join(OUT, "renders", "front.png"), ((3.4, 4.9, 1.5), (0.0, 0.0, 1.0), 45.0), (960, 640))
        mk.render(os.path.join(OUT, "renders", "side.png"), ((6.0, -3.4, 1.2), (-0.2, 0.0, 1.0), 45.0), (960, 640))
    print("MODEL", meta)
    return meta


if __name__ == "__main__":
    main()
