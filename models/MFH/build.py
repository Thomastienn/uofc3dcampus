"""MFH (Murray Fraser Hall) mobile exterior on the shared trim sheet. Standard pipeline
(models/_tools/TEMPLATE.md); refs in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/MFH/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: MFH.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# -------------------------------------------------------------------- BUILD ----
# MFH: fan-shaped block. F01 fills the OSM ring; F02, F03 and F04 step back toward the SW
# (plan outlines), so the NE side over the lecture theatres is three curved roof terraces
# [plan, seen Esri + Swann Mall photo]. F01 is a tall light precast base with big dark windows
# (white colonnade S, white portal E) [seen hero]; F02-F04 salmon-pink brick with square
# punched windows [seen hero, KartaView]; the NE terrace walls are blank brick [seen Swann].
Z1, Z2, Z3, Z4 = 6.0, 9.55, 13.1, 16.65    # top of F01..F04: F01 = 1.7 storeys [hero rows], M1 inside
PAR = 0.9                                  # parapet height
HEIGHT = Z4 + PAR                          # 17.55; City 3D rooftop 1125.76 - F01 ~1108.2
ZPED = 8.7                                 # pedway roof: City 3D struct 4897 rooftop 1116.89
PLINTH = -1.5                              # walls run below z 0: ground falls ~3 m to the E and SW
PINK = (1.0, 0.80, 0.76)                   # light precast tinted to the photo's salmon-pink
BRICK = (1.0, 0.78, 0.80)                  # buff brick tinted salmon (blank terrace walls)
WHITE = (0.97, 0.97, 0.96)                 # white precast base frame

# F02 plan outline without the column notches and the SW pedway (modelled separately).
F02 = [(-11, 14), (-14, 19), (-43, 3), (-28.5, -23), (-20, -22), (-11, -28), (-11, -36), (23, -36),
       (23, -16), (19, -16), (19, -12), (16, -12), (16, 8), (11, 9), (6, 11), (2, 14), (-2, 18)]
# Level-02 pedway to Craigie Hall C: City 3D struct 4897 outline; only the MFH half (CHC
# models nothing, its NE face is ~6.9 m past the end). Starts 0.5 m inside the MFH SW wall.
PED = [(-27.5, -22.5), (-33.85, -25.45), (-32.05, -28.55), (-25.7, -25.6)]
# Rooms under the E plaza [plan F01, City 3D outline], the MFH end of the ground link to PF.
# W edges 0.3 m inside the MFH E walls (hidden); N tip 0.6 m short of the PF link.
PLAZA = [(22.2, -21.9), (27.6, -22.0), (28.0, -23.4), (27.9, -7.8), (44.6, -1.8), (47.1, -8.8),
         (51.9, -4.5), (47.2, 0.7), (38.9, 15.0), (36.1, 20.0), (30.4, 17.8), (23.5, 16.4),
         (17.1, 16.7), (15.9, 17.0), (15.9, -12.2), (22.2, -12.2)]
# Stair penthouse at the N tip of the F04 roof [seen Esri box, Swann raised brick mass].
PH = (-25.0, 9.6, 5.0, 4.5, 28.8, 3.0)     # cx, cy, w, d, angle, height


def _seg_dist(p, a, b):
    ax, ay = b[0] - a[0], b[1] - a[1]
    t = max(0.0, min(1.0, ((p[0] - a[0]) * ax + (p[1] - a[1]) * ay) / (ax * ax + ay * ay)))
    return math.hypot(p[0] - a[0] - t * ax, p[1] - a[1] - t * ay)


def covered(W, upper, tol=0.7):
    """True if the wall runs along the next floor's outline (flush face, no parapet there)."""
    if upper is None:
        return False
    for f in (0.2, 0.5, 0.8):
        p = W.p(W.L * f, 0, 0)[:2]
        if min(_seg_dist(p, upper[i], upper[(i + 1) % len(upper)]) for i in range(len(upper))) > tol:
            return False
    return True


def blank(W):
    """NE-facing terrace wall over the lecture theatres (blank brick), not the N tip [Swann]."""
    return W.n[1] > 0.3 and max(W.a[1], W.p(W.L, 0, 0)[1]) < 13.5


def portal(W):
    """E face of F02: the white portal frame of the entrance rises through F02 [seen hero]."""
    return W.n[0] > 0.95 and W.a[0] > 22


