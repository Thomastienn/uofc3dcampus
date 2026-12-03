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
import modelkit as mk  # noqa: E402
import mktiers as mt  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {
    # view-only photo look-alikes (no committable photo exists); renders land in renders/view_only/
    "view_only/vo_se": (((66.0, -40.0, 1.7), (40.0, -14.0, 9.0), 24.0), (480, 640)),     # ~ma1 / gab2
    "view_only/vo_sw": (((-48.0, -40.0, 1.7), (-12.0, -2.0, 8.0), 24.0), (800, 533)),    # ~gab3
    "view_only/vo_e": (((95.0, -14.0, 1.7), (40.0, -4.0, 8.0), 30.0), (800, 533)),       # ~gab1
    "view_only/vo_s": (((29.0, -73.0, 2.5), (33.0, -20.0, 10.0), 28.0), (800, 533)),     # ~SV Jul 2026 sz
}


# -------------------------------------------------------------------- BUILD ----
# Child Development Centre (2007, Kasian). See refpack/REFS.md for what is seen / plan / inferred.
# Since layout.json anchors by polygon overlap, F01-F04 and B1 sit on OSM way/26809277 within
# 0.3 m (extract_plans IoU 0.83-0.98); the P1 sheet is not used (penthouse from LiDAR, below).
# The rings below are
# the plan shapes moved onto the OSM edges (and the Esri roof view), not the raw outlines.json.
STOREY = 4.3
Z1 = 4.6                          # top of the ground storey (F01)
ZR = Z1 + 3 * STOREY              # main roof, F02-F04 above
PARA = 0.6
PH, PH_LO = 5.8, 4.2              # mechanical penthouse: tall west block, lower east L [LiDAR 23.7 / 22.3]
HEIGHT = ZR + PH

UPPER = [(-44.7, -2.4), (-4.8, -2.4), (-4.8, -20.3), (53.7, -20.3), (53.7, -1.8),
         (29.6, -1.8), (29.6, 20.9), (-44.7, 20.9)]                     # F02-F04, OSM-snapped
PODIUM = [[(-53.69, 6.63), (-44.7, 6.62), (-44.7, 20.9), (-38.53, 20.9), (-38.53, 22.79),
           (-53.63, 22.86)],                                            # 1-storey NW wing
          [(-4.8, -25.19), (38.03, -25.19), (38.03, -20.3), (-4.8, -20.3)]]  # south strip
# Penthouse and monitor placed from the LiDAR DSM and Esri (the P1 sheet shift put them ~7 m east).
P1 = mk.rect(13.65, 2.0, 19.7, 29.2)                                    # x 3.8..23.5, y -12.6..16.6
P1_LO = [(23.5, -12.6), (40.2, -12.6), (40.2, -2.2), (29.4, -2.2), (29.4, 10.0), (23.5, 10.0)]
STAIR = mk.rect(-25.6, 4.2, 2.2, 6.2)                                   # P1 stair (plan), same shift
MONITOR = mk.rect(-10.95, 3.85, 29.5, 4.0)                              # louvred roof strip, x -25.7..3.8
DARK_ROOF = [mk.rect(-41.9, 9.25, 5.0, 23.0), mk.rect(-1.5, -11.2, 5.9, 17.6)]  # PV / skylights (Esri)

ZINC = (0.42, 0.47, 0.50)          # pre-weathered zinc (cream spandrels pulled to grey)
RED = (0.80, 0.12, 0.14)
GREYSQ = (0.70, 0.71, 0.72)


def facing(W):
    nx, ny = W.n
    return ("E" if nx > 0 else "W") if abs(nx) > abs(ny) else ("N" if ny > 0 else "S")


def on_ring(W, ring, tol=0.8):
    """True if this wall's midpoint lies on an edge of ring (wall continues above / below)."""
    m = W.p(W.L / 2, 0, 0)[:2]
    for V in mk.walls(None, ring):
        u = V.u_of(m)
        if -tol < u < V.L + tol and abs((m[0] - V.a[0]) * V.n[0] + (m[1] - V.a[1]) * V.n[1]) < tol:
            return True
    return False


def checker(W, rng, z0, z1):
    """White / light-grey panel face with punched windows and scattered red + grey squares."""
    for i in range(3):
        za, zb = z0 + i * STOREY, z0 + (i + 1) * STOREY
        W.quad(0, W.L, za, zb, "precast_punched_25", tint=(0.98, 0.98, 0.98))
        u = rng.uniform(0.3, 2.5)
        while u < W.L - 1.6:
            z = za + rng.choice((0.25, 2.25))
            W.quad(u, u + 1.6, z, z + 1.8, "neutral", off=0.03, tint=RED if rng.random() < 0.45 else GREYSQ)
            u += rng.uniform(2.0, 4.0)
    W.quad(0, W.L, z1, z1 + PARA, "white")


