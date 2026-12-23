"""ART_UCALGARY_ARCH: "The Arch" (Chinook Arch, Bob Loov and Brian Hope, 1967), the red steel arch
over University Gate NW at the south entrance of campus (OSM node/2762720954). It was the arch of
the 1967 pedestrian bridge over Crowchild Trail, moved here in 1986 and painted red in 2017.
References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_UCALGARY_ARCH/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = the OSM node (crown of the arch), z = 0 = road
level there. s runs along the arch (west to east), rotated ROT degrees counter-clockwise from east.
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 2                        # committable reference photos in refs/
O = {"centroid_latlon": [51.0750891, -114.1287239], "osm": {"id": "node/2762720954"}}

ROT = 4.0               # arch axis, degrees CCW from east (Esri aerial: east end ~2.8 m north of the west end)
HALF = 20.0             # half span between the springings (arch ends ~39-43 m apart in the aerial)
Z_SPRING = 2.2          # centre line at the springing, on top of the abutments
Z_CROWN = 11.0          # centre line at the crown (rise / span ~0.24 in ref1/ref2) [inferred]
DEPTH0, DEPTH1 = 0.6, 1.4   # rib depth at the crown and at the springing (tapers, ref2)
WEB = 0.14              # thickness of the side webs at the lip [inferred]
WIDTH = 1.2             # rib width (two red edges ~1-2 m apart in the aerial) [inferred]
HEIGHT = Z_CROWN + DEPTH0 / 2
RED = (0.89, 0.15, 0.13)    # neutral (236) x tint ~ sRGB (210, 35, 31)
CONC = (0.95, 0.93, 0.9)
NSEG = 28


def uv(B, tile):
    """UV of a flat colour: swatch centre, or the middle of a tile strip (neutral)."""
    if tile in mk.TRIM["swatches"]:
        u, v = mk.TRIM["swatches"][tile]["uv"]
        return (u, 1 - v)
    b, t = B.strip(tile)
    return (0.5, (b + t) / 2)


def face(B, pts, tile, tint=(1, 1, 1), facing=None):
    f = B.face([tuple(map(float, p)) for p in pts], [uv(B, tile)] * len(pts), tint, facing)
    return f


def P(s, a, z):
    """(s along the arch, a across it to the left/north, z) -> model xyz."""
    r = math.radians(ROT)
    return (s * math.cos(r) - a * math.sin(r), s * math.sin(r) + a * math.cos(r), z)


def rib(B):
    """Circular-arc rib, depth tapering from the springings to the crown. Its underside is a trough: the two side webs hang
    below the soffit plate, so at the steep ends you see two flanges with a dark groove between them [seen, art guide photo]."""
    c = HALF
    h = Z_CROWN - Z_SPRING
    R = (c * c + h * h) / (2 * h)
    zc = Z_CROWN - R
    a0 = math.asin(c / R)
    w, i = WIDTH / 2, WIDTH / 2 - WEB
    secs = []
    for k in range(NSEG + 1):
        t = -a0 + 2 * a0 * k / NSEG
        s, z = R * math.sin(t), zc + R * math.cos(t)
        d = DEPTH0 + (DEPTH1 - DEPTH0) * (abs(s) / c) ** 2
        at = lambda a, o: P(s + math.sin(t) * o, a, z + math.cos(t) * o)
        top, bot, sof = d / 2, -d / 2, d / 2 - 0.45 * d
        secs.append([at(-w, top), at(w, top), at(w, bot), at(i, bot), at(i, sof), at(-i, sof), at(-i, bot), at(-w, bot)])
    ax = math.radians(ROT)
    north = np.array([-math.sin(ax), math.cos(ax), 0.0])
    for k0, k1 in zip(secs[:-1], secs[1:]):
        up = np.subtract(k0[0], k0[7])
        for j, out in enumerate((up, north, -up, -north, -up, north, -up, -north)):   # top, side, lip, inside, soffit, inside, lip, side
            face(B, [k0[j], k1[j], k1[(j + 1) % 8], k0[(j + 1) % 8]], "neutral", RED, facing=tuple(out))


def abutment(B, s0, s1):
    """Light concrete block under each springing (ref1/ref2), down to z = -1 for the slope."""
    ring = mk.ring([P(s0, -1.2, 0)[:2], P(s1, -1.2, 0)[:2], P(s1, 1.2, 0)[:2], P(s0, 1.2, 0)[:2]])
    mk.extrude(B, ring, [(-1.0, 2.0, "concrete", CONC)], roof="concrete")


def build():
    B = mk.Builder()
    rib(B)
    abutment(B, -HALF - 2.4, -HALF + 0.6)
    abutment(B, HALF - 0.6, HALF + 2.4)
    return B


# ---------------------------------------------------------------- cameras ----
CAMERAS = {
    "walk_s": (((2.0, -38.0, 1.6), (0.0, 0.0, 5.0), 30.0), (960, 640)),
}
# eye-matched to refs/ref1_arch2.jpg (Commons "University of Calgary Arch 2", 2007, before the red paint)
CMP = {"ref1_arch2": (((-1.0, -27.0, 1.5), (1.0, 0.0, 6.0), 22.0), (768, 573))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    obj = mk.finish(build(), CODE)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         name="The Arch (University of Calgary Arch)", artist="Bob Loov, Brian Hope",
                         year=1967)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-30.0, -32.0, 18.0), (0.0, 0.0, 4.0), 35.0), (960, 640))
        for name, (cam, size) in {**CAMERAS, **CMP}.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
