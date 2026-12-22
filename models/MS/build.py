"""MS (Mathematical Sciences) exterior on archkit (models/_tools/REMODEL.md).

Long faces: a deep precast grid of ribs, bowed ledges and splayed window pairs (Street View 2026-07). Roof and
penthouse: City aerial 2026-09 and LiDAR 2020. Sources and what is inferred: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MS/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: MS.blend, MS.glb (hi), MS_md.glb, MS_lo.glb, meta.json, renders/.
"""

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

PREC, CONC, PAVE, BOARD = "cf_precast_cream", "cf_concrete_grey", "cf_pavement", "cf_concrete_ribbed"
DARK, MULL = "cf_glass_dark", "cf_mullion_bronze"
GRAVEL, MECH = "cf_roof_gravel", "cf_rooftop_mech"
BROWN = (0.35, 0.29, 0.21)       # dark-brown eave/canopy tint on grey concrete [seen sv 2026-07]
FRAME = (MULL, (0.45, 0.4, 0.38))   # dark brown-black door frames [seen sv]
CREAM = (1.0, 0.95, 0.78)        # entrance box walls, yellower than the tower precast [seen sv]
LO_MERGE = {CONC: PREC, PAVE: PREC, BOARD: PREC, MULL: DARK, MECH: GRAVEL}   # lo tier: 3 materials

# Mathematical Sciences (lower 3 floors 1969, upper 5 floors 1972): 8-storey precast slab
# (B1 + 01-07) on the F02 outline. N and S faces: a deep grid of 3.29 m bays, one framed window pair per bay and
# storey (6 rows above the N band). N face: 12 bays E of a blank core that rises into the penthouse, 3 bays W of it
# [seen SV 2026-07, aerial 2026-09]. E/W ends: two blank slabs with a recessed stair slot between them. 1-storey
# glazed corridor band on the N side and a 1-storey E wing (OSM way/1316801140 footprint). The W link to Earth
# Sciences is BR_ES_MS. z = 0 is storey 01 at about 1110.4 m ASL (E/N grade); the W grade drops to 1106.4 m,
# which exposes B1 on the W face. Heights: LiDAR 2020 (refpack/REFS.md).
Z_B1 = -4.2                      # B1 floor, exposed on the W face [plan + dataset]
STOREY = 4.1                     # 02-07, bay grid fitted on SV 2026-07 (rms 0.9 px)
Z_GRID = 5.0                     # top of the beam the ribs stand on [same fit]
ROWS = 6
Z_ROOF = 30.3                    # main roof [LiDAR]
TOP = 30.8                       # parapet
Z_PH = 35.25                     # penthouse top [LiDAR 35.4, City 35.2]
Z_CORE = 32.6                    # end slabs stand above the parapet [LiDAR 32.4-33.0, seen E 2019]
Z_POD = 4.3                      # N band / E wing roof [LiDAR 4.1-4.4]
Z_NE = 4.8                       # paved roof of the NE corner [LiDAR]

BAY, RIB, PROUD, GLASS = 3.292, 0.34, 0.3, -0.35   # rib width, rib front, glass plane [SV 2026-07 fit: 0.7-0.8 m deep in all]
WIN = (1.82, 0.97, 3.33)         # window width, sill and head above the ledge bottom [same fit]
LEDGE = [(0.0, 0.12), (1 / 3, 0.34), (2 / 3, 0.34), (1.0, 0.12)]   # ledge edge bows out between the ribs [seen SV 2026-07]

