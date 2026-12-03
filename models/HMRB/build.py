"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered. Defined after build().


# -------------------------------------------------------------------- BUILD ----
# Axis frame of the building: u along the long axis (ESE), v across it (NNE), in metres
# from the model origin. All massing below is in (u, v); M() maps to the model frame.
import math  # noqa: E402

ANG = math.radians(-25.4)
CU, SU = math.cos(ANG), math.sin(ANG)


def M(u, v):
    return (u * CU - v * SU, u * SU + v * CU)


def R(pts):
    return mk.ring([M(u, v) for u, v in pts])


STOREY = 4.9                    # G1..04, floor to floor [LiDAR main roof 24.5 m / 5 storeys]
N = 5
Z_ROOF = N * STOREY             # 24.5, main roof (top of 04)
Z_BAYS = 4 * STOREY             # NE bays stop at 03 (plans 01-03 have them, 04/P1 do not)
Z_PENT = 29.1                   # P1 mechanical attic, solid precast [LiDAR HRDEM 2020 29.1 m]
HEIGHT = Z_PENT + 0.4

BROWN = (0.5, 0.45, 0.42)      # tint on the light precast spandrels of ribbon_window
BROWN_N = (0.44, 0.39, 0.36)    # same colour on the near-white neutral tile
GLASS_T = (0.9, 0.95, 0.95)


def slope_quad(B, pts, tile, tint=(1, 1, 1)):
    """Sloped/vertical glass quad; U along the first edge at real tile width."""
    w = mk.TRIM["tiles"][tile]["width_m"]
    L = math.dist(pts[0][:2], pts[1][:2]) or math.dist(pts[0], pts[1])
    b, t = B.strip(tile)
    B.face(pts, [(0, b), (L / w, b), (L / w, t), (0, t)], tint)


def build():
    B = mk.Builder()
    rng = random.Random(1)
    # Main lab block: floor 04 outline (plan), G1..04 punched ribbon windows, brown precast.
    main = mk.ring(O["floors"]["04"]["polygons"][0]["exterior"])
    mk.extrude(B, main, mk.storeys(0, Z_ROOF, N, "ribbon_window", BROWN), roof=None, rng=rng, jit=(0.94, 1.0))
    mk.extrude(B, main, [(Z_ROOF, Z_ROOF + 0.9, "neutral", BROWN_N)], roof=None)
    mk.parapet(B, main, Z_ROOF, h=0.9, t=0.3, outer=None, inner="concrete", cap="concrete", roof="roof_gravel")
    # Two projecting bays on the NE face, G1..03 (plans 01-03).
    for u0, u1 in ((-19.2, -7.4), (1.2, 13.1)):
        bay = R([(u0, 10.6), (u1, 10.6), (u1, 14.5), (u0, 14.5)])
        mk.extrude(B, bay, mk.storeys(0, Z_BAYS, 4, "ribbon_window", BROWN), roof=None, rng=rng, jit=(0.94, 1.0))
        mk.extrude(B, bay, [(Z_BAYS, Z_BAYS + 0.6, "neutral", BROWN_N)], roof=None)
        mk.parapet(B, bay, Z_BAYS, h=0.6, t=0.25, outer=None, inner="concrete", cap="concrete", roof="roof_gravel")
    # P1 mechanical attic over the NW two thirds (satellite), flush with the NW end wall (photo).
    pent = R([(-30.9, -12.0), (28.3, -12.0), (28.3, 9.2), (-27.3, 9.2), (-30.9, 5.6)])
    mk.prism(B, pent, Z_ROOF, Z_PENT, "neutral", top="roof_gravel", tint=BROWN_N)
    # Skylit atrium: lean-to along the SW face, barrel-vaulted arm round the SE end.
    # Its SW and SE sides abut HSC and are not walled (HSC models them).
    zl, zh = 13.0, 17.5                               # lean-to low (HSC side) and high edge
    lean = [(-24.6, -30.9), (48.0, -30.9), (48.0, -22.0), (-24.6, -22.0)]
    p = [(*M(u, v), zl if v < -25 else zh) for u, v in lean]
    slope_quad(B, p, "curtain_clear", GLASS_T)
    W = mk.Wall(B, M(-24.6, -22.0), M(-24.6, -30.9))  # NW end faces the HRIC atrium
    W.quad(0, None, 0, zl, "curtain_clear", tint=GLASS_T, stack=True)
    end = [(*M(-24.6, -30.9), zl), (*M(-24.6, -22.0), zh), (*M(-24.6, -22.0), zl)]
    B.face(end, B.uv_flat("glass_black", end), facing=(*M(-1, 0), 0))
    # SE arm: quarter-round glass vault, high against the HMRB SE wall, curving down to a
    # vertical glass wall on the HSC side; its NE end is the arched glass gable (photo).
    ua, ub, vs, vn = 48.0, 60.5, -30.9, 11.7
    zh, zs, n = 17.5, 11.0, 6
    prof = [(ua + (ub - ua) * math.sin(math.pi / 2 * i / n), zs + (zh - zs) * math.cos(math.pi / 2 * i / n))
            for i in range(n + 1)]
    for (u0, z0), (u1, z1) in zip(prof, prof[1:]):
        slope_quad(B, [(*M(u0, vn), z0), (*M(u1, vn), z1), (*M(u1, vs), z1), (*M(u0, vs), z0)],
                   "glass_pale", GLASS_T)
    G = mk.Wall(B, M(ub, vn), M(ua, vn))               # NE gable, faces NNE
    G.quad(0, None, 0, 4.5, "storefront")
    G.quad(0, None, 4.5, zs, "curtain_clear", tint=GLASS_T, stack=True)
    w = mk.TRIM["tiles"]["curtain_clear"]["width_m"]
    bt, tp = B.strip("curtain_clear")
    arch = [(ua, zs)] + prof
    B.face([(*M(u, vn), z) for u, z in arch],
           [((ub - u) / w, bt + (z - zs) / (zh - zs) * (tp - bt)) for u, z in arch], GLASS_T,
           facing=(*M(0, 1), 0))
    # Pedway north to the parkade at level 01: only the half nearest HMRB (17 m).
    a, d = M(55.9, vn), (6.3 / 34.0, 33.4 / 34.0)
    nx, ny = d[1], -d[0]
    ped = mk.ring([(a[0] + nx * s + d[0] * t, a[1] + ny * s + d[1] * t) for s, t in ((-2, 0), (2, 0), (2, 17), (-2, 17))])
    mk.extrude(B, ped, [(STOREY + 0.6, STOREY + 3.8, "curtain_clear", GLASS_T)], roof="metal_light")
    B.poly(ped, STOREY, "grey_mid", up=False)
    mk.extrude(B, ped, [(STOREY, STOREY + 0.6, "grey_mid")], roof=None)
    return mk.finish(B, CODE)


# No committable photos: these cameras only mimic the view-only photos (renders/view_only/).
CAMERAS = {
    "view_only/vo_nw": (((*M(-75, 2), 1.6), (*M(-28, -4), 13.0), 22), (640, 480)),
    "view_only/vo_ne": (((*M(62, 40), 1.6), (*M(48, 10), 13.0), 24), (640, 480)),
    "view_only/overview_ne": (mk.overview_cam(O, HEIGHT, bearing_deg=30.0), (640, 480)),
}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
