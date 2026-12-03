"""ART_KNA_DINO: the red Tyrannosaurus statue under the crabapple at the Kinesiology A east entrance:
smooth glossy fibreglass cartoon, upright, yellow belly, white teeth, tail down and curling round on
the ground, on a round pale base with a small lectern plaque (no text modelled). The body is one
metaball surface (models/_tools/blobkit.py) decimated per tier. References: refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/ART_KNA_DINO/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon. Built standing on z = 0 for the
AO bake, then lowered by DROP onto the plaza the viewer draws there (the Kinesiology plan ground,
z = -0.3) with the base run down to -0.85 for the map ground under it.
Writes <CODE>.glb, <CODE>_md.glb, <CODE>_lo.glb, meta.json, <CODE>.blend and renders/.
"""

import math
import os
import sys

import bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import blobkit as bk  # noqa: E402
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
PLAQUE = (0.66, 0.67, 0.68)       # [seen] grey
HEADING = 20.0                   # nose, degrees east of north [seen, three photos + 2014 SV, about 20 deg]
DROP = 0.29
BASE = (-0.08, 0.06)             # base centre, statue frame [inferred from the 2014 SV]
HEIGHT = 2.25 - DROP              # top of head 2.25 m above the paving [seen, fitted photo]


def P(s, t, z):
    """Statue frame (s forward, t left, z up) -> model frame."""
    a = math.radians(HEADING)
    return (s * math.sin(a) - t * math.cos(a), s * math.cos(a) + t * math.sin(a), z)


def S(p, vec=False):
    """Model frame -> statue frame (inverse of P; vec: a direction, no offset)."""
    a = math.radians(HEADING)
    x, y, z = p
    return (x * math.sin(a) + y * math.cos(a), -x * math.cos(a) + y * math.sin(a), z)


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


def spike(B, base, tip, r, tint=WHITE):
    """Four-sided pyramid: a tooth or claw, its base sunk into the body."""
    s, t, z = base
    pts = [(s - r, t, z), (s, t - r, z), (s + r, t, z), (s, t + r, z), tip]
    hull(B, pts, tint)


def sphere(B, c, r, tint, n=26):
    """Small faceted ball (eyes): hull of a Fibonacci point set."""
    g = math.pi * (3 - math.sqrt(5))
    hull(B, [(c[0] + r * math.sqrt(1 - y * y) * math.cos(g * i), c[1] + r * math.sqrt(1 - y * y) * math.sin(g * i),
              c[2] + r * y) for i in range(n) for y in [1 - 2 * (i + 0.5) / n]], tint)


def box(B, c, ds, dt, dz, tint, sw="neutral"):
    hull(B, [(c[0] + i * ds / 2, c[1] + j * dt / 2, c[2] + k * dz / 2) for i in (-1, 1) for j in (-1, 1)
             for k in (-1, 1)], tint, sw)


def body_balls():
    """Metaball skeleton in the statue frame (s forward, t left, z up) [seen shape, 2014 SV + photos]."""
    b = bk.tube([(-0.20, 0, 0.78, 0.30), (0.00, 0, 1.06, 0.33), (0.16, 0, 1.38, 0.27),
                 (0.24, 0, 1.70, 0.20), (0.30, 0, 1.96, 0.17)])                     # hips, chest, neck
    b += bk.tube([(0.40, 0, 2.03, 0.21), (0.62, 0, 2.04, 0.20), (0.84, 0, 1.98, 0.16), (1.00, 0, 1.94, 0.12)])
    b += bk.tube([(0.44, 0, 1.78, 0.10), (0.66, 0, 1.68, 0.06), (0.80, 0, 1.65, 0.045)])   # lower jaw, open
    b += bk.tube([(-0.30, 0, 0.78, 0.24), (-0.58, 0.04, 0.42, 0.16), (-0.66, 0.18, 0.16, 0.11),
                  (-0.50, 0.42, 0.20, 0.08), (-0.15, 0.52, 0.19, 0.07), (0.20, 0.46, 0.21, 0.055),
                  (0.38, 0.36, 0.34, 0.04)])                                          # tail down, curling round
    for sd in (-1, 1):
        b += bk.tube([(-0.10, sd * 0.24, 0.86, 0.22), (0.14, sd * 0.30, 0.50, 0.13),
                      (-0.04, sd * 0.30, 0.26, 0.085), (0.04, sd * 0.30, 0.19, 0.08)])  # thigh, shin
        b += bk.tube([(-0.06, sd * 0.30, 0.19, 0.075), (0.30, sd * (0.30 + 0.02), 0.18, 0.06)])  # foot
        b += bk.tube([(0.24, sd * 0.19, 1.40, 0.075), (0.36, sd * 0.25, 1.22, 0.055),
                      (0.48, sd * 0.24, 1.26, 0.04)])                                   # small arm
    return b


