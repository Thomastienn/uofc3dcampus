"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import math
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402
import numpy as np  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}


# -------------------------------------------------------------------- BUILD ----
# Biological Sciences (1972, D.S. Stevens & Partners): a 5-storey beige concrete lab block over
# a B1 that is exposed on the downhill S side, about 77 x 62 m, rotated ~30 deg, with solid
# chamfered stair towers on the four corners, paired full-height piers and a dark metal
# mechanical penthouse in the middle of the roof. See refpack/REFS.md.
# Heights: City of Calgary 3D Buildings (struct 1382340): grade 1106.5 (S corner) to 1111.5
# (N corner), highest roof point 1137.8 on the penthouse; z = 0 = level 01 ~ 1110.8, so the
# B1 floor (-4.5) sits at the S-corner grade.
STOREY = 4.5                    # floor-to-floor; 5 rows 01-05 + top fascia fit 24 m [UCalgary drone]
ZB = -STOREY                    # B1 floor ~ S-corner grade (-4.7) [Calgary 3D]
ZR = 5 * STOREY                 # roof of floor 05 (plans 01-05)
PAR = 2.0                       # fascia above the roof slab: top band ~1 window pitch tall [drone]
ZPIER = ZR + PAR + 0.8          # pier tops stand ~1 m proud of the parapet [drone]
ZT = ZR + PAR + 2.0             # stair tower tops (roof door) ~2 m above the parapet [drone]
ZP = ZR + 4.5                   # penthouse roof = Calgary max 1137.8 with z0 = 1110.8 [Calgary 3D, drone]
HEIGHT = ZP + 1.0

WALL = (0.90, 0.84, 0.78)       # beige concrete, a little pink-grey [drone]
ROOF = (0.72, 0.70, 0.66)       # grey-tan roof pavers [drone]
PH = (0.42, 0.40, 0.33)         # dark olive metal penthouse cladding [drone]
PLAN_SHIFT = (-0.75, 0.25)      # plans sit 0.75 m E / 0.25 m S of OSM (best-fit IoU); Esri roof agrees
# corner stair towers: OSM protrusion vertices; their mean is the tower centre; also used to
# find where the piers start along each face
TOWERS = [
    [(-40.2, 9.8), (-41.0, 9.3), (-42.6, 10.8), (-43.1, 13.0), (-36.7, 16.5), (-35.8, 15.8), (-34.6, 14.9), (-34.0, 12.7)],
    [(13.5, 43.8), (13.2, 45.0), (19.3, 48.5), (20.7, 47.1), (21.2, 44.9), (20.2, 44.3)],
    [(44.2, 2.8), (48.0, -4.0), (49.1, -3.3), (50.6, -4.9), (51.0, -6.9), (45.0, -10.3), (44.4, -9.8)],
    [(-5.0, -37.9), (-4.9, -39.0), (-11.0, -42.6), (-12.7, -40.8), (-13.2, -38.8), (-12.5, -38.4)],
]


def _pull_in(fit, dist=1800.0):
    """Near-orthographic fit lands far out (past clip_end): slide the camera along its view
    axis to `dist` m and scale the lens so the image barely changes (as in models/AB)."""
    loc, tgt = np.array(fit["loc"]), np.array(fit["target"])
    fwd = (tgt - loc) / np.linalg.norm(tgt - loc)
    d0 = float(-loc @ fwd)
    return {**fit, "loc": (loc + fwd * (d0 - dist)).tolist(), "target": (tgt + fwd * (d0 - dist)).tolist(),
            "lens": fit["lens"] * dist / d0}


# ref1: crop of the Commons campus aerial (from the SSW, high). Points: main-block corners
# (OSM face lines intersected) W/N/E at the stair-tower tops, S at the parapet, S/W/E at grade.
_W, _N, _E, _S = (-45.0, 10.6), (22.4, 48.9), (52.7, -5.1), (-13.9, -42.9)
CAMERAS["ref1_qyd_aerial"] = (_pull_in(mk.fit_camera(
    [(*_W, ZT), (*_N, ZT), (*_E, ZT), (*_S, ZR + PAR), (*_S, ZB), (*_W, ZB), (*_E, ZB)],
    [(55, 75), (157, 50), (238, 102), (128, 123), (133, 177), (60, 125), (230, 148)],
    (300, 200), guess=((-600, -1600, 1100), (0, 0, 0), 400))), (300, 200))

# vo_dji0911 (view only, not committed): UCalgary drone pano from the NE over Campus Drive,
# crop 1000 x 600 at +1000+254 of the 2000 px page image. Points: E, N, W tower tops,
# penthouse E and N corners (top, base). The pano projection stretches widths ~1.3x off-axis,
# so this fit is for the side-by-side only, not for measuring.
CAMERAS["vo_dji0911"] = (mk.fit_camera(
    [(47.5, -5.1, ZT), (18.0, 45.6, ZT), (-38.5, 12.85, ZT), (21.05, -4.65, ZP), (6.35, 20.95, ZP),
     (21.05, -4.65, ZR), (6.35, 20.95, ZR)],
    [(245, 323.5), (757.5, 292), (601.7, 197.7), (389, 259.5), (595, 252), (387.5, 286), (597.5, 277)],
    (1000, 600), guess=((94, 44, 50), (50, 25, 33), 22)), (1000, 600))

