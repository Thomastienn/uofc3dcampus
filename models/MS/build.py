"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import math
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
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}
# View-only check camera: UCalgary drone pano (Science Theatres page), crop 900x1050+3000+1850
# resized to 686x800 = refs/view_only/vo_drone_ms.jpg. Its render and cmp stay out of git.
_DRONE_W = [(39.0, -13.5, 31.7), (39.0, 4.3, 31.7), (39.0, 4.3, 4.8), (38.9, -13.5, 4.8),
            (35.7, 8.1, 30.2), (1.1, -3.5, 29.4), (1.1, -3.5, 35.2)]
_DRONE_PX = [(135, 350), (375, 348), (375, 660), (138, 655), (430, 372), (350, 230), (350, 178)]
CAMERAS["vo_drone"] = (mk.fit_camera(_DRONE_W, _DRONE_PX, (686, 800), guess=((480, -40, 160), (0, 0, 15), 150)), (686, 800))


# -------------------------------------------------------------------- BUILD ----
# Mathematical Sciences (lower 3 floors 1969, upper 5 floors 1972): 8-storey precast slab
# (B1 + 01-07) on the F02 outline, blank E/W end cores with a glazed stair slit, small punched
# windows on the long N/S faces, roof penthouse (P1/P2 outline), 1-storey glazed corridor band
# on the N side and a 1-storey E wing (OSM footprint). The W link to Earth Sciences is BR_ES_MS.
# z = 0 is storey 01 at about 1110.4 m ASL (E/N grade). The W grade drops to 1106.4 m, which
# exposes B1 on the W face. Penthouse top 1145.57 m ASL = z 35.2 (City of Calgary 3D Buildings,
# struct 1557074); main roof from the view-only drone photo (refpack/REFS.md).
Z_B1 = -4.2                     # B1 floor, exposed on the W face
STOREY = 4.2                    # 01-07
Z_ROOF = 7 * STOREY             # 29.4 main roof
PAR = 0.8                       # parapet
Z_PH = 35.2                     # penthouse top (dataset max)
CORE_UP = 1.5                   # E/W end cores rise above the parapet [seen E]
Z_POD = 4.8                     # N corridor band / E wing roof
HEIGHT = Z_PH

PINK = (0.93, 0.9, 0.92)        # warm grey-beige precast, browner than pink [seen SV 2023 N]
ROOF = (0.74, 0.7, 0.64)       # tan roof panels [seen]
# Penthouse: the old P1 sheet placement. The fixed layout.json moves P1 4.3 m W, which drops the
# City 3D roof max (-2, -3) and the fitted drone point (1.1, -3.5) off the box, so it is kept here.
PH = [(0.96, 6.6), (-19.16, 6.91), (-19.22, -3.38), (1.05, -3.5)]
CORES = [mk.rect(37.25, -4.6, 3.5, 17.8), mk.rect(-35.05, -4.15, 3.5, 17.8)]  # E [seen], W [inferred]


# B1 runs E of the E wing under a raised walkway (B1 plan to x 50.3): LiDAR 2020 DSM puts the walk at
# z -0.8 (N) .. +0.2 (S), the bare ground E of it at -4 and N of it at -1.4 (refpack/REFS.md).
DECK = [(44.72, -13.1), (50.3, -13.1), (50.3, 10.3), (43.67, 10.3)]   # (43.67, 10.3) on the NE wing face
Z_DECK = -0.3                   # shortcut: flat walk top, real one slopes +-0.5 m; slope it if paths need it


def ground(x):
    """Grade (model z) along x: 1106.4 m ASL at the W face to 1110.7 m at the E end (dataset).
    E wing (x > 35): LiDAR 2020 grade falls again to -1.4 N, -3.8 S, so its walls go down to B1."""
    if x > 35:
        return Z_B1
    return max(Z_B1, min(0.0, -4.0 + (x + 35.4) / 81.6 * 4.3))


def deck(B):
    """Walkway over the B1 extension E of the E wing: concrete retaining walls to B1, paved top."""
    for a, b in zip(DECK, DECK[1:]):                     # S, E, N sides; the W side is the wing wall
        mk.Wall(B, a, b).quad(0, None, Z_B1, Z_DECK, "concrete")
    B.poly(DECK, Z_DECK, "concrete")


def poly_of(level):
    return mk.ring(O["floors"][level]["polygons"][0]["exterior"])