def tint(c, n):
    """Statue-frame colour rule: yellow belly and throat, under the tail root."""
    s, t, z = S(c)
    ns, nt, nz = S(n, vec=True)
    if 0.5 < z < 1.85 and abs(t) < 0.36 and s > -0.05 + 0.5 * (z - 0.78) and ns > -0.3:
        return YELLOW                                                     # belly, throat
    if s < -0.3 and 0.2 < z < 0.75 and nz < -0.5:
        return YELLOW                                                     # under the tail root
    return RED


TRIS = {"hi": 7000, "md": 3500, "lo": 1400}


def build(B, tier="hi"):
    # base: round pale concrete pad [seen], plan size [inferred]
    hull(B, [(BASE[0] + 0.78 * math.cos(math.pi * k / 12), BASE[1] + 0.78 * math.sin(math.pi * k / 12), z)
             for k in range(24) for z in (0.0, 0.12)], STONE)
    v, f = bk.blob(body_balls(), TRIS[tier])
    bk.add(B, v, f, tint, xform=lambda p: P(*p))
    # mouth inside, eyes, teeth, claws
    hull(B, [(s, t, z) for s, z in ((0.50, 1.86), (0.80, 1.84), (0.50, 1.76), (0.74, 1.72)) for t in (-0.1, 0.1)], MOUTH)
    for sd in (-1, 1):
        sphere(B, (0.60, sd * 0.155, 2.13), 0.05, WHITE)
        sphere(B, (0.625, sd * 0.19, 2.135), 0.026, BLACK, 14)
        if tier == "lo":
            continue
        for s in (0.52, 0.60, 0.68, 0.76, 0.84, 0.92):
            z = 1.87 - 0.06 * (s - 0.52)
            w = 0.135 - 0.11 * (s - 0.52)
            spike(B, (s, sd * w, z + 0.02), (s, sd * w, z - 0.09), 0.032)                # upper teeth
        for s in (0.56, 0.66, 0.76):
            z = 1.775 - 0.36 * (s - 0.56)
            w = 0.10 - 0.1 * (s - 0.56)
            spike(B, (s, sd * w, z - 0.02), (s, sd * w, z + 0.06), 0.022)                 # lower teeth
        for j in (-1, 0, 1):
            spike(B, (0.30, sd * 0.32 + j * 0.05, 0.17), (0.40, sd * 0.32 + j * 0.07, 0.13), 0.025)  # toe claws
        if tier == "hi":
            for j in (-1, 1):
                spike(B, (0.50, sd * 0.24 + j * 0.02, 1.26), (0.58, sd * 0.24 + j * 0.03, 1.21), 0.015)
    # lectern plaque on the base edge, plaza side [seen]; text not modelled
    s, t = 0.38, -0.62
    box(B, (s, t, 0.56), 0.04, 0.04, 0.88, (0.62, 0.64, 0.66))
    a = math.radians(35)
    hull(B, [(s + i * 0.18, t + j * 0.12 * math.cos(a) - k * 0.012 * math.sin(a), 1.0 + j * 0.12 * math.sin(a)
              + k * 0.012 * math.cos(a)) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)], PLAQUE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=12_000, max_bytes=400_000):
    mk.reset()

    def drop(obj):
        for v in obj.data.vertices:
            v.co.z = -0.85 if v.co.z < 0.001 else v.co.z - DROP

    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes, post=drop)   # hi/md/lo glbs + <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()
        obj = mk.bpy.data.objects[CODE]
        obj.location.z = DROP                     # back onto the render ground (after the save)
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((5.4, -2.9, 2.4), (-0.1, 0.1, 1.0), 45.0), (960, 640))
        mk.render(os.path.join(OUT, "renders", "front.png"), ((3.4, 4.9, 1.5), (0.0, 0.0, 1.0), 45.0), (960, 640))
        mk.render(os.path.join(OUT, "renders", "sv2014.png"), ((11.0, -3.1, 2.3), (0.0, 0.1, 1.15), 105.0), (600, 500))
    print("MODEL", meta)
    return meta


if __name__ == "__main__":
    main()
