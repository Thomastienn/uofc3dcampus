"""ART_L_STRADDLE: "L-Straddle", Marc Mellon: bronze of a young gymnast holding a straddle L-support
on a bar carried by one dark square post, on the grass at the south face of the glass link by the
Kinesiology door (OSM node/2762720959 is about 12 m ESE; moved after two Street View panos, see
refpack/REFS.md). The figure is lofted and remeshed (models/_tools/figurekit.py).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_L_STRADDLE/build.py"); result = ns["main"]()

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
from blobkit import box, hull  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE

O ={"centroid_latlon": [51.078151, -114.132694], "osm": {"id": "node/2762720959"}}   # moved, see REFS.md
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "L-Straddle", "artist": "Marc Mellon"}

# ---------------------------------------------------------------- BUILD ----
BRONZE = (0.62, 0.53, 0.45)     # sRGB tint on `white`: worn grey-brown bronze with a soft sheen [seen]
BEAM = (0.56, 0.42, 0.33)       # the beam: browner bronze [seen]
POST = (0.42, 0.40, 0.38)       # square post: dark weathered bronze [seen]
YAW = 11.0                      # bar axis +u, degrees CCW from east; the legs point -u (WSW) [seen, SV]
TOP = 1.2                       # top of the bar above the grass [seen, SV scale]
HEIGHT = TOP + 0.84             # top of the head [seen, SV scale]
SPAN = 1.5                      # bar length [seen, SV scale]
TRIS = {"hi": 5700, "md": 1500, "lo": 450}


def P(u, v, z):
    """(u along the bar, v across it, z) -> model."""
    a = math.radians(YAW)
    return (u * math.cos(a) - v * math.sin(a), u * math.sin(a) + v * math.cos(a), z)


def figure():
    """Girl in a straddle L-support -> (parts, head centre). Local frame: x forward (model -u), y her left,
    z above the bar. Hands together on the bar, straight arms, shoulders over them, hips behind, legs wide and level,
    toes pointed, chin up, hair in two short bunches [seen, art guide and Everyday Tourist photos]."""
    k = 0.92
    hips = (-0.20, 0.080, 0.20), (-0.20, -0.080, 0.20)
    sh = (0.0, 0.158, 0.535), (0.0, -0.158, 0.535)
    neck, head = (-0.01, 0, 0.585), (0.045, 0, 0.735)
    parts = fk.torso((-0.215, 0, 0.21), (-0.185, 0, 0.32), (-0.085, 0, 0.45), neck, hips, sh, k)
    parts += fk.neck(neck, head, (0, 1, 0), k) + fk.head(head, (1, 0.3, 0.12), (-0.12, 0, 1), k, hair=0.013)
    for s in (1, -1):
        a = math.radians(70)                                     # half the straddle
        d, n = np.array([math.cos(a), s * math.sin(a), 0.0]), np.array([math.sin(a), -s * math.cos(a), 0.0])
        h = np.array(hips[0 if s > 0 else 1])
        knee, ankle = h + d * 0.40 + (0, 0, 0.005), h + d * 0.76 + (0, 0, 0.0)
        parts += fk.leg(h, knee, ankle, h + d * 0.95 + (0, 0, 0.005), n, k)
        w = np.array([-0.005 - 0.03 * s, s * 0.028, 0.050])      # one hand just ahead of the other
        parts += fk.arm(sh[0 if s > 0 else 1], (0.012, s * 0.092, 0.29), w, w + (0.05, s * 0.125, -0.028), (0, s * 0.1, -1), k,
                        spread=0.35, curl=(0.1, s * 0.15, -1.0))
        ear = np.array([-0.005, s * 0.066, 0.765])               # bunch of hair
        parts += [fk.loft([(ear, .018, .018), (ear + (-0.016, s * 0.018, 0.002), .024, .028), (ear + (-0.030, s * 0.024, -0.026), .022, .025),
                           (ear + (-0.036, s * 0.022, -0.056), .012, .012)], (1, 0, 0))]
    c, r = np.array([0.045 - 0.02 - 0.012, 0, 0.735 + 0.030]), np.array([0.096, 0.083, 0.086])
    for i in range(7):                                           # strands combed back from the brow
        y = (i - 3) * 0.33
        on = [c + r * (math.cos(a) * math.cos(y), math.sin(y) * (0.75 + 0.25 * math.cos(a)), math.sin(a) * math.cos(y)) for a in (0.42, 0.75, 1.1, 1.4)]
        parts.append(fk.loft([(q, .011, .010 + .004 * (i % 2)) for q in on], (0, 1, 0)))
    return parts, head


_f, _l = np.subtract(P(-1, 0, 0), P(0, 0, 0)), np.subtract(P(0, -1, 0), P(0, 0, 0))
BASIS = np.array([-_f, -_l, (0, 0, 1)]).T                        # model offset (head - point) -> forward, left, -up


def body(p):
    """Figure frame -> model: over the hands' spot on the bar, facing -u."""
    return P(0.19 - p[0], -p[1], TOP + p[2])