WALL = (0.94, 0.92, 0.915)       # neutral cream-grey precast [aerial 2026-09 S face, SV 2026-07 N face]
ROOF = (0.8, 0.77, 0.7)         # roof gravel [seen]
# Penthouse: flush with the blank N core, P1 plan [seen aerial 2026-09, LiDAR]
PH = [(-22.98, -2.55), (-3.82, -2.6), (-3.82, 7.67), (-22.98, 7.77)]
# B1 runs E of the E wing under a raised walkway (B1 plan to x 50.3): LiDAR 2020 DSM puts the walk at
# z -0.8 (N) .. +0.2 (S), the bare ground E of it at -4 and N of it at -1.4.
DECK = [(44.72, -13.1), (50.3, -13.1), (50.3, 10.3), (43.67, 10.3)]   # (43.67, 10.3) on the NE wing face
Z_DECK = -0.3                    # shortcut: flat walk top, real one slopes +-0.5 m; slope it if paths need it
# N entrance box (F01 room 1042) [plan; cream walls, canopy, doors seen sv 2026-07]; S edge on the band's N wall (y 13.05).
VEST = [(2.91, 13.05), (2.91, 14.2), (4.6, 19.04), (-0.56, 20.62), (-2.1, 14.2), (-2.1, 13.05)]
VW = ak.walls(VEST)
FP = mk.ring(O["osm_footprint"])
FW = ak.walls(FP)
V_U = (0.55, 4.05)               # main entrance bay on VW[2] (5.4 m long): 0.5 m pier left, 1.3 m right [seen sv 2026-07]
E_U = (0.5, 2.9)                 # E wing door on FW[13], off the OSM node at its S corner [inferred]

# Eye-level cameras (framing only; the main entrance is checked against Street View in VIEWS). ent_* are rendered from the saved .blend
# with the ground plane lowered: plinth and steps sit under the render ground (-0.02).
CAMERAS = {
    "ent_main": ((VW[2].p(2.7 - 3.0, 11.0, 1.7), VW[2].p(2.7, 0, 1.6), 24.0), (1024, 640)),
    "ent_E": ((FW[13].p(1.7 + 3.0, 11.0, 1.7), FW[13].p(1.7, 0, 1.6), 24.0), (1024, 640)),
}
# View-only check camera: UCalgary drone pano of 2019-08-15 (Science Theatres page), crop 900x1050+3000+1850
# resized to 686x800 = refs/view_only/vo_drone_ms.jpg. Its render and cmp stay out of git.
_DRONE_W = [(39.0, -13.5, Z_CORE), (39.0, 4.3, Z_CORE), (39.0, 4.3, 4.3), (38.9, -13.5, 4.3),
            (35.7, 8.1, TOP), (-3.8, -2.6, Z_ROOF), (-3.8, -2.6, Z_PH)]
_DRONE_PX = [(135, 350), (375, 348), (375, 660), (138, 655), (430, 372), (350, 230), (350, 178)]
# Street View Jul 2026: true positions, fitted on the window grid (rms 1 px); the URL keeps only the requested one.
_DOOR, _LAWN = (12.51, 29.73, 2.4), (-11.66, 60.67, 3.1)
VIEWS = {"sv_main_door": ak.sv_cam(*_DOOR, 203.6, 0, 80, (1280, 577)),
         "sv_n_band": ak.sv_cam(*_DOOR, 163.4, 0, 80, (1280, 577)),
         "sv_main_door_detail": ak.sv_cam(*_DOOR, 218.6, 0, 35, (1280, 577)),
         "sv_n_lawn": ak.sv_cam(*_LAWN, 155.8, 0, 80, (1280, 577)),
         "vo_nw": (((-85, 75, 55), (0, -3, 12), 30), (1024, 768)),   # check view, no photo
         "vo_close": (((-14, 24, 22), (-27, 8, 27), 30), (1024, 768)),   # check view: grid, core, parapet
         "vo_se": (((75, -45, 50), (32, -8, 24), 35), (1024, 768)),      # check view: S grid, E end slabs
         "vo_drone": (mk.fit_camera(_DRONE_W, _DRONE_PX, (686, 800), guess=((480, -40, 160), (0, 0, 15), 150)), (686, 800))}