def hand(W, uc):
    """The big dark handprint on the east end (seen): palm, four fingers, thumb."""
    g = (0.55, 0.57, 0.58)
    W.quad(uc - 3.0, uc + 3.0, 8.0, 12.6, "grey_dark", off=0.05, tint=g)
    for k, (du, top) in enumerate(((-2.4, 15.6), (-0.8, 16.6), (0.8, 16.4), (2.4, 15.2))):
        W.quad(uc + du - 0.6, uc + du + 0.6, 12.6, top, "grey_dark", off=0.05, tint=g)
    W.quad(uc + 3.0, uc + 5.2, 10.4, 11.6, "grey_dark", off=0.05, tint=g)


def zinc(W, pv):
    for i in range(3):
        za = Z1 + i * STOREY
        W.quad(0, W.L, za, za + STOREY, "ribbon_window", tint=ZINC)
        if pv:                                       # PV sunshade louvres at each window head
            W.box(0.6, W.L - 0.6, za + 2.75, za + 2.95, 0.0, 1.1, "glass_black")
    W.quad(0, W.L, ZR, ZR + PARA, "metal_light", tint=ZINC)


def build():
    B = mk.Builder()
    rng = random.Random(7)
    up = mk.ring(UPPER)
    osm = mk.ring(O["osm_footprint"])

    # ground storey on the full OSM footprint; podium edges get a fascia
    for W in mk.walls(B, osm):
        f = facing(W)
        tile = {"S": "storefront", "E": "curtain_green", "W": "curtain_green", "N": "curtain_grey"}[f]
        W.quad(0, W.L, -0.3, Z1, tile, tint=mk.jitter(rng, 0.9, 1.0))
        if not on_ring(W, up):
            W.quad(0, W.L, Z1, Z1 + 0.5, "metal_light", tint=ZINC)
        # red-brown brick ground floor at the east end of the south strip, entrance in it [SV Jul 2026]
        mx, my = W.p(W.L / 2, 0, 0)[:2]
        if (f == "S" and abs(my + 25.19) < 0.3) or (f == "E" and abs(mx - 38.03) < 0.3 and my < -20):
            def span(x0, x1):                       # u range of x0..x1 clipped to this wall
                us = sorted((W.u_of((x0, my)), W.u_of((x1, my))))
                return max(us[0], 0), min(us[1], W.L)
            u0, u1 = span(26.0, 38.03) if f == "S" else (0, W.L)
            if u1 - u0 > 0.1:
                W.quad(u0, u1, -0.3, Z1, "brick_red", off=0.02, stack=True, tint=(0.6, 0.48, 0.46))
            u0, u1 = span(31.0, 35.0) if f == "S" else (0, 0)
            if u1 - u0 > 0.1:
                W.quad(u0, u1, 0, 3.0, "storefront", off=0.04)
    for pod in PODIUM:
        B.poly(mk.ring(pod), Z1 + 0.2, "roof_membrane", tint=(0.85, 0.85, 0.85))

    # F02-F04: zinc long faces (PV louvres on the south), checker ends
    for W in mk.walls(B, up):
        f = facing(W)
        if f in "NS":
            zinc(W, pv=f == "S")
        else:
            checker(W, rng, Z1, ZR)
            if f == "E" and W.a[0] > 50:
                hand(W, 8.5)
    mk.parapet(B, up, ZR, h=PARA, t=0.3, outer=None, inner="metal_light", cap="metal_light",
               roof="roof_membrane")
    for r in DARK_ROOF:
        B.poly(mk.ring(r), ZR + 0.05, "glass_black")

    # roof: mechanical penthouse, stair, louvred monitor
    mk.prism(B, mk.ring(P1), ZR, ZR + PH, "metal_seam", top="roof_membrane", tint=(0.8, 0.82, 0.84))
    mk.prism(B, mk.ring(P1_LO), ZR, ZR + PH_LO, "metal_seam", top="roof_membrane", tint=(0.8, 0.82, 0.84))
    mk.prism(B, mk.ring(STAIR), ZR, ZR + 3.0, "metal_seam", tint=(0.8, 0.82, 0.84))
    mk.prism(B, mk.ring(MONITOR), ZR, ZR + 1.4, "louvre_mech", tint=(0.85, 0.85, 0.85))
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         notes="No free photos; view-only refs. Plan sheets 01-04 sit on OSM; penthouse + monitor placed from LiDAR.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
