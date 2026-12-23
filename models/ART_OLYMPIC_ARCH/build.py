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

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import blobkit as bk  # noqa: E402
import figurekit as fk  # noqa: E402
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
from blobkit import face, hull  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE

O ={"centroid_latlon": [51.0773785, -114.1319095], "osm": {"id": "way/1303614748"}}
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "Olympic Arch", "artist": "Colette Whiten, Paul Kipps, Jack Diamond"}

# ---------------------------------------------------------------- BUILD ----
CORTEN = (0.42, 0.29, 0.23)     # sRGB tint on `neutral`: rusted weathering steel [seen]
BRONZE = (0.64, 0.77, 0.69)     # sRGB tint on `grey_mid`: bronze gone dark green [seen, art guide photo]
HEIGHT = 4.5                    # apex [seen, ref arch1, people for scale]
SPAN = 10.0
HALF = 3.0                      # feet +-3.0 m along the pad axis [seen, aerials]
WIDTH = 4.0                     # plate width [seen: 4.3-4.7 m on Esri and Bing; SV 2014 north foot ~3.9 m]
T = 0.06                        # plate thickness [inferred]
AX = np.array([-0.0637, 0.998])          # pad long axis (N-S, 3.7 deg west of north) [osm]
AC = np.array([AX[1], -AX[0]])           # across: along the E-W walk
TRIS = {"hi": 464, "md": 200, "lo": 80}   # per figure
PAD = 0.03                      # top of the pads: level with the lawn [seen]
EDGE = 0.45                     # lower edge of the plate above the pad: it hangs in the hands of the figures [seen]


def P(s, w, z):
    """(s along the pad axis, w across it, z) -> model."""
    return (*(s * AX + w * AC), z)


def bow(t):
    """(s along the pad, z) of the plate's middle at t = -1..1: round crown, straight splayed legs [seen]."""
    return HALF * t, 0.1 + (HEIGHT - 0.1) * (1 - abs(t) ** 2.5)


T0 = (1 - (EDGE - 0.1) / (HEIGHT - 0.1)) ** 0.4     # bow() parameter at the plate's lower edge


def lean(z):
    """How far the plate's outer face lies inside HALF at height z (negative: towards the crown)."""
    return HALF * ((1 - (z - 0.1) / (HEIGHT - 0.1)) ** 0.4 - 1) + T / 2


def pusher():
    """Body one long line, both palms on the plate, head between the arms."""
    n, h, sh = (0.38, 0, 1.17), (0.20, 0, 1.17), 0.175
    z = 1.34
    return dict(hips=((0.93, .09, .93), (0.93, -.09, .93)), sh=((0.42, sh, 1.13), (0.42, -sh, 1.13)), waist=(0.78, 0, 1.03), chest=(0.58, 0, 1.12),
                neck=n, head=(h, (-0.6, 0, -0.75), (-0.8, 0, 0.35)),
                legs=((( 0.74, .10, .52), (0.88, .10, .09), (0.66, .11, .035)), ((1.24, -.09, .54), (1.58, -.10, .11), (1.40, -.10, .035))),
                arms=(((0.16, .20, 1.20), (lean(z) + .05, .20, z - .06), (lean(z) + .03, .22, z + .12), (-1, 0, 0)),
                      ((0.16, -.20, 1.20), (lean(z) + .05, -.20, z - .06), (lean(z) + .03, -.22, z + .12), (-1, 0, 0))))


def stooper():
    """Lower and rounder: one palm on the plate, the other hand under its lower edge, knees bent."""
    z = 1.0
    return dict(hips=((0.88, .09, .82), (0.88, -.09, .82)), sh=((0.42, .17, 1.00), (0.40, -.17, 0.94)), waist=(0.76, 0, 0.96), chest=(0.57, 0, 1.02),
                neck=(0.36, 0, 1.00), head=((0.20, 0, 0.98), (-0.55, 0, -0.8), (-0.8, 0, 0.2)),
                legs=(((0.62, .13, .48), (0.80, .12, .09), (0.57, .14, .035)), ((1.06, -.11, .46), (1.42, -.12, .11), (1.22, -.13, .035))),
                arms=(((0.18, .22, 0.98), (lean(z) + .05, .22, z - .05), (lean(z) + .03, .24, z + .13), (-1, 0, 0)),
                      ((0.33, -.21, 0.64), (0.13, -.20, EDGE + .02), (-0.02, -.19, EDGE - .03), (0, 0, 1))))


def leaner():
    """Sits back against the plate, thighs level, arms straight down gripping the edge, chin up."""
    return dict(hips=((0.20, .09, .74), (0.20, -.09, .74)), sh=((0.04, .185, 1.27), (0.04, -.185, 1.27)), waist=(0.13, 0, 0.93), chest=(0.06, 0, 1.12),
                neck=(0.02, 0, 1.33), head=((0.03, 0, 1.50), (1, 0, 0.15), (-0.12, 0, 1)),
                legs=(((0.62, .12, .62), (0.93, .11, .15), (1.16, .13, .045)), ((0.63, -.11, .56), (0.82, -.12, .09), (1.05, -.13, .035))),
                arms=(((0.08, .235, 0.98), (0.10, .24, 0.71), (0.09, .24, 0.53), (0, 1, 0)), ((0.08, -.235, 0.98), (0.10, -.24, 0.71), (0.09, -.24, 0.53), (0, -1, 0))))


