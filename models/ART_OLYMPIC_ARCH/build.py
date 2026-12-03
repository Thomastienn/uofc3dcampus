"""ART_OLYMPIC_ARCH: the Olympic Arch (TransCanada PipeLines Arch), Colette Whiten, Paul Kipps and
Jack Diamond, 1988: a bowed weathering-steel plate arching over the walk, pushed up by three
life-size bronze figures at each foot, on low concrete pads; in front of the Kinesiology complex
(OSM way/1303614748, tourism=artwork, area 10 x 6 m = the pad). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_OLYMPIC_ARCH/build.py"); result = ns["main"]()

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


O = {"centroid_latlon": [51.0773785, -114.1319095], "osm": {"id": "way/1303614748"}}
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "Olympic Arch", "artist": "Colette Whiten, Paul Kipps, Jack Diamond"}

# ---------------------------------------------------------------- BUILD ----
CORTEN = (0.42, 0.29, 0.23)     # sRGB tint on `neutral`: rusted weathering steel [seen]
BRONZE = (0.42, 0.5, 0.44)      # sRGB tint on `metal_light`: dark green-patina bronze figures [seen, SV 2014]
HEIGHT = 4.5                    # apex [seen, ref arch1, people for scale]
SPAN = 10.0
HALF = 3.0                      # feet +-3.0 m along the pad axis [seen, aerials]
WIDTH = 4.0                     # plate width [seen: 4.3-4.7 m on Esri and Bing; SV 2014 north foot ~3.9 m]
T = 0.06                        # plate thickness [inferred]
AX = np.array([-0.0637, 0.998])          # pad long axis (N-S, 3.7 deg west of north) [osm]
AC = np.array([AX[1], -AX[0]])           # across: along the E-W walk
TRIS = {"hi": 1200, "md": 600, "lo": 280}   # per figure


def P(s, w, z):
    """(s along the pad axis, w across it, z) -> model."""
    return (*(s * AX + w * AC), z)


def figure_balls():
    """Bent-over figure pushing the plate, ~1.4 m: a = outward from the foot, c across, z up."""
    b = bk.tube([(0.75, 0, 0.9, 0.12), (0.45, 0, 1.12, 0.14), (0.18, 0, 1.26, 0.15)])   # torso, leaning in
    b += bk.tube([(0.12, 0, 1.3, 0.05), (0.04, 0, 1.36, 0.05)]) + bk.ball((-0.02, 0, 1.38), 0.11)   # neck, head
    for s in (-1, 1):
        b += bk.tube([(0.2, s * 0.17, 1.27, 0.05), (-0.05, s * 0.2, 1.2, 0.04), (-0.24, s * 0.22, 1.12, 0.035)])  # arm
        b += bk.ball((-0.26, s * 0.22, 1.12), 0.045)                                                         # hand
    b += bk.tube([(0.75, 0.1, 0.9, 0.085), (0.6, 0.12, 0.5, 0.06), (0.55, 0.13, 0.1, 0.045)])   # front leg, bent
    b += bk.tube([(0.75, -0.1, 0.9, 0.085), (0.98, -0.1, 0.5, 0.06), (1.2, -0.12, 0.1, 0.045)])  # back leg, braced
    for a, c in ((0.6, 0.13), (1.27, -0.12)):
        b += bk.tube([(a - 0.05, c, 0.05, 0.045), (a - 0.17, c, 0.05, 0.04)])                     # feet
    return b


def build(B, tier):
    for s in (-1, 1):                                  # a low concrete pad under each foot [seen, SV 2014]
        hull(B, [P(s * (HALF + ds), w, z) for ds in (-1.0, 2.0) for w in (-2.92, 2.92) for z in (-0.1, 0.1)], "concrete")
    n = 16
    curve = []                                         # bow: round crown, straight splayed legs [seen, ref arch1]
    for i in range(n + 1):
        t = -1 + 2 * i / n
        curve.append((HALF * t, 0.1 + (HEIGHT - 0.1) * (1 - abs(t) ** 2.5)))
    for (s0, z0), (s1, z1) in zip(curve[:-1], curve[1:]):
        d = np.array([s1 - s0, z1 - z0]) / math.hypot(s1 - s0, z1 - z0)
        nrm = np.array([-d[1], d[0]])                  # outward (up / away from the opening)
        outer = [(s0 + nrm[0] * T / 2, z0 + nrm[1] * T / 2), (s1 + nrm[0] * T / 2, z1 + nrm[1] * T / 2)]
        inner = [(s0 - nrm[0] * T / 2, z0 - nrm[1] * T / 2), (s1 - nrm[0] * T / 2, z1 - nrm[1] * T / 2)]
        on = tuple(nrm[0] * AX) + (nrm[1],)
        lo, hi = (-WIDTH / 2,) * 2, (WIDTH / 2,) * 2
        face(B, [P(s, w, z) for (s, z), w in zip(outer, lo)] + [P(s, w, z) for (s, z), w in zip(outer[::-1], hi[::-1])],
             "neutral", CORTEN, out=on)
        face(B, [P(s, w, z) for (s, z), w in zip(inner, lo)] + [P(s, w, z) for (s, z), w in zip(inner[::-1], hi[::-1])],
             "neutral", CORTEN, out=tuple(-c for c in on))
        for w, sg in ((lo, -1), (hi, 1)):              # plate edges
            face(B, [P(outer[0][0], w[0], outer[0][1]), P(outer[1][0], w[1], outer[1][1]), P(inner[1][0], w[1], inner[1][1]),
                     P(inner[0][0], w[0], inner[0][1])], "neutral", CORTEN, out=(*(sg * AC), 0))
    v, f = bk.blob(figure_balls(), TRIS[tier])
    for s in (-1, 1):                                  # three bronze figures pushing at each foot [seen, SV 2014]
        for c, da in ((-1.2, 0.0), (0.0, 0.15), (1.2, 0.0)):
            bk.add(B, v, f, lambda q, nn: BRONZE, "metal_light",
                   lambda q, s=s, c=c, da=da: P(s * (HALF + q[0] + da), c + s * q[1], q[2] + 0.1))


CAMERAS = {"sv2014": (((16.8, -5.5, 2.5), (0.85, 0.3, 2.0), 24.0), (900, 632))}     # SV May 2014 pano, see REFS.md


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=12_000, max_bytes=400_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes)   # hi/md/lo glbs + <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()
        r = max(HEIGHT, SPAN) * 2.2
        mk.render(os.path.join(OUT, "renders", "overview.png"),
                  ((-r * 0.75, -r * 0.95, r * 0.6), (0.0, 0.0, HEIGHT * 0.4), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