def near_ring(p, ring, tol=0.6):
    for k, a in enumerate(ring):
        b = ring[(k + 1) % len(ring)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        t = max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
        if math.dist(p, (a[0] + t * dx, a[1] + t * dy)) < tol:
            return True
    return False


def tower(B, rng):
    ring = poly_of("02")
    for W in mk.walls(B, ring):
        tint = tuple(c * mk.jitter(rng, 0.95, 1.0)[0] for c in PINK)
        if abs(W.d[0]) > abs(W.d[1]) and W.L > 6:       # long N/S faces: small punched windows
            W.quad(0, None, Z_B1, 0.0, "cream_precast", tint=tint, stack=True)
            for z0, z1, tile, _ in mk.storeys(0.0, Z_ROOF, 7, "precast_punched_25"):
                W.quad(0, None, z0, z1, tile, tint=tint)
            W.quad(0, None, Z_ROOF, Z_ROOF + PAR, "cream_precast", tint=tint)
        else:                                            # end cores and short returns: blank
            W.quad(0, None, Z_B1, Z_ROOF + PAR, "cream_precast", tint=tint, stack=True)
            if W.L > 15:                                 # glazed stair slit in each end core
                W.quad(W.L / 2 - 0.4, W.L / 2 + 0.4, Z_POD, Z_ROOF + PAR, "glass_black", off=0.03)
    inr = mk.parapet(B, ring, Z_ROOF, h=PAR, t=0.3, outer=None, inner="cream_precast", cap="concrete", roof=None)
    B.poly(inr, Z_ROOF, "roof_membrane", tint=ROOF)
    for c in CORES:
        mk.prism(B, c, Z_ROOF + PAR - 0.05, Z_ROOF + PAR + CORE_UP, "cream_precast", top="concrete", tint=PINK)
    mk.prism(B, mk.ring(PH), Z_ROOF, Z_PH, "cream_precast", top="roof_membrane", tint=PINK)
    return ring


def podium(B, rng, tw):
    """N corridor band + E wing: the OSM footprint at 1 storey; walls on the tower line are skipped."""
    fp = mk.ring(O["osm_footprint"][:-1])
    for W in mk.walls(B, fp):
        b = W.p(W.L, 0, 0)[:2]
        if near_ring(W.a, tw) and near_ring(b, tw) and near_ring(W.p(W.L / 2, 0, 0)[:2], tw):
            continue
        z0 = ground(min(W.a[0], b[0]))
        W.quad(0, None, z0, 0.0, "cream_precast", tint=PINK, stack=True)
        if W.n[1] > 0.7 and W.L > 3:                     # N face: glazed corridor [seen inside]
            W.quad(0, None, 0.0, Z_POD, "storefront")
        elif W.L > 3:                                    # E wing: clerestory band [seen in drone]
            W.quad(0, None, 0.0, Z_POD, "ribbon_window", tint=PINK)
        else:
            W.quad(0, None, 0.0, Z_POD, "cream_precast", tint=PINK, stack=True)
    B.poly(fp, Z_POD, "roof_gravel", tint=ROOF)
    # N vestibule (F01 room 1042) [inferred glass], S edge on the corridor band's N wall (y 13.05;
    # was 14.2, a 1.1 m gap; LiDAR DSM reads its 4 m roof right up to the wall)
    vest = mk.ring([(2.91, 13.05), (2.91, 14.2), (4.6, 19.04), (-0.56, 20.62), (-2.1, 14.2), (-2.1, 13.05)])
    mk.prism(B, vest, 0.0, 4.0, "curtain_clear", top="concrete")
    mk.extrude(B, vest, [(-0.7, 0.0, "concrete")], roof=None)    # plinth: LiDAR grade -0.6 at the door


def build():
    B = mk.Builder()
    rng = random.Random(1)
    tw = tower(B, rng)
    podium(B, rng, tw)
    deck(B)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         notes="Mathematical Sciences (1969 lower 3 floors, 1972 upper 5). No free exterior photo found; "
                               "penthouse top from City of Calgary 3D Buildings (struct 1557074), main roof and facades "
                               "from a view-only UCalgary drone photo and satellite. S and W faces inferred. "
                               "B1 exposed on the W face (W grade 4 m lower) and under the E wing; raised walkway over the B1 extension E of the E wing (LiDAR 2020). The W link to Earth Sciences is BR_ES_MS.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