def lifter():
    """Back to the plate, folded over at the hips, arms down behind the knees to the edge."""
    return dict(hips=((0.22, .09, .93), (0.22, -.09, .93)), sh=((0.60, .175, 1.00), (0.60, -.175, 1.00)), waist=(0.34, 0, 1.10), chest=(0.50, 0, 1.11),
                neck=(0.66, 0, 1.01), head=((0.76, 0, 0.88), (0.35, 0, -0.9), (0.75, 0, -0.55)),
                legs=(((0.40, .11, .50), (0.36, .11, .09), (0.60, .12, .035)), ((0.27, -.11, .49), (0.12, -.12, .09), (0.36, -.13, .035))),
                arms=(((0.50, .20, 0.72), (0.32, .19, 0.52), (0.16, .18, 0.44), (0, 0, 1)), ((0.46, -.20, 0.72), (0.24, -.20, 0.50), (0.08, -.19, 0.42), (0, 0, 1))))


def person(p):
    """Joints -> figurekit parts; a = out from the plate's foot, c along the plate's edge, z up."""
    parts = fk.torso(np.mean(p["hips"], 0), p["waist"], p["chest"], p["neck"], p["hips"], p["sh"])
    c, fwd, up = p["head"]
    parts += fk.neck(p["neck"], c, (0, 1, 0)) + fk.head(c, fwd, up)
    for h, (k, a, t) in zip(p["hips"], p["legs"]):
        parts += fk.leg(h, k, a, t, (0, 1, 0))
    for h, (e, w, t, palm) in zip(p["sh"], p["arms"]):
        parts += fk.arm(h, e, w, t, palm)
    return parts


def build(B, tier):
    for s in (-1, 1):                                  # a low concrete pad under each foot [seen, SV 2014]
        # in two slabs that meet under the plate's edge: bake/feet.ts then finds ground there and fills no wall under it
        for d0, d1 in ((-1.0, HALF * (T0 - 1)), (HALF * (T0 - 1), 2.0)):
            hull(B, [P(s * (HALF + ds), w, z) for ds in (d0, d1) for w in (-2.92, 2.92) for z in (-0.1, PAD)], "concrete")
    n = {"hi": 24, "md": 16, "lo": 10}[tier]
    curve = [bow(T0 * (-1 + 2 * i / n)) for i in range(n + 1)]
    ends = []
    for i, (s, z) in enumerate(curve):
        a, b = curve[max(i - 1, 0)], curve[min(i + 1, n)]
        d = np.array([b[0] - a[0], b[1] - a[1]]) / math.dist(a, b)
        nr = np.array([-d[1], d[0]]) * T / 2           # outward (up / away from the opening)
        ends.append(((s + nr[0], z + nr[1]), (s - nr[0], z - nr[1])))
    h = WIDTH / 2
    for (o0, i0), (o1, i1) in zip(ends, ends[1:]):
        nrm = np.array([o0[0] - i0[0], o0[1] - i0[1]])
        on = (*(nrm[0] * AX), nrm[1])
        for (p, q), sg in (((o0, o1), 1), ((i0, i1), -1)):
            face(B, [P(p[0], -h, p[1]), P(q[0], -h, q[1]), P(q[0], h, q[1]), P(p[0], h, p[1])], "neutral", CORTEN, out=tuple(sg * c for c in on))
        for sg in (-1, 1):                             # plate edges
            face(B, [P(o0[0], sg * h, o0[1]), P(o1[0], sg * h, o1[1]), P(i1[0], sg * h, i1[1]), P(i0[0], sg * h, i0[1])],
                 "neutral", CORTEN, out=(*(sg * AC), 0))
    for f in B.bm.faces:                               # one bent sheet: no facets along the bow
        if len(f.verts) == 4 and f.calc_area() > 0.5 and min(v.co.z for v in f.verts) > 0.2:
            f.smooth = True
    for (o, i), sg in ((ends[0], -1), (ends[-1], 1)):  # lower edges, held up by the figures' hands
        face(B, [P(o[0], -h, o[1]), P(o[0], h, o[1]), P(i[0], h, i[1]), P(i[0], -h, i[1])], "neutral", CORTEN, out=(0, 0, -1))
    # four life-size figures at each foot, all lifting or pushing [seen at the south foot, art guide photo, from its east
    # edge: lifter, leaner, pusher, stooper]; the north foot repeats them turned round [inferred]
    for pose, c in ((lifter, 1.45), (leaner, 0.55), (pusher, -0.45), (stooper, -1.35)):
        v, f = fk.sculpt(person(pose()), TRIS[tier], voxel=0.009, focus=[(pose()["head"][0], 0.15, 0.1)] if tier == "hi" else ())
        for s in (-1, 1):
            bk.add(B, v, f, lambda q, nn: BRONZE, "grey_mid",
                   lambda q, s=s, c=c: P(s * (HALF + q[0]), -s * (c + q[1]), q[2] + PAD))


CAMERAS = {"south": (((3.6, -9.6, 1.6), (0.3, -1.6, 1.7), 30.0), (900, 600)),          # as the art guide photo
           "figures": (((2.6, -6.4, 1.5), (-0.1, -3.4, 0.85), 30.0), (900, 600)),
           "sv2014": (((16.8, -5.5, 2.5), (0.85, 0.3, 2.0), 24.0), (900, 632))}     # SV May 2014 pano, see REFS.md


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=12_000, max_bytes=400_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes, post=lambda ob: mt.stand(ob, mt.PATH))   # hi/md/lo glbs + <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()[0].location.z = mt.PATH
        r = max(HEIGHT, SPAN) * 2.2
        mk.render(os.path.join(OUT, "renders", "overview.png"),
                  ((-r * 0.75, -r * 0.95, r * 0.6), (0.0, 0.0, HEIGHT * 0.4), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
