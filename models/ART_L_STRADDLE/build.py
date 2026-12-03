"""ART_L_STRADDLE: "L-Straddle", Marc Mellon: bronze of a young gymnast holding a straddle L-support
on a bar carried by one dark square post, on the grass at the south face of the glass link by the
Kinesiology door (OSM node/2762720959 is about 12 m ESE; moved after two Street View panos, see
refpack/REFS.md). The figure is neutral and simple: no face or hair detail.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_L_STRADDLE/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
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


# -------------------------------------------------------------- helpers ----
def face(B, pts, sw, tint=(1, 1, 1), out=None):
    """Planar polygon on a swatch, or anywhere inside a plain strip (neutral) for tinting."""
    pts = [tuple(float(c) for c in p) for p in pts]
    uv = B.uv_flat(sw, pts) or [(0.5, sum(B.strip(sw)) / 2)] * len(pts)
    f = B.face(pts, uv, tint, out)
    if len(pts) > 4:
        bmesh.ops.triangulate(B.bm, faces=[f])


def hull(B, pts, sw, tint=(1, 1, 1)):
    """Closed convex solid: the convex hull of 3D points (boxes, plinths, rocks, body parts)."""
    bm = bmesh.new()
    for p in pts:
        bm.verts.new([float(c) for c in p])
    bmesh.ops.convex_hull(bm, input=bm.verts)
    c = np.mean(np.array(pts, float), 0)
    for f in bm.faces:
        q = [v.co[:] for v in f.verts]
        face(B, q, sw, tint, out=tuple(np.mean(q, 0) - c))
    bm.free()


def box(c, size, yaw=0.0):
    """8 corners of a box centred on c, size (x, y, z) before a yaw (degrees, CCW) about z."""
    a = math.radians(yaw)
    ca, sa = math.cos(a), math.sin(a)
    out = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                x, y = sx * size[0] / 2, sy * size[1] / 2
                out.append((c[0] + ca * x - sa * y, c[1] + sa * x + ca * y, c[2] + sz * size[2] / 2))
    return out


O = {"centroid_latlon": [51.078151, -114.132694], "osm": {"id": "node/2762720959"}}   # moved, see REFS.md
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "L-Straddle", "artist": "Marc Mellon"}

# ---------------------------------------------------------------- BUILD ----
BRONZE = (0.62, 0.5, 0.36)      # sRGB tint on `metal_light` (192): dark grey-brown bronze [seen]
DARK = (0.3, 0.3, 0.32)         # post and plinth: dark grey [seen, SV 2014]
YAW = 11.0                      # bar axis +u, degrees CCW from east; the legs point -u (WSW) [seen, SV]
TOP = 1.2                       # top of the bar above the grass [seen, SV scale]
HEIGHT = TOP + 0.84             # top of the head [seen, SV scale]
SPAN = 1.5                      # bar length [seen, SV scale]
TRIS = {"hi": 4000, "md": 2000, "lo": 700}


def P(u, v, z):
    """(u along the bar, v across it, z) -> model."""
    a = math.radians(YAW)
    return (u * math.cos(a) - v * math.sin(a), u * math.sin(a) + v * math.cos(a), z)


def figure_balls():
    """Girl in a straddle L-support facing -u: straight arms on the bar, upright torso, legs forward."""
    T = TOP
    b = bk.tube([(0.27, 0, T + 0.10, 0.10), (0.22, 0, T + 0.30, 0.10), (0.15, 0, T + 0.47, 0.115)])   # torso, leaning forward
    b += bk.tube([(0.13, 0, T + 0.52, 0.05), (0.10, 0, T + 0.63, 0.045)])                           # neck
    b += bk.ball((0.07, 0, T + 0.72), 0.095)                                                          # head
    for s in (-1, 1):
        b += bk.tube([(0.15, s * 0.15, T + 0.50, 0.045), (0.15, s * 0.17, T + 0.25, 0.035),
                      (0.15, s * 0.18, T + 0.05, 0.03)])                                              # straight arm
        b += bk.ball((0.15, s * 0.18, T + 0.03), 0.04)                                                # hand on the bar
        b += bk.tube([(0.24, s * 0.07, T + 0.12, 0.075), (0.0, s * 0.11, T + 0.16, 0.06),
                      (-0.20, s * 0.14, T + 0.18, 0.045), (-0.36, s * 0.16, T + 0.19, 0.032),
                      (-0.46, s * 0.17, T + 0.19, 0.022)])                                            # leg, toes pointed
    return b


def build(B, tier):
    hull(B, [P(u, v, z) for u in (0.17, 0.83) for v in (-0.33, 0.33) for z in (-0.2, 0.08)], "grey_dark", DARK)
    hull(B, box(P(0.5, 0, (0.08 + TOP - 0.15) / 2), (0.14, 0.14, TOP - 0.23), YAW), "grey_dark", DARK)   # post
    hull(B, box(P(0, 0, TOP - 0.075), (SPAN, 0.12, 0.15), YAW), "metal_light", BRONZE)                     # bar
    v, f = bk.blob(figure_balls(), TRIS[tier])
    bk.add(B, v, f, lambda c, n: BRONZE, tile="metal_light", xform=lambda p: P(*p))


CAMERAS = {"sv2014": (((1.75, -9.0, 2.5), (0.0, 0.0, 1.45), 120.0), (600, 500)),     # pano A, see REFS.md
           "side": (((-3.6, -2.4, 1.7), (0.0, 0.0, 1.3), 40.0), (960, 640))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=12_000, max_bytes=400_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes)   # hi/md/lo glbs + <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()
        r = max(HEIGHT, SPAN) * 2.2
        mk.render(os.path.join(OUT, "renders", "overview.png"),
                  ((-r * 0.75, -r * 0.95, r * 0.6), (0.0, 0.0, HEIGHT * 0.5), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