def bar(B, tier):
    """Beam with rounded long edges and a hair less at the ends, on one square post."""
    c = 0.022
    sec = [(-0.06 + c, -0.15), (0.06 - c, -0.15), (0.06, -0.15 + c), (0.06, -c), (0.06 - c, 0), (-0.06 + c, 0), (-0.06, -c), (-0.06, -0.15 + c)]
    if tier == "lo":
        sec = [(-0.06, -0.15), (0.06, -0.15), (0.06, 0), (-0.06, 0)]
    h = SPAN / 2
    hull(B, [P(s * (h - 0.012), v, TOP + z) for s in (-1, 1) for v, z in sec] +
         [P(s * h, v * 0.8, TOP - 0.075 + (z + 0.075) * 0.85) for s in (-1, 1) for v, z in sec], "white", BEAM)
    hull(B, [P(u, v, z) for u in (0.17, 0.81) for v in (-0.32, 0.32) for z in (-0.2, 0.06)], "concrete")
    hull(B, box(P(0.49, 0, 0.066), (0.3, 0.3, 0.02), YAW), "metal_light", POST)
    hull(B, box(P(0.49, 0, (0.07 + TOP - 0.15) / 2), (0.13, 0.13, TOP - 0.225), YAW), "metal_light", POST)


def build(B, tier):
    bar(B, tier)
    parts, head = figure()
    v, f = fk.sculpt(parts, TRIS[tier], voxel=0.006, focus=[(head, 0.15, 0.12)] if tier != "lo" else ())


    def tint(c, n):                                              # the hair is a shade darker than the face [seen]
        x, y, z = np.subtract(body(head), c) @ BASIS
        hair = abs(x) < 0.17 and abs(y) < 0.14 and abs(z) < 0.14 and (-z > 0.062 or (x < 0.015 and -z > -0.055))
        return tuple(b * 0.78 for b in BRONZE) if hair else BRONZE
    bk.add(B, v, f, tint, tile="white", xform=body)


CAMERAS = {"front": (((-2.1, 0.75, 1.75), (0.05, 0.0, 1.45), 42.0), (900, 620)),       # as the art guide photo
           "face": (((-1.3, 0.2, 2.0), (0.0, 0.0, 1.8), 60.0), (700, 620)),
           "sv2014": (((1.75, -9.0, 2.5), (0.0, 0.0, 1.45), 120.0), (600, 500)),     # pano A, see REFS.md
           "side": (((-3.6, -2.4, 1.7), (0.0, 0.0, 1.3), 40.0), (960, 640))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=12_000, max_bytes=400_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes, post=mt.stand)   # hi/md/lo glbs + <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()[0].location.z = mt.LAWN
        r = max(HEIGHT, SPAN) * 2.2
        mk.render(os.path.join(OUT, "renders", "overview.png"),
                  ((-r * 0.75, -r * 0.95, r * 0.6), (0.0, 0.0, HEIGHT * 0.5), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