# vo_esri (view only): vertical view matching refs/view_only/vo_esri_aerial.jpg (bbox lon
# -114.1270..-114.1243, lat 51.0789..51.0809) stretched to 768 x 902 so metres are square.
CAMERAS["vo_esri"] = (((2.2, -1.5, 1800.0), (2.2, -1.0, 0.0), 36.0 * 1800 / 189.0), (768, 902))


def pier(B, W, u0, u1, o0=-1.0, o1=0.6, z0=ZB, z1=ZPIER):
    """Full-height pier standing out of wall W, in the wall concrete (W.box takes no tint)."""
    p = W.p
    W.quad(u0, u1, z0, z1, "cream_precast", off=o1, tint=WALL, stack=True)
    for u, sgn in ((u0, -1), (u1, 1)):
        pts = [p(u, o0, z0), p(u, o1, z0), p(u, o1, z1), p(u, o0, z1)]
        B.face(pts, B.uv_flat("cream", pts), tint=WALL, facing=(W.d[0] * sgn, W.d[1] * sgn, 0))
    W.hquad(u0, u1, o0, o1, z1, "cream", up=True)


def build():
    fp = mk.ring(O["osm_footprint"])
    B = mk.Builder()
    rng = random.Random(1)
    # floors 01-05: recessed strip windows between beige spandrels on every face [drone, aerial]
    mk.extrude(B, fp, mk.storeys(0, ZR, 5, "ribbon_window", WALL), roof=None, rng=rng, jit=(0.94, 1.0))
    # B1: a window row on the downhill S-facing walls (SE, SW) only; plain wall at grade on the
    # uphill NE/NW walls (grade falls 5 m from the N to the S corner) [aerial, Calgary 3D]
    for W in mk.walls(B, fp):
        south = 105 < math.degrees(math.atan2(W.n[0], W.n[1])) % 360 < 285
        W.quad(0, None, ZB, 0, "ribbon_window" if south else "cream_precast", tint=WALL, stack=True)
    mk.parapet(B, fp, ZR, h=PAR, t=0.3, outer="cream_precast", inner="cream_precast", cap="cream", roof=None)
    B.poly(mk.offset_ring(fp, -0.3), ZR, "neutral", tint=ROOF)
    # piers between the corner towers, rooted 1 m inside to bridge the small OSM wall steps.
    # NE (measured) and SW: single, pair, pair, single; NW/SE: 5 evenly spaced [drone; SW, SE aerial]
    short = [0.123, 0.336, 0.408, 0.592, 0.664, 0.877]
    C = [_W, _S, _E, _N]
    for a, b in zip(C, C[1:] + C[:1]):
        W = mk.Wall(B, a, b)
        near = [W.u_of(p) for t in TOWERS for p in t if abs(np.dot(np.subtract(p, a), W.n)) < 9]
        u0, u1 = max(u for u in near if u < W.L / 2), min(u for u in near if u > W.L / 2)
        for f in (short if W.L < 70 else [k / 6 for k in range(1, 6)]):
            u = u0 + f * (u1 - u0)
            pier(B, W, u - 1.0, u + 1.0)
    # corner stair towers: ~6.4 m chamfered squares on the OSM corner protrusions (the full
    # protrusion hull read twice as wide as the photos), roof-door height above the parapet
    for t in TOWERS:
        c = np.mean(t, 0)
        sq = mk.rect(c[0], c[1], 6.4, 6.4, 30)
        ring = [tuple(np.add(p, np.subtract(q, p) * f)) for p, q in zip(sq, sq[1:] + sq[:1]) for f in (0.2, 0.8)]
        mk.prism(B, mk.ring(ring), ZB, ZT, "cream_precast", top="neutral", tint=WALL)
    # central mechanical penthouse (plan P1, shifted onto OSM): dark ribbed metal, light roof
    ph = [(x + PLAN_SHIFT[0], y + PLAN_SHIFT[1]) for x, y in O["floors"]["P1"]["polygons"][0]["exterior"]]
    mk.prism(B, mk.ring(ph), ZR, ZP, "neutral", top="roof_membrane", tint=PH)
    # exhaust shaft on the penthouse NE wall [drone, Esri]
    mk.prism(B, mk.rect(13.6, 9.5, 3.0, 3.0, 30), ZP, ZP + 1.0, "neutral", top="neutral", tint=PH)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm=O["osm"]["id"], name="Biological Sciences")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
