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
         "note": "position from photos and the OSM wall 1.4 m south-west, about 1 m"}

RED = (0.78, 0.16, 0.11)         # [seen] glossy red, sunlit IMG_0252 #D74635
YELLOW = (0.90, 0.68, 0.18)      # [seen] belly stripe, throat to groin, and under the tail (#C4972C sunlit)
WHITE = (1.0, 0.98, 0.93)        # [seen] teeth, claws, eye
MOUTH = (0.30, 0.05, 0.05)
BLACK = (0.10, 0.10, 0.11)
STONE = (0.74, 0.75, 0.74)       # [seen] pale concrete base (#B5B9BB sunlit)
PLAQUE = (0.62, 0.64, 0.66)      # [seen] grey lectern panel
HEADING = 60.0                   # nose, deg east of north [seen front-on from the NE pano; faces out from the
                                 # glass wall (OSM way bearing 150.6), sideways in the SE photos]
DROP = 0.29
BASE_R = 0.74                    # [seen] base about 1.5 m across, 0.12 m high
HEIGHT = 2.18 - DROP             # top of head 2.18 m above the paving [seen: NE pano at 14.9 m, sign photo]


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


def K(z):
    """Side-to-side squash of the blob: the torso and head are narrower than deep [seen, front vs side]."""
    x = min(max((z - 0.7) / 0.4, 0.0), 1.0)
    return 1.0 - 0.2 * x * x * (3 - 2 * x)


def body_balls():
    """Metaball skeleton in the statue frame (s forward, t left, z up), measured on the right-side
    profile of the 2019 sign photo (310 px/m) and the front view of the 2026 NE pano [seen]."""
    b = bk.tube([(-0.52, 0, 0.80, 0.27), (-0.27, 0, 0.98, 0.31), (-0.04, 0, 1.20, 0.29), (0.14, 0, 1.45, 0.24),
                 (0.22, 0, 1.64, 0.21)])                                            # rump, belly, chest, thick neck
    b += bk.tube([(0.22, 0, 1.84, 0.19), (0.45, 0, 1.89, 0.175), (0.64, 0, 1.85, 0.15), (0.77, 0, 1.80, 0.125)])  # skull, deep snout
    b += bk.tube([(0.28, 0, 1.60, 0.13), (0.52, 0, 1.57, 0.09), (0.73, 0, 1.58, 0.06)])   # lower jaw, open
    for sd in (-1, 1):
        b += bk.ball((0.40, sd * 0.08, 1.99), 0.055)                                # brow bump [seen]
        b += bk.tube([(0.20, sd * 0.17, 1.25, 0.065), (0.28, sd * 0.22, 1.12, 0.05), (0.40, sd * 0.21, 1.10, 0.04)])  # small arm
        f = 0.12 if sd > 0 else -0.06                                               # left foot a step ahead [seen]
        b += bk.tube([(-0.30, sd * 0.15, 0.92, 0.20), (-0.08 + f / 2, sd * 0.25, 0.58, 0.14),
                      (-0.12 + f, sd * 0.33, 0.28, 0.10), (-0.13 + f, sd * 0.36, 0.13, 0.09)])    # thigh, shin: legs splay [seen]
        b += bk.tube([(-0.45, sd * 0.13, 0.88, 0.20), (-0.25 + f / 2, sd * 0.22, 0.62, 0.13)])        # deep haunch [seen]
        b += bk.tube([(-0.15 + f, sd * 0.36, 0.11, 0.08), (0.14 + f, sd * 0.38, 0.08, 0.06)])         # foot
    b += bk.tube([(-0.55, 0, 0.78, 0.22), (-0.72, 0.02, 0.55, 0.18), (-0.70, 0.10, 0.28, 0.14),
                  (-0.52, 0.36, 0.15, 0.11), (-0.20, 0.57, 0.13, 0.09), (0.12, 0.59, 0.15, 0.075),
                  (0.30, 0.50, 0.30, 0.06), (0.36, 0.44, 0.48, 0.045)])               # tail down, round the left side, tip up
    return b