def ground(x):
    """Grade (model z) along x: 1106.4 m ASL at the W face to 1110.7 m at the E end (dataset).
    E wing (x > 35): LiDAR 2020 grade falls again to -1.4 N, -3.8 S, so its walls go down to B1."""
    if x > 35:
        return Z_B1
    return max(Z_B1, min(0.0, -4.0 + (x + 35.4) / 81.6 * 4.3))


def coffers(K, w, n):
    """Window grid of the long faces: ribs, bowed ledges and splayed reveals down to a window pair [seen SV 2026-07]."""
    P, t, nn = w.p, w.t, w.n
    out, up, down = (*nn, 0), (*nn, 1), (*nn, -1)
    pitch, zt = w.L / n, Z_GRID + ROWS * STOREY
    w.quad(K, "lo_only", PREC, 0, w.L, Z_GRID, zt)
    w.box(K, "lo", PREC, 0, w.L, Z_POD - 0.3, Z_GRID, 0, PROUD)      # beam under the ribs
    w.box(K, "lo", PREC, 0, w.L, zt, TOP - 0.02, 0, PROUD)           # roof fascia
    ak.piers(K, w, [min(max(i * pitch, RIB / 2), w.L - RIB / 2) for i in range(n + 1)], RIB, Z_GRID, zt, PROUD, PREC, tag="lo")
    ww, sill, head = WIN
    for i in range(n):
        ua, ub = i * pitch + RIB / 2 * (2 if i == 0 else 1), (i + 1) * pitch - RIB / 2 * (2 if i == n - 1 else 1)
        wa = (i + 0.5) * pitch - ww / 2
        for r in range(ROWS):
            zb = Z_GRID + r * STOREY
            z0, z1, zn = zb + sill, zb + head, zb + STOREY
            edge = [(f, e) for f, e in LEDGE] if r else [(0.0, PROUD), (1.0, PROUD)]
            zf = zb + 0.35 if r else zb                            # top of the ledge front
            w.quad(K, "lo_only", DARK, wa, wa + ww, z0, z1, 0.03)
            w.quad(K, "md", DARK, wa, wa + ww, z0, z1, GLASS)
            w.box(K, "hi", PREC, wa + ww / 2 - 0.05, wa + ww / 2 + 0.05, z0, z1, GLASS, GLASS + 0.12)
            for (f0, e0), (f1, e1) in zip(edge, edge[1:]):
                a, b = ua + f0 * (ub - ua), ua + f1 * (ub - ua)
                K.face("md", PREC, [P(a, e0, zf), P(b, e1, zf), P(wa + f1 * ww, GLASS, z0), P(wa + f0 * ww, GLASS, z0)], up)
                if r:
                    K.face("md", PREC, [P(a, e0, zb), P(b, e1, zb), P(b, e1, zf), P(a, e0, zf)], out)
                    K.face("md", PREC, [P(a, 0, zb), P(b, 0, zb), P(b, e1, zb), P(a, e0, zb)], (0, 0, -1))
            for u, v, s in ((ua, wa, 1), (ub, wa + ww, -1)):
                K.face("md", PREC, [P(u, edge[0][1], zf), P(u, 0, zn), P(v, GLASS, z1), P(v, GLASS, z0)], (nn[0] + s * t[0], nn[1] + s * t[1], 0))
            K.face("md", PREC, [P(ua, 0, zn), P(ub, 0, zn), P(wa + ww, GLASS, z1), P(wa, GLASS, z1)], down)
    K.face("md", PREC, [P(0, 0, zt), P(w.L, 0, zt), P(w.L, PROUD, zt), P(0, PROUD, zt)], (0, 0, -1))


def joints(K, w, z1, o=0.02, gap=None):
    """Panel joint at every storey of a blank wall [seen SV 2026-07 N core, drone 2019 E end]."""
    with K.tinted((0.85, 0.84, 0.82)):
        for k in range(8):
            z = Z_GRID + k * STOREY
            for a, b in ((0, w.L),) if gap is None else ((0, gap[0]), (gap[1], w.L)):
                if z < z1:
                    w.quad(K, "hi", PREC, a, b, z - 0.02, z + 0.02, o)


