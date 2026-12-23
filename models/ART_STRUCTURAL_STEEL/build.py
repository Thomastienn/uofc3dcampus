"""ART_STRUCTURAL_STEEL: "Structural Steel", the yellow steel-connection teaching sculpture beside
Engineering Block F (OSM node/2762720966); a CISC Alberta teaching aid of 1997 in the style of
Duane Ellifritt's steel sculpture. References in refpack/REFS.md. The origin is the centre of the
yellow frame on the Esri aerial, 2.7 m WNW of the OSM node.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_STRUCTURAL_STEEL/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
from blobkit import face, hull, pipe  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE

O ={"centroid_latlon": [51.0792513, -114.1323288], "osm": {"id": "node/2762720966"}}
REFS = 0                        # committable reference photos in refs/ (none found)
EXTRA = {"name": "Structural Steel", "note": "placed on the Esri aerial position, 2.7 m WNW of the OSM node"}

# ---------------------------------------------------------------- BUILD ----
YELLOW = (1.0, 0.78, 0.12)      # sRGB tint on `neutral`: safety yellow [seen, Esri aerial, SV 2026]
DARK = (0.22, 0.22, 0.24)       # plaque lectern [seen, SV 2026]
HEIGHT = 3.3                    # top of the truss [seen, SV 2026 scale: column ~0.3 m]
SPAN = 2.7                      # E-W reach of the beams [seen, SV 2026]
YAW = -8.0                      # beam plane, degrees CCW from east [seen, aerial]


def P(x, y, z):
    """(x along the beam plane, y toward its back (north), z) -> model."""
    a = math.radians(YAW)
    return (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z)


def bar(B, a, b, w, d, tint=YELLOW, off=(0, 0)):
    """Straight member a->b of section w (sideways) x d (upright), shifted by off in its own section."""
    a, b = np.array(P(*a), float), np.array(P(*b), float)
    u = (b - a) / np.linalg.norm(b - a)
    side = np.cross((0, 0, 1), u) if abs(u[2]) < 0.9 else np.array(P(1.0, 0, 0))
    side /= np.linalg.norm(side)
    up = np.cross(u, side)
    o = side * off[0] + up * off[1]
    hull(B, [p + o + i * side * w / 2 + j * up * d / 2 for p in (a, b) for i in (-1, 1) for j in (-1, 1)], "neutral", tint)


def ibeam(B, a, b, d=0.3, w=0.2, t=0.018):
    """Wide-flange member a->b: two flanges (w wide) and a web, depth d; web vertical for level members."""
    for o, bw, bd in ((d / 2 - t / 2, w, t), (t / 2 - d / 2, w, t), (0, t, d - 2 * t)):
        bar(B, a, b, bw, bd, off=(0, o))


def plate(B, x0, x1, y0, y1, z0, z1, tint=YELLOW):
    hull(B, [P(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], "neutral", tint)


def bolts(B, at, du, dv, nu, nv, out):
    """nu x nv galvanised bolt heads from `at`, steps du and dv, standing off along out."""
    o = np.array(out, float)
    with mt.tier(B, "hi"):
        for i in range(nu):
            for j in range(nv):
                c = np.array(at, float) + np.array(du) * i + np.array(dv) * j
                n = np.array([o[1], o[0], 0]) if not o[2] else np.array([1.0, 0, 0])
                m = np.cross(o, n)
                quad = [c + n * 0.015 * p + m * 0.015 * q for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                hull(B, [P(*q) for q in quad] + [P(*(c + o * 0.018 + (q - c) * 0.6)) for q in quad], "metal_light", (0.95, 0.95, 0.95))


def joist(B, x, y0, y1, zt, zb, n):
    """Light open-web joist along y: angle chords, uprights and zigzag."""
    bar(B, (x, y0, zt), (x, y1, zt), 0.06, 0.045)
    bar(B, (x, y0, zb), (x, y1, zb), 0.06, 0.045)
    ys = np.linspace(y0, y1, n + 1)
    for i, y in enumerate(ys[1:], 1):
        bar(B, (x, y, zt), (x, y, zb), 0.028, 0.028)
        lo, hi = (zb, zt) if i % 2 == 0 else (zt, zb)
        bar(B, (x, ys[i - 1], lo), (x, y, hi), 0.028, 0.028)


def build(B):
    """CISC-style connection tree: one column carrying a sample of every steel joint. x = west-east, y = south-north
    [seen from the south, UC Geospatial SV Jul 2026, and from the south-west, Everyday Tourist 2018]."""
    hull(B, [P(x, y, z) for x in (-1.25, 1.2) for y in (-1.2, 1.1) for z in (-0.1, 0.06)], "concrete")
    plate(B, -0.27, 0.27, -0.27, 0.27, 0.06, 0.10)                                       # base plate, stiffeners, anchor bolts
    for s in (-1, 1):
        with mt.tier(B, "md"):
            plate(B, s * 0.15, s * 0.25, -0.012, 0.012, 0.10, 0.22)
        bolts(B, (s * 0.21, -0.21, 0.10), (0, 0.42, 0), (0, 0, 0), 2, 1, (0, 0, 1))
    ibeam(B, (0, 0, 0.10), (0, 0, 2.62), 0.30, 0.30, 0.022)                               # column
    for s in (-1, 1):                                                                     # splice plates on both flanges
        plate(B, -0.13, 0.13, s * 0.15, s * 0.166, 1.45, 1.85)
        bolts(B, (-0.09, s * 0.166, 1.50), (0.18, 0, 0), (0, 0, 0.075), 2, 5, (0, s, 0))
    # lower level: deep girders west and east, a deck with purlins on the west one, stubs hung underneath
    ibeam(B, (-1.18, 0, 1.02), (-0.011, 0, 1.02), 0.38, 0.22)
    ibeam(B, (0.011, 0, 1.02), (1.14, 0, 1.02), 0.38, 0.22)
    plate(B, -1.32, -0.17, -0.42, 0.36, 1.275, 1.30)
    for y in (-0.38, -0.05, 0.30):
        bar(B, (-1.32, y, 1.242), (-0.17, y, 1.242), 0.05, 0.062)
    ibeam(B, (-0.86, -0.42, 0.70), (-0.86, 0.42, 0.70), 0.24, 0.20)
    ibeam(B, (0.42, -0.30, 0.74), (0.42, 0.30, 0.74), 0.17, 0.14)
    for x, y in ((-0.17, 1), (-0.17, -1), (0.17, 1), (0.17, -1)):                         # web cleats
        with mt.tier(B, "md"):
            plate(B, min(x, x * 1.7), max(x, x * 1.7), y * 0.010, y * 0.024, 0.88, 1.16)
        bolts(B, (x * 1.4, y * 0.024, 0.92), (0, 0, 0.066), (0, 0, 0), 4, 1, (0, y, 0))
    # south arm: girder with end stiffener, small beam coped into it, the round brace up to the column; a shorter north arm
    ibeam(B, (0, -0.15, 0.80), (0, -1.22, 0.80), 0.40, 0.24)
    plate(B, -0.12, 0.12, -1.02, -1.004, 0.62, 0.98)
    ibeam(B, (-0.42, -0.62, 0.84), (0.34, -0.62, 0.84), 0.20, 0.13)
    plate(B, -0.10, 0.10, -1.10, -0.86, 1.0, 1.02)
    pipe(B, [P(0, -0.96, 1.01), P(0, -0.16, 1.92)], 0.05, "neutral", YELLOW, n=8)
    bolts(B, (-0.07, -0.20, 1.0), (0.14, 0, 0), (0, -0.09, 0), 2, 3, (0, 0, 1))
    ibeam(B, (0, 0.15, 0.98), (0, 1.0, 0.98), 0.34, 0.2)
    ibeam(B, (-0.36, 0.72, 1.24), (0.5, 0.72, 1.24), 0.16, 0.12)
    # upper level: big girders south and north, small beams across them
    ibeam(B, (0, -0.15, 2.06), (0, -1.25, 2.06), 0.32, 0.22)
    plate(B, 0.011, 0.05, -0.78, -0.68, 2.0, 2.1)
    ibeam(B, (0, 0.15, 2.0), (0, 1.05, 2.0), 0.28, 0.20)
    ibeam(B, (-0.55, 0.62, 1.78), (0.55, 0.62, 1.78), 0.16, 0.14)
    ibeam(B, (0.02, 0.2, 2.42), (0.02, 0.95, 2.42), 0.18, 0.16)
    for y in (-0.16, 0.16):
        bolts(B, (-0.09, y * 1.05, 1.94), (0.18, 0, 0), (0, 0, 0.08), 2, 4, (0, math.copysign(1, y), 0))
    # west truss: square-tube chords, one upright, three diagonals
    bar(B, (0.0, 0, 2.95), (-1.22, 0, 2.95), 0.11, 0.12)
    bar(B, (-0.15, 0, 1.87), (-1.20, 0, 1.87), 0.13, 0.11)
    bar(B, (0.0, 0, 2.62), (0.0, 0, 3.01), 0.11, 0.12)
    for a, b in (((-0.80, 0, 1.92), (-0.80, 0, 2.90)), ((-0.74, 0, 1.93), (-0.12, 0, 2.78)), ((-0.84, 0, 1.93), (-1.16, 0, 2.34))):
        bar(B, a, b, 0.06, 0.07)
    # east truss: heavier wide-flange chords, the top one rising outwards
    ibeam(B, (0.15, 0, 1.90), (1.10, 0, 1.90), 0.16, 0.14)
    ibeam(B, (0.15, 0, 2.52), (1.08, 0, 2.70), 0.15, 0.14)
    for a, b in (((0.62, 0, 1.98), (0.62, 0, 2.55)), ((0.58, 0, 1.98), (0.15, 0, 2.40)), ((0.66, 0, 1.98), (1.06, 0, 2.30))):
        bar(B, a, b, 0.07, 0.08)
    plate(B, 0.42, 0.82, -0.008, 0.008, 1.96, 2.14)                                       # gusset
    joist(B, -0.12, -0.05, -1.45, 3.02, 2.56, 3)                                          # joists: south off the column, north off the west truss
    joist(B, -0.80, -0.12, 1.30, 3.04, 2.66, 3)
    plate(B, -0.17, 0.17, -0.17, 0.17, 2.62, 2.645)
    # plaque on its leaning post at the south-west: grey plate, white rim and lines [seen]; its small print is drawn as lines
    bar(B, (-0.42, -0.98, 0.06), (-0.52, -1.10, 0.60), 0.05, 0.05, DARK)
    c, r, u = np.array([-0.54, -1.13, 0.66]), np.array([0.80, -0.60, 0.0]), np.array([0.30, 0.40, 0.866])
    n = np.cross(r, u)
    q = lambda a, b, o=0.0: P(*(c + r * a + u * b + n * o))
    hull(B, [q(a, b, o) for a in (-0.24, 0.24) for b in (-0.17, 0.17) for o in (-0.012, 0.0)], "neutral", (0.86, 0.87, 0.88))
    out = tuple(np.subtract(q(0, 0, 1), q(0, 0)))
    face(B, [q(a, b, 0.002) for a, b in ((-0.228, -0.158), (0.228, -0.158), (0.228, 0.158), (-0.228, 0.158))], "neutral", (0.42, 0.45, 0.48), out=out)
    with mt.tier(B, "hi"):
        lines = [(0, 0.115, 0.17)] + [(0, z, w) for z, w in ((0.135, 0.10), (0.085, 0.30), (0.055, 0.40), (0.022, 0.21), (-0.132, 0.18))]
        lines += [(s * 0.11, -0.022 - 0.016 * i, 0.13 + 0.02 * ((i * 5 + s) % 3)) for s in (-1, 1) for i in range(6)]
        for a, b, w in lines:
            h = 0.006 if b == 0.115 else 0.004
            face(B, [q(a - w / 2, b - h, 0.004), q(a + w / 2, b - h, 0.004), q(a + w / 2, b + h, 0.004), q(a - w / 2, b + h, 0.004)],
                 "neutral", (0.9, 0.9, 0.9), out=out)


CAMERAS = {"sw": (((-3.1, -4.3, 1.5), (-0.05, -0.05, 1.65), 40.0), (680, 900)),      # as the Everyday Tourist photo
           "sv2026": (((0.85, -14.4, 1.9), (0.0, 0.0, 1.65), 90.0), (900, 632))}     # UC Geospatial pano


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=4000, max_bytes=250_000):
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    mt.stand(obj, mt.LAWN)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()[0].location.z = mt.LAWN
        r = max(HEIGHT, SPAN) * 2.2
        mk.render(os.path.join(OUT, "renders", "overview.png"),
                  ((-r * 0.75, -r * 0.95, r * 0.6), (0.0, 0.0, HEIGHT * 0.4), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