def tint(c, n):
    """Statue-frame colour rule: yellow belly stripe (throat to groin) and the underside of the tail [seen]."""
    s, t, z = S(c)
    ns, nt, nz = S(n, vec=True)
    if 0.62 < z < 1.56 and abs(t) < 0.2 and 0.707 * (ns - nz) > 0.3 and s > -0.25:
        return YELLOW                                                     # belly, faces forward-down
    r = math.hypot(s + 0.25, t - 0.15)
    if z < 0.8 and (s < -0.5 or t > 0.42) and (nz < -0.3 or ns * (s + 0.25) + nt * (t - 0.15) < -0.4 * r):
        return YELLOW                                                     # underside / inner face of the tail
    return RED


TRIS = {"hi": 4600, "md": 2400, "lo": 1000}


def build(B, tier="hi"):
    # base: round pale concrete pad, slightly irregular [seen]
    rr = [BASE_R * (1 + 0.03 * math.sin(3 * k + 1) + 0.02 * math.cos(5 * k)) for k in range(20)]
    hull(B, [(-0.10 + rr[k] * math.cos(math.pi * k / 10), 0.08 + rr[k] * math.sin(math.pi * k / 10), z)
             for k in range(20) for z in (0.0, 0.12)], STONE)
    v, f = bk.blob(body_balls(), TRIS[tier])
    bk.add(B, v, f, tint, xform=lambda p: P(p[0], p[1] * K(p[2]), p[2]))
    hull(B, [(s, t, z) for s, z in ((0.30, 1.74), (0.78, 1.70), (0.30, 1.66), (0.74, 1.63)) for t in (-0.07, 0.07)], MOUTH)
    for sd in (-1, 1):
        sphere(B, (0.42, sd * 0.105, 1.95), 0.032, WHITE, 18)                   # eye under the brow [seen]
        sphere(B, (0.44, sd * 0.125, 1.955), 0.016, BLACK, 10)
        if tier == "lo":
            continue
        for k in range(8):                                                     # upper row [seen]
            s = 0.34 + 0.065 * k
            w = 0.8 * (0.14 - 0.09 * (s - 0.34) / 0.45)
            spike(B, (s, sd * w, 1.73), (s + 0.01, sd * w, 1.65), 0.022)
        for s in (0.42, 0.52, 0.62, 0.71):                                     # lower row [seen]
            w = 0.8 * (0.10 - 0.06 * (s - 0.42) / 0.29)
            spike(B, (s, sd * w, 1.62), (s, sd * w, 1.675), 0.016)
        f = 0.12 if sd > 0 else -0.06
        for j in (-1, 0, 1):                                                   # three white toe claws [seen]
            spike(B, (0.18 + f, sd * 0.38 + j * 0.05, 0.07), (0.27 + f, sd * 0.38 + j * 0.07, 0.03), 0.025)
        if tier == "hi":
            for j in (-1, 1):                                                  # hand claws [seen]
                spike(B, (0.42, sd * 0.17 + j * 0.02, 1.10), (0.48, sd * 0.17 + j * 0.03, 1.06), 0.012)
    # lectern plaque on a thin post in front of the belly [seen]; text not modelled
    s, t = 0.52, -0.05
    box(B, (s, t, 0.5), 0.035, 0.035, 0.76, (0.62, 0.64, 0.66))
    a = math.radians(35)
    hull(B, [(s + j * 0.11 * math.cos(a) - k * 0.01 * math.sin(a), t + i * 0.17,
              0.86 - j * 0.11 * math.sin(a) + k * 0.01 * math.cos(a)) for i in (-1, 1) for j in (-1, 1)
             for k in (-1, 1)], PLAQUE)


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
        mk.render(os.path.join(OUT, "renders", "overview.png"), (P(3.2, -4.2, 2.0), P(0.0, 0.0, 1.0), 40.0), (960, 640))
        vo = os.path.join(OUT, "renders", "view_only")
        for name, cam in {"side_r": (P(4.0, -13.4, 1.6), P(0.05, 0.0, 1.05), 210.0),      # 2019 sign photo
                          "front": (P(14.9, 0.6, 2.4), P(0.0, 0.1, 1.0), 274.0),     # 2026 NE pano
                          "left": (P(1.9, 1.7, 0.9), P(-0.4, 0.0, 0.9), 22.0)}.items():  # 2015 Landmarks photo
            if os.environ.get("MK_CAMS"):
                mk.render(os.path.join(vo, name + ".png"), cam, (400, 500) if name == "front" else (640, 640))
    print("MODEL", meta)
    return meta


if __name__ == "__main__":
    main()