def floor(B, ring, upper, z0, z1, tile, tint, rng, f01=False):
    """Walls z0..z1, parapet band only where the roof is exposed, then cap + roof."""
    for W in mk.walls(B, ring):
        k = rng.uniform(0.94, 1.0)
        if z0 == Z1 and portal(W):
            W.quad(0, None, z0, z1, "precast_punched_60", tint=WHITE, stack=True)
        elif not f01 and blank(W):
            W.quad(0, None, z0, z1, "brick_buff", tint=tuple(c * k for c in BRICK), stack=True)
        else:
            # F01: one tall row of big windows, not two storeys [seen hero, Swann]
            W.quad(0, None, z0, z1, tile, tint=tuple(c * k for c in tint), stack=not f01)
        if f01:
            W.quad(0, None, PLINTH, z0, "concrete")
        if not covered(W, upper):
            W.quad(0, None, z1, z1 + PAR, "cream_precast" if f01 else "stucco",
                   tint=WHITE if f01 else tuple(c * k for c in PINK))
    mk.parapet(B, ring, z1, h=PAR, outer=None, inner="stucco", cap="cream", roof="roof_membrane")


def _aerial_cam():
    """Fit on ref1_aerial (480 x 300). The photo is near-orthographic, so the fit drifts far
    away with a huge lens; pull the camera in along its ray to 1500 m and scale the lens."""
    zt = HEIGHT
    world = [(22, -36, zt), (22, -36, 0), (-43, 3, zt), (23, -12, zt), (-23, 14, zt)]
    px = [(282, 161), (283, 201), (122, 107), (280, 148), (152, 99)]
    f = mk.fit_camera(world, px, (480, 300), guess=((0, -1400, 520), (0, -10, 8), 370.0))
    tgt = (0.0, -10.0, 8.0)
    d = [a - b for a, b in zip(f["loc"], tgt)]
    dist = math.sqrt(sum(v * v for v in d))
    f["loc"] = [b + v * 1500 / dist for b, v in zip(tgt, d)]
    f["lens"] *= 1500 / dist
    return f


# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
CAMERAS = {"ref1_aerial": (_aerial_cam(), (480, 300))}
# View-only comparison views (renders/view_only/, never committed): hand-placed.
VIEW_ONLY = {
    # hero: mk.fit_camera on 4 points (SE corner top/ground, E face N end top/ground), rms 10.5 px
    "vo_hero": (((57.5, -44.2, 5.6), (14.85, -20.34, 16.27), 31.0), (768, 614)),
    "vo_swann": (((34.0, 52.0, 1.6), (-8.0, 8.0, 8.0), 30.0), (768, 512)),
    "vo_top": (((0.0, 0.0, 400.0), (0.0, 0.01, 0.0), 102.9), (700, 700)),
}


def build():
    fp = mk.ring(O["osm_footprint"])
    f2 = mk.ring(F02)
    f3 = mk.ring(O["floors"]["03"]["polygons"][0]["exterior"])
    f4 = mk.ring(O["floors"]["04"]["polygons"][0]["exterior"])
    B = mk.Builder()
    rng = random.Random(1)

    # F01: tall white-framed glazed base on the whole OSM ring [seen hero S + E, Swann NE].
    floor(B, fp, f2, 0, Z1, "precast_punched_60", WHITE, rng, f01=True)
    # F02-F04: salmon-pink brick with square punched windows, each on its plan outline.
    for ring, up, z0, z1 in ((f2, f3, Z1, Z2), (f3, f4, Z2, Z3), (f4, None, Z3, Z4)):
        floor(B, ring, up, z0, z1, "precast_punched_25", PINK, rng)

    cx, cy, w, d, a, h = PH
    mk.prism(B, mk.rect(cx, cy, w, d, a), Z4, Z4 + h, "brick_buff", top="roof_membrane", tint=BRICK)

    # Pedway: concrete deck fascia, brick walls with large windows [seen KartaView 131275065].
    ped = mk.ring(PED)
    mk.extrude(B, ped, [(Z1 - 1.0, Z1, "concrete"), (Z1, ZPED, "precast_punched_60", PINK)],
               roof="roof_membrane")
    B.poly(ped, Z1 - 1.0, "concrete", up=False)

    # Plaza rooms: low block, top about at grade, exposed where the ground falls to the E [inferred].
    mk.extrude(B, mk.ring(PLAZA), [(-2.5, 0.4, "concrete")], roof="concrete")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
        for name, (cam, size) in VIEW_ONLY.items():
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