def tower(K, ring):
    for w in ak.walls(ring):
        w.quad(K, "lo", PREC, 0, w.L, Z_B1, 0.0)
        along = abs(w.t[0]) > abs(w.t[1])                # N or S face
        if along and w.n[1] > 0 and 15 < w.L < 25:       # blank N core, one plane with the penthouse
            w.quad(K, "lo", PREC, 0, w.L, 0.0, Z_ROOF, 0.07)
            joints(K, w, Z_PH, 0.09)
        elif along and w.L > 6:
            w.quad(K, "lo", PREC, 0, w.L, 0.0, Z_POD)
            coffers(K, w, round(w.L / BAY))
        elif w.L > 15:                                   # end slabs, stair slot between them [seen E 2019; W aerial 2026]
            c = w.L / 2
            gap = (c - 0.4, c + 0.4)
            ak.punched(K, w, 0.0, TOP, PREC, [(*gap, 0.0 if w.n[0] < 0 else Z_POD, TOP)], DARK, depth=0.8, frame=MULL)
            for k in range(8):
                z = Z_GRID + (k - 0.2) * STOREY
                if Z_POD < z < TOP:
                    w.box(K, "hi", MULL, *gap, z, z + 0.25, -0.8, -0.7)
            joints(K, w, TOP, gap=gap)
            for a, b in ((0, gap[0]), (gap[1], w.L)):
                if w.n[0] < 0:                           # W: thin screens above the roof [seen aerial 2026, drone 2019]
                    w.box(K, "lo", PREC, a, b, TOP - 0.12, Z_CORE, -0.45, 0.05, back=True)
                    cu = b - 2.3 if a == 0 else a + 1.6  # dark roof well behind each screen [seen aerial 2026; depth not modelled]
                    ak.prism(K, [w.p(u, o, 0)[:2] for u, o in ((cu - 1.3, -0.6), (cu - 1.3, -2.9), (cu + 1.3, -2.9), (cu + 1.3, -0.6))][::-1],
                             Z_ROOF, Z_ROOF + 0.1, MULL, MULL, tag="md")
        else:                                            # returns: blank
            w.quad(K, "lo", PREC, 0, w.L, 0.0, TOP)
            if w.L > 3:
                joints(K, w, TOP)
    # main roof: the ring without the E end slabs, which have their own tops
    main = [p for p in ring if p[0] < 37]
    ak.parapet(K, main, Z_ROOF, TOP - Z_ROOF, PREC, CONC, GRAVEL)
    ak.prism(K, PH, Z_ROOF, Z_PH, PREC)
    ak.parapet(K, PH, Z_PH - 0.3, 0.3, PREC, CONC, GRAVEL)
    n_slab = [(35.7, -4.15), (39.05, -4.15), (39.08, 4.38), (35.7, 4.3)]
    ak.prism(K, n_slab, TOP, Z_CORE, PREC)
    ak.parapet(K, n_slab, Z_CORE - 0.35, 0.35, PREC, CONC, GRAVEL)
    K.poly("lo", GRAVEL, [(35.6, -13.4), (39.0, -13.45), (39.05, -4.15), (35.65, -4.15)], TOP - 0.05)
    s_slab = ak.walls([(35.6, -13.4), (39.0, -13.5), (39.04, -4.98)])
    s_slab[0].box(K, "lo", PREC, 0, 3.05, TOP - 0.05, Z_CORE, -0.35, 0, back=True)
    s_slab[1].box(K, "lo", PREC, 0, s_slab[1].L, TOP - 0.05, Z_CORE, -0.35, 0, back=True)
    ak.prism(K, mk.rect(37.1, -11.7, 2.5, 2.3), TOP - 0.05, TOP + 0.1, MULL, MULL, tag="md")   # louvred pit [seen aerial 2026]
    # joints between the roof fields and the pale strip inside the parapet [seen drone 2019 + aerial 2026]
    with K.tinted((0.95, 0.93, 0.9)):
        for x, y0, y1 in ((-23.8, -16.6, 8.0), (-9.1, -16.7, -2.7), (6.4, -16.8, 7.8), (21.1, -16.8, 7.8)):
            ak.prism(K, mk.rect(x, (y0 + y1) / 2, 0.3, y1 - y0 - 0.5), Z_ROOF, Z_ROOF + 0.12, CONC, CONC, tag="md")
        ak.prism(K, mk.rect(1.1, -2.85, 68.6, 0.3), Z_ROOF, Z_ROOF + 0.14, CONC, CONC, tag="md")
    # rooftop units [seen drone 2019 + aerial 2026, on the penthouse and at its E foot]
    zp = Z_PH - 0.3
    ak.prism(K, ak.circle((-18.6, 4.4), 0.75, 8), zp, zp + 0.9, MECH, MECH, tag="hi")
    ak.prism(K, mk.rect(-15.0, 3.0, 1.2, 2.6), zp, zp + 0.7, MECH, MECH, tag="hi")
    ak.prism(K, ak.circle((-6.7, 2.8), 0.4, 6), zp, zp + 0.7, MECH, MECH, tag="hi")
    ak.prism(K, mk.rect(-5.6, -1.4, 1.4, 1.6), zp, zp + 0.6, MECH, MECH, tag="hi")


