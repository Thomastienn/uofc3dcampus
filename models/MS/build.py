"""MS (Mathematical Sciences) exterior on archkit (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MS/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: MS.blend, MS.glb (hi), MS_md.glb, MS_lo.glb, meta.json, renders/.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # committable reference photos in refs/ (none: see refs/SOURCES.md)

PREC, CONC, PAVE = "cf_precast_cream", "cf_concrete_grey", "cf_pavement"
DARK, CLEAR, MULL = "cf_glass_dark", "cf_glass_clear", "cf_mullion_bronze"
GRAVEL, MECH = "cf_roof_gravel", "cf_rooftop_mech"
BROWN = (0.32, 0.22, 0.16)       # dark-brown eave/canopy tint on grey concrete [seen sv 2026-07]
FRAME = (MULL, (0.45, 0.4, 0.38))   # dark brown-black door frames [seen sv]
CREAM = (1.0, 0.95, 0.78)        # entrance box walls, yellower than the tower precast [seen sv]
LO_MERGE = {CONC: PREC, PAVE: PREC, MULL: DARK, CLEAR: DARK, MECH: GRAVEL}   # lo tier: 3 materials

# Mathematical Sciences (lower 3 floors 1969, upper 5 floors 1972): 8-storey precast slab
# (B1 + 01-07) on the F02 outline, blank E/W end cores with a glazed stair slit, small punched
# windows on the long N/S faces, roof penthouse (P1/P2 outline), 1-storey glazed corridor band on
# the N side and a 1-storey E wing (OSM way/1316801140 footprint). The W link to Earth Sciences is
# BR_ES_MS. z = 0 is storey 01 at about 1110.4 m ASL (E/N grade); the W grade drops to 1106.4 m,
# which exposes B1 on the W face. Penthouse top 1145.57 m ASL = z 35.2 (City of Calgary 3D
# Buildings, struct 1557074); main roof from the view-only drone photo (refpack/REFS.md).
Z_B1 = -4.2                      # B1 floor, exposed on the W face [plan + dataset]
STOREY = 4.2                     # 01-07 [seen, measured]
Z_ROOF = 7 * STOREY              # 29.4 main roof
PAR = 0.8                        # parapet
TOP = Z_ROOF + PAR
Z_PH = 35.2                      # penthouse top (dataset max)
CORE_UP = 1.5                    # E/W end cores rise above the parapet [seen E]
Z_POD = 4.8                      # N corridor band / E wing roof [inferred from drone + dataset]

PINK = (0.93, 0.9, 0.92)         # warm grey-beige precast, browner than pink [seen SV 2023 N]
ROOF = (0.74, 0.7, 0.64)         # tan roof panels [seen]
# Penthouse = the old P1 sheet placement: the fixed layout.json moves P1 4.3 m W, which drops the
# City 3D roof max (-2, -3) and the fitted drone point (1.1, -3.5) off the box, so it is pinned here.
PH = [(0.96, 6.6), (-19.16, 6.91), (-19.22, -3.38), (1.05, -3.5)]
CORES = [mk.rect(37.25, -4.6, 3.5, 17.8), mk.rect(-35.05, -4.15, 3.5, 17.8)]  # E [seen], W [inferred]
# B1 runs E of the E wing under a raised walkway (B1 plan to x 50.3): LiDAR 2020 DSM puts the walk at
# z -0.8 (N) .. +0.2 (S), the bare ground E of it at -4 and N of it at -1.4.
DECK = [(44.72, -13.1), (50.3, -13.1), (50.3, 10.3), (43.67, 10.3)]   # (43.67, 10.3) on the NE wing face
Z_DECK = -0.3                    # shortcut: flat walk top, real one slopes +-0.5 m; slope it if paths need it
# N entrance box (F01 room 1042) [plan; cream walls, canopy, doors seen sv 2026-07]; S edge on the band's N wall (y 13.05).
VEST = [(2.91, 13.05), (2.91, 14.2), (4.6, 19.04), (-0.56, 20.62), (-2.1, 14.2), (-2.1, 13.05)]
VW = ak.walls(VEST)
FP = mk.ring(O["osm_footprint"])
FW = ak.walls(FP)
V_U = (1.0, 4.4)                 # main entrance bay on VW[2] (5.4 m long): bay ~3 m wide [seen sv], position [inferred]
E_U = (0.5, 2.9)                 # E wing door on FW[13], off the OSM node at its S corner [inferred]

# Eye-level cameras (framing only; the main entrance is checked against Street View in VIEWS). ent_* are rendered from the saved .blend
# with the ground plane lowered: plinth and steps sit under the render ground (-0.02).
CAMERAS = {
    "ent_main": ((VW[2].p(2.7 - 3.0, 11.0, 1.7), VW[2].p(2.7, 0, 1.6), 24.0), (1024, 640)),
    "ent_E": ((FW[13].p(1.7 + 3.0, 11.0, 1.7), FW[13].p(1.7, 0, 1.6), 24.0), (1024, 640)),
}
# View-only check camera: UCalgary drone pano (Science Theatres page), crop 900x1050+3000+1850
# resized to 686x800 = refs/view_only/vo_drone_ms.jpg. Its render and cmp stay out of git.
_DRONE_W = [(39.0, -13.5, 31.7), (39.0, 4.3, 31.7), (39.0, 4.3, 4.8), (38.9, -13.5, 4.8),
            (35.7, 8.1, 30.2), (1.1, -3.5, 29.4), (1.1, -3.5, 35.2)]
_DRONE_PX = [(135, 350), (375, 348), (375, 660), (138, 655), (430, 372), (350, 230), (350, 178)]
def sv(lat, lon, heading, vfov, size, ground=-0.6, pitch=0):
    """Street View screenshot -> camera. The URL keeps the REQUESTED viewpoint, not the true camera [inferred]."""
    la0, lo0 = O["centroid_latlon"]
    return ak.sv_cam((lon - lo0) * 111320 * math.cos(math.radians(la0)), (lat - la0) * 110540, ground + 2.5,
                     heading, pitch, vfov, size)


VIEWS = {"sv_main_door": sv(51.0802203, -114.1277286, 200, 80, (1280, 577)),
         "sv_main_door_detail": sv(51.0802203, -114.1277286, 215, 35, (1280, 577)),
         "vo_drone": (mk.fit_camera(_DRONE_W, _DRONE_PX, (686, 800), guess=((480, -40, 160), (0, 0, 15), 150)), (686, 800))}


def ground(x):
    """Grade (model z) along x: 1106.4 m ASL at the W face to 1110.7 m at the E end (dataset).
    E wing (x > 35): LiDAR 2020 grade falls again to -1.4 N, -3.8 S, so its walls go down to B1."""
    if x > 35:
        return Z_B1
    return max(Z_B1, min(0.0, -4.0 + (x + 35.4) / 81.6 * 4.3))


def tower(K, ring):
    for w in ak.walls(ring):
        w.quad(K, "lo", PREC, 0, w.L, Z_B1, 0.0)
        if abs(w.t[0]) > abs(w.t[1]) and w.L > 6:        # long N/S faces: window pairs, 1.7 x 1.7 m [seen sv 2026-07 N; pitch inferred]
            win = ak.grid(ak.spaced(w.L, 1.7, 3.0, 1.5), ak.rows(0, 7, STOREY, sill=1.0, head=2.7))
            ak.punched(K, w, 0.0, TOP, PREC, win, DARK, depth=0.2, sill=CONC, frame=MULL)
        else:                                            # end cores and short returns: blank
            w.quad(K, "lo", PREC, 0, w.L, 0.0, TOP)
            if w.L > 15:                                 # glazed stair slit in each end core [seen E]
                w.quad(K, "md", DARK, w.L / 2 - 0.4, w.L / 2 + 0.4, Z_POD, TOP, 0.03)
    ak.parapet(K, ring, Z_ROOF, PAR, PREC, CONC, GRAVEL)
    for c in CORES:
        ak.prism(K, c, TOP, TOP + CORE_UP, PREC, CONC)
    ak.prism(K, mk.ring(PH), Z_ROOF, Z_PH, PREC, GRAVEL)
    # rooftop units [seen drone + satellite: small vents on the penthouse, a white box at the N edge; positions inferred]
    for cx, cy, wd, dp, z, h in ((-14, 3.5, 2.4, 1.6, Z_PH, 1.2), (-6, 1.0, 1.4, 1.4, Z_PH, 0.8),
                                 (-25, 5.5, 3.0, 1.5, Z_ROOF, 1.4)):
        ak.prism(K, mk.rect(cx, cy, wd, dp), z, z + h, MECH, MECH, tag="hi")


def podium(K, tw):
    """N corridor band + E wing: the OSM footprint at 1 storey; walls on the tower line are skipped."""
    for i, w in enumerate(FW):
        end = w.p(w.L, 0, 0)[:2]
        mid = w.p(w.L / 2, 0, 0)[:2]
        if all(ak.on_ring(p, tw, 0.6) for p in (w.a, end, mid)) or ak.on_ring(mid, VEST, 0.2):
            continue                                     # on the tower, or inside the vestibule
        z0 = ground(min(w.a[0], end[0]))
        w.quad(K, "lo", PREC, 0, w.L, z0, 0.0)
        if w.n[1] > 0.7 and w.L > 3:                     # N face: grey concrete skirt, dark glass strip, brown fascia [seen sv 2026-07]
            w.quad(K, "lo", CONC, 0, w.L, 0.0, 1.5)
            ak.curtain(K, w, 1.5, 3.4, DARK, MULL, mullion=3.0)
            with K.tinted(BROWN):
                w.quad(K, "lo", CONC, 0, w.L, 3.4, 4.0)
            w.quad(K, "lo", PREC, 0, w.L, 4.0, Z_POD)
        elif i == 13:                                    # E wing E face: clerestory band [seen in drone] + door hole
            e0, e1 = E_U
            w.quad(K, "lo", PREC, 0, e0, 0.0, Z_POD)
            w.quad(K, "lo", PREC, e0, e1, 3.0, Z_POD)
            win = ak.grid([(u + e1, u + e1 + 2.4) for u, _ in ak.spaced(w.L - e1, 2.4, 3.0, 0.8)], [(2.2, 3.8)])
            ak.punched(K, w, 0.0, Z_POD, PREC, win, DARK, depth=0.2, u0=e1, sill=CONC, frame=MULL)
        elif w.L > 3:
            ak.ribbon(K, w, 0.0, Z_POD, PREC, [(2.2, 3.8)], DARK, margin=0.8, mullion=3.0, depth=0.2, frame=MULL)
        else:
            w.quad(K, "lo", PREC, 0, w.L, 0.0, Z_POD)
    K.poly("lo", GRAVEL, FP, Z_POD)
    e0, e1 = E_U                                         # door on the deck side [OSM entrance node at (44.6, -10.1)]
    ak.entrance(K, FW[13], e0, e1, z=0.0, doors=2, leaf=0.95, head=2.4, top=3.0, recess=0.3, glass=CLEAR,
                frame=MULL, wall=PREC, stone=CONC,
                steps=dict(ground=Z_DECK, n=2, run=0.3, landing=1.4, rails=[e0 + 0.15, e1 - 0.15]))


def wedge(K, w, u0, u1, out, z_back, z_top, z_bot, z_soff):
    """Sloped canopy over wall w: top falls from z_back at the wall to z_top at `out`, soffit z_soff at the wall
    to z_bot at the front (fascia z_bot..z_top)."""
    P, n, t = w.p, (*w.n, 0), (*w.t, 0)
    with K.tinted(BROWN):
        K.face("md", CONC, [P(u0, 0, z_back), P(u1, 0, z_back), P(u1, out, z_top), P(u0, out, z_top)], (0, 0, 1))
        K.face("md", CONC, [P(u0, out, z_bot), P(u1, out, z_bot), P(u1, out, z_top), P(u0, out, z_top)], n)
        K.face("md", CONC, [P(u0, 0, z_soff), P(u1, 0, z_soff), P(u1, out, z_bot), P(u0, out, z_bot)], (0, 0, -1))
        K.face("md", CONC, [P(u0, 0, z_soff), P(u0, out, z_bot), P(u0, out, z_top), P(u0, 0, z_back)], tuple(-c for c in t))
        K.face("md", CONC, [P(u1, 0, z_soff), P(u1, out, z_bot), P(u1, out, z_top), P(u1, 0, z_back)], t)


def vestibule(K):
    """Entrance box of F01 room 1042 on the N band, main entrance on its N face [OSM entrance=main node at
    (-6.8, 34.6) is ~15 m further N on the path: door position [inferred]]. Opaque cream walls, one bay of 4 glazed
    leaves in dark frames, dark sidelight left, no steps, level apron, sloped dark-brown canopy [seen sv 2026-07,
    sv_main_door_*]. Box size, bay width (3.4 m) and canopy depth are fitted by eye [inferred]."""
    u0, u1 = V_U
    for i, w in enumerate(VW[:5]):
        with K.tinted(CREAM):
            if i == 2:
                w.quad(K, "lo", PREC, u1, w.L, -0.7, 3.6)
                w.quad(K, "lo", PREC, 0, u0, 2.4, 3.6)
                w.quad(K, "lo", PREC, u0, u1, 2.4, 3.6)
                w.quad(K, "lo", PREC, 0, u0, -0.7, 0.0)
            else:
                w.quad(K, "lo", PREC, 0, w.L, -0.7, 3.6)
        if i == 2:
            ak.curtain(K, w, 0.0, 2.4, DARK, MULL, 0.0, u0, mullion=1.1)   # dark sidelight [seen sv]
    with K.tinted(BROWN):
        ak.slab(K, mk.offset_ring(VEST, 0.3), 3.6, 3.9, CONC)
    ak.entrance(K, VW[2], u0, u1, z=0.0, doors=4, leaf=0.75, head=2.4, top=2.4, recess=0.6, glass=DARK,
                frame=FRAME, wall=PREC, stone=CONC)
    wedge(K, VW[2], u0 - 0.6, u1 + 0.6, 2.2, 4.6, 4.0, 3.45, 3.6)
    w = VW[2]                                            # level apron, falls to the lidar grade (-0.6) [seen sv: no steps]
    K.face("md", PAVE, [w.p(u0 - 0.3, 0, 0.0), w.p(u1 + 0.3, 0, 0.0), w.p(u1 + 0.3, 6, -0.6), w.p(u0 - 0.3, 6, -0.6)], (0, 0, 1))


def deck(K):
    """Walkway over the B1 extension E of the E wing: concrete retaining walls to B1, paved top."""
    for a, b in list(zip(DECK, DECK[1:]))[:3]:           # S, E, N sides; the W side is the wing wall
        w = ak.Wall(a, b)
        w.quad(K, "lo", CONC, 0, w.L, Z_B1, Z_DECK)
    K.poly("lo", PAVE, DECK, Z_DECK)
    K.poly("lo", CONC, DECK, Z_B1)                       # B1 extension floor under the walk: closes the void so the slab does not hang over the dip


def build():
    K = ak.Kit()
    K.tint[PREC] = PINK
    K.tint[GRAVEL] = ROOF
    ring = mk.ring(O["floors"]["02"]["polygons"][0]["exterior"])
    tower(K, ring)
    podium(K, ring)
    vestibule(K)
    deck(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  notes="Mathematical Sciences (1969 lower 3 floors, 1972 upper 5). No free exterior photo found; "
                        "penthouse top from City of Calgary 3D Buildings (struct 1557074), main roof and facades "
                        "from a view-only UCalgary drone photo and satellite. S and W faces inferred. "
                        "B1 exposed on the W face (W grade 4 m lower) and under the E wing; raised walkway over the "
                        "B1 extension E of the E wing (LiDAR 2020). The W link to Earth Sciences is BR_ES_MS.")


if __name__ == "__main__":
    main()