def podium(K, tw):
    """N corridor band + E wing: the OSM footprint at 1 storey; walls on the tower line are skipped."""
    for i, w in enumerate(FW):
        end = w.p(w.L, 0, 0)[:2]
        mid = w.p(w.L / 2, 0, 0)[:2]
        if all(ak.on_ring(p, tw, 0.6) for p in (w.a, end, mid)) or ak.on_ring(mid, VEST, 0.2):
            continue                                     # on the tower, or inside the vestibule
        z0 = ground(min(w.a[0], end[0]))
        if w.n[1] > 0.7 and w.L > 3:                     # N face: board-marked concrete skirt, dark glass, brown eave on top [seen sv 2026-07]
            w.quad(K, "lo", BOARD, 0, w.L, z0, 1.1)
            ak.curtain(K, w, 1.1, 3.7, DARK, MULL, mullion=1.65)
            with K.tinted(BROWN):
                w.box(K, "lo", CONC, 0, w.L, 3.7, 4.0, 0, 0.35, bottom=CONC)
                w.box(K, "lo", CONC, 0, w.L, 4.0, Z_POD + 0.05, 0, 0.5, bottom=CONC)
        elif i == 13:                                    # E wing E face: dark glass between pale posts [seen drone 2019] + door hole
            e0, e1 = E_U
            w.quad(K, "lo", PREC, 0, w.L, z0, 0.0)
            w.quad(K, "lo", PREC, 0, e0, 0.0, Z_POD)
            w.quad(K, "lo", PREC, e0, e1, 3.0, Z_POD)
            w.quad(K, "lo", PREC, e1, w.L, 0.0, 1.7)
            ak.curtain(K, w, 1.7, 3.6, DARK, PREC, u0=e1, mullion=1.5, bar=(0.16, 0.18))
            w.box(K, "lo", PREC, e1, w.L, 3.6, Z_POD, 0, 0.3)
        else:                                            # NE corner: board-marked concrete [seen drone 2019]; short ends blank
            w.quad(K, "lo", BOARD if w.n[0] > 0.7 and w.a[1] > 0 else PREC, 0, w.L, z0, Z_POD)
    K.poly("lo", CONC, FP, Z_POD)
    ak.prism(K, [(39.1, -13.0), (44.6, -13.0), (44.45, -10.1), (44.8, 4.8), (39.1, 4.8)], Z_POD, Z_POD + 0.08, PREC, PREC)  # white roof [seen aerial 2026]
    with K.tinted((1.0, 0.95, 0.86)):                    # tan paver roof [seen aerial 2026]
        ak.prism(K, [(35.75, 4.85), (44.9, 4.85), (42.94, 13.6), (35.75, 13.5)], Z_POD, Z_NE, CONC, PAVE)
    ak.dome(K, (39.6, 7.2), 0.75, Z_NE, 0.4, MECH, n=8, steps=2, tag="hi")                                      # skylight dome [seen drone 2019]
    e0, e1 = E_U                                         # door on the deck side [OSM entrance node at (44.6, -10.1)]
    ak.entrance(K, FW[13], e0, e1, z=0.0, doors=2, leaf=0.95, head=2.4, top=3.0, recess=0.3, glass=DARK,
                frame=MULL, wall=PREC, stone=CONC,
                steps=dict(ground=Z_DECK, n=2, run=0.3, landing=1.4, rails=[e0 + 0.15, e1 - 0.15]))


def vestibule(K):
    """Entrance box of F01 room 1042 on the N band, main entrance on its N face [OSM entrance=main node at
    (-6.8, 34.6) is ~15 m further N on the path: door position [inferred]]. Cream walls, one bay of 4 glazed leaves
    in dark frames, dark glass over a concrete skirt in the E side wall, no steps, level apron, dark-brown roof with a
    straight fascia and a battered upper part, 1 m overhang [seen sv 2026-07, sv_main_door_*]."""
    u0, u1 = V_U
    h = 3.6
    for i, w in enumerate(VW[:5]):
        with K.tinted(CREAM):
            if i == 2:
                w.quad(K, "lo", PREC, u1, w.L, -0.7, h)
                w.quad(K, "lo", PREC, 0, u0, -0.7, h)
                w.quad(K, "lo", PREC, u0, u1, 2.4, h)
            elif i == 1:                                 # E side: glass up to a 0.5 m corner pier
                g = w.L - 0.5
                w.quad(K, "lo", PREC, g, w.L, -0.7, h)
                w.quad(K, "lo", PREC, 0, g, 3.2, h)
            else:
                w.quad(K, "lo", PREC, 0, w.L, -0.7, h)
        if i == 1:
            w.quad(K, "lo", BOARD, 0, g, -0.7, 1.1)
            ak.curtain(K, w, 1.1, 3.2, DARK, MULL, 0, g, mullion=1.5)
    rings = [(mk.offset_ring(VEST, d), z) for d, z in ((1.0, 3.55), (1.0, 4.0), (0.88, 4.0), (0.6, 4.65))]
    with K.tinted(BROWN):
        ak.loft_stack(K, "lo", CONC, rings, cap=False)
    with K.tinted((0.42, 0.26, 0.18)):                   # red-brown soffit [seen]
        K.poly("lo", CONC, rings[0][0], 3.55, up=False)
    K.poly("lo", CONC, rings[-1][0], 4.65)               # pale roof [seen aerial 2026]
    ak.entrance(K, VW[2], u0, u1, z=0.0, doors=4, leaf=0.8, head=2.4, top=2.4, recess=0.2, glass=DARK,
                frame=FRAME, wall=PREC, stone=CONC)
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
    K.tint[PREC] = WALL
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
                        "heights from LiDAR 2020 and City of Calgary 3D Buildings (struct 1557074), N face from Street View "
                        "2026-07, roof from the City aerial of 2026-09, E end from a UCalgary drone photo of 2019. "
                        "S face: same grid, seen only from above; W end: slabs and slot seen only from above. "
                        "B1 exposed on the W face (W grade 4 m lower) and under the E wing; raised walkway over the "
                        "B1 extension E of the E wing (LiDAR 2020). The W link to Earth Sciences is BR_ES_MS.")


if __name__ == "__main__":
    main()
