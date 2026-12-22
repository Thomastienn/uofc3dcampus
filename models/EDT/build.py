"""EDT (Education Tower) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Remodelled 2026-12-21 from Street View of Jun-Jul 2026 and the City aerial of Sep 2026: grooved pier pairs and slot
windows on the tower, the whole glazed link to EDC (finned upper glass, NW tile portal, plaza slat screen between two
door pairs), the annex with a door at each end. Doors by OSM node (model frame): (-18.0, -3.1) NW portal,
(-18.3, -13.8) and (-8.8, -8.6) plaza, (15.5, 3.4) annex SE, (10.1, 12.8) annex NW.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/EDT/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: EDT.blend, EDT.glb (hi), EDT_md.glb, EDT_lo.glb, meta.json, renders/.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
from lettering import Pen, letters  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # committable reference photos in refs/
LO_MERGE = {"cf_mullion_black": "cf_glass_clear", "cf_mullion_bronze": "cf_glass_clear", "cf_metal_white": "cf_precast_cream",
            "cf_rooftop_mech": "cf_precast_cream"}


def closer(fit, centre=(4.0, -2.0, 25.0), dist=1500.0):
    """Near-affine fits drift far out (beyond the 3000 m clip): slide the camera along its
    optical axis until the building is dist away and shorten the lens by the same factor."""
    fwd = [(t - l) / 50.0 for t, l in zip(fit["target"], fit["loc"])]
    zc = sum(f * (c - l) for f, c, l in zip(fwd, centre, fit["loc"]))
    if zc <= dist:
        return fit
    k = dist / zc
    loc = [l + f * zc * (1 - k) for l, f in zip(fit["loc"], fwd)]
    return {**fit, "loc": loc, "target": [l + f * 50 for l, f in zip(loc, fwd)], "lens": fit["lens"] * k}


# ref1 (Qyd aerial crop, 720 x 600): parapet tops W, S, E; S corner at mid height and ground.
CAMERAS = {"ref1_aerial_qyd": (closer(mk.fit_camera(
    [(-13.8, 5.9, 50.4), (1.9, -21.5, 50.4), (21.8, -10.3, 50.4), (1.9, -21.5, 25.0), (1.9, -21.5, 0.0)],
    [(175, 95), (345, 175), (440, 168), (321, 322), (298, 470)],
    (720, 600), guess=((-129, -1525, 1200), (4, -2, 25), 375))), (720, 600))}
# Street View. Poses fitted to tower corners, door jambs and pier edges in each screenshot (residuals under 1 deg); size = the
# aspect of the screenshot. sv_N and sv_link_E: the photos are in models/EDC/refs/view_only, pose from models/EDC/build.py.
SV = (1024, 462)
VIEWS = {"sv_nw": ak.sv_cam(-26.9, 10.2, 2.5, 107.4, 0, 80, SV),              # Jun 2026
         "sv_N": ak.sv_cam(-21.3, 6.5, 2.6, 154.2, 0, 80, SV),                # Jul 2026
         "sv_link_E": ak.sv_cam(1.8, -30.6, 2.6, 314.1, 0, 80, SV),           # Jul 2026
         "sv_ne": ak.sv_cam(19.7, 24.3, 2.3, 225.0, 0, 80, SV),               # Jun 2026
         "sv_face_e": ak.sv_cam(24.9, -5.5, 2.3, 263.5, 0, 80, SV),           # Jun 2026
         "sv_b2": ak.sv_cam(9.8, 27.8, 2.5, 161.9, 6, 60, (960, 600)),        # May 2023, BR_EDT_SH/refs/view_only
         "sv_plaza_sign": ak.sv_cam(-0.5, -30.3, 2.6, 336.0, 1.0, 20.0, (1024, 640)),   # Jul 2026
         "vo_top": (((4.0, -2.2, 700.0), (4.0, -2.19, 0.0), 280), (768, 768))}

# -------------------------------------------------------------------- BUILD ----
# 14-storey precast tower (F01-F14), mechanical penthouse, 3-storey glazed link to EDC on the SW (all of it, up to
# EDC's wall), one-storey annex under the Scurfield Hall skybridge on the NE. See refpack/REFS.md.
Z1 = 4.25                        # ground storey; level 02 floor = BR_EDT_SH deck
STOREY = 3.49                    # 02-14
ZR = Z1 + 13 * STOREY            # main roof 49.6 [lidar 49.7 above datum, floor ~0.1 above it]
TOP = 50.45                      # parapet top
ZP = 57.7                        # penthouse roof [lidar 57.7-58.0]
BRIDGE_Z = 7.95                  # just above BR_EDT_SH roof (7.85 in this frame)
BAY = 3.0                        # pier pitch on every face [seen Street View]
WIN = ((0.42, 1.12), (1.88, 2.58))   # the two window columns of a bay [seen sv_ne 2026-06]
DEEP, LEAN = 0.24, 0.1           # glass behind the wall plane; how far the foot of a spandrel panel leans in
PROUD = 0.16                     # piers in front of the wall
C = (4.0, -2.2)                  # tower centre
A_ = (-0.497, 0.868)             # tower long axis (towards the NW end)
B_ = (0.868, 0.497)              # across (towards the NE face)
TV = 11.4                        # tower SW and NE walls at v = -TV, TV
CREAM = "cf_precast_cream"
PRECAST = (1.0, 0.98, 0.93)
BRASS = (CREAM, (0.62, 0.55, 0.38))      # pale brass door frames [seen sv_N, sv_face_e 2026]
PALE = (CREAM, (0.86, 0.85, 0.78))       # light door frames on the plaza [seen sv_link_E 2026-07]
TILE = (0.6, 0.55, 0.47)                 # brown tile of the NW portal [seen sv_N 2026-07]
DARK = (0.42, 0.47, 0.46)                # ground-floor glass
TAN = (0.75, 0.73, 0.67)                  # tower and link roofs [seen City aerial 2026-09]
# Link, in (u, v) of the tower axes [measured in sv_N and sv_link_E, 2026-07, within 0.3 m; ends: osm, EDC wall]
LV0, LV1 = -27.31, -TV                   # EDC wall + 0.05, tower wall
SE_U, NW_U = 0.9, 10.1                   # upper glass, plaza side and NW side
LG, LS, LT = 4.65, 12.05, 12.5           # foot of the upper glass, soffit and top of the roof slab [lidar 12.5]
LB = 3.65                                # soffit of the cream beam
PORTAL_U, PORTAL = 11.3, (-21.95, -16.65)
SCREEN = (-24.3, -14.8)                  # slat screen on the plaza
PLAZA_DOORS = ((-26.95, -24.95), (-13.85, -11.85))   # OSM nodes (-18.3, -13.8) and (-8.8, -8.6)
# Annex: door walls set back 1.2 m under the roof slab, end plates on the road side [seen sv_ne, sv_face_e 2026-06, sv_b2 2023-05; plan]
AN_U, AN_D, AN_V, AN_S, AN_T = (-1.1, 9.4), (-0.2, 8.3), 14.3, 3.35, 3.95
FONT = {"E": "11111 1.... 1.... 1111. 1.... 1.... 11111", "D": "1111. 1...1 1...1 1...1 1...1 1...1 1111.",
        "U": "1...1 1...1 1...1 1...1 1...1 1...1 .111.", "C": ".1111 1.... 1.... 1.... 1.... 1.... .1111",
        "A": ".111. 1...1 1...1 11111 1...1 1...1 1...1", "T": "11111 ..1.. ..1.. ..1.. ..1.. ..1.. ..1..",
        "I": ".111. ..1.. ..1.. ..1.. ..1.. ..1.. .111.", "O": ".111. 1...1 1...1 1...1 1...1 1...1 .111.",
        "N": "1...1 11..1 11..1 1.1.1 1..11 1..11 1...1"}


def uv(u, v):
    return (C[0] + A_[0] * u + B_[0] * v, C[1] + A_[1] * u + B_[1] * v)


def box_uv(u0, u1, v0, v1):
    return mk.ring([uv(u0, v0), uv(u1, v0), uv(u1, v1), uv(u0, v1)])


def side(w):
    """Compass name of a wall from its outward normal."""
    n = w.n
    return max((("NE", B_), ("SW", (-B_[0], -B_[1])), ("NW", A_), ("SE", (-A_[0], -A_[1]))),
               key=lambda s: n[0] * s[1][0] + n[1] * s[1][1])[0]


def u_of(w, p):
    return (p[0] - w.a[0]) * w.t[0] + (p[1] - w.a[1]) * w.t[1]


def across(u, v0, v1):
    """Wall at tower u from v0 to v1: faces SE when v0 < v1, NW when v0 > v1. Its u runs from v0."""
    return ak.Wall(uv(u, v0), uv(u, v1))


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    """Eye-level camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


# Entrance review cameras.
CAMERAS |= {"ent_NW": eye(across(PORTAL_U, PORTAL[1], PORTAL[0]), 2.65, 9.0, 3.0), "ent_SE": eye(across(SE_U, LV0, LV1), 8.0, 13.0, 3.0),
            "ent_annexSE": eye(across(AN_D[0], TV, AN_V), 1.5, 8.0, 1.5), "ent_annexNW": eye(across(AN_D[1], AN_V, TV), 1.5, 8.0, -1.5)}


def tower_face(K, w, blocked, short):
    """Precast face: piers every BAY with a groove down the middle, and between them two window columns, each a
    full-height slot whose spandrel panels start flush under a sill and lean in to the head of the window below.
    blocked: [(u0, u1, z)] = nothing of the facade shows below z there (link, annex, bridge)."""
    n = 5 if short else 10                      # short faces: 3.9 m blank end panels; long: 0.8 m [seen]
    e = (w.L - n * BAY) / 2
    rows = [(0.9, 3.35)] + ak.rows(Z1, 13, STOREY, sill=1.1, head=2.58)
    foot = lambda a, b: max([z for u0, u1, z in blocked if a < u1 and b > u0], default=0.0)
    P, t, nt, n3 = w.p, (*w.t, 0), (-w.t[0], -w.t[1], 0), (*w.n, 0)
    w.quad(K, "lo_only", CREAM, 0, w.L, 0, TOP)
    u = 0.0
    for a, b in [(e + i * BAY + p, e + i * BAY + q) for i in range(n) for p, q in WIN]:
        w.quad(K, "md", CREAM, u, a, 0, TOP)
        u = b
        wins = [r for r in rows if r[0] > foot(a, b)]
        z0, z1 = wins[0][0], wins[-1][1]
        w.quad(K, "md", CREAM, a, b, 0, z0)
        w.quad(K, "md", CREAM, a, b, z1, TOP)
        w.quad(K, "md", "cf_glass_clear", a, b, z0, z1, o=-DEEP)
        with K.tinted((0.8, 0.79, 0.76)):       # jambs: always in the shade of the slot
            K.face("md", CREAM, [P(a, 0, z0), P(a, -DEEP, z0), P(a, -DEEP, z1), P(a, 0, z1)], t)
            K.face("md", CREAM, [P(b, 0, z0), P(b, -DEEP, z0), P(b, -DEEP, z1), P(b, 0, z1)], nt)
            K.face("md", CREAM, [P(a, 0, z1), P(b, 0, z1), P(b, -DEEP, z1), P(a, -DEEP, z1)], (0, 0, -1))
        for (_, head), (sill, _) in zip([(0, 0)] + wins, wins):
            K.face("md", CREAM, [P(a, 0, sill), P(b, 0, sill), P(b, -DEEP, sill), P(a, -DEEP, sill)], (0, 0, 1))
            if head:
                K.face("md", CREAM, [P(a, -LEAN, head), P(b, -LEAN, head), P(b, 0, sill), P(a, 0, sill)], n3)
                K.face("md", CREAM, [P(a, -LEAN, head), P(b, -LEAN, head), P(b, -DEEP, head), P(a, -DEEP, head)], (0, 0, -1))
        for z, h in wins:                       # dark frame: head and one stile [seen sv_b2]
            w.quad(K, "hi", "cf_mullion_black", a, b, h - 0.07, h, o=0.03 - DEEP)
            w.quad(K, "hi", "cf_mullion_black", a, a + 0.09, z, h - 0.07, o=0.03 - DEEP)
            w.quad(K, "lo_only", "cf_glass_clear", a, b, z, h, o=0.2)
    w.quad(K, "md", CREAM, u, w.L, 0, TOP)
    strips = [(e + i * BAY + d, e + i * BAY + d + 0.3) for i in range(n + 1) for d in (-0.37, 0.07)]
    if short:                                   # corner pier, groove, then a wide flat step [seen sv_link_E, sv_b2]
        strips += [(-PROUD, 0.5), (0.65, 1.5), (w.L - 1.5, w.L - 0.65), (w.L - 0.5, w.L + PROUD)]
        for i in range(13):                     # panel joints across the blank ends [seen sv_nw 2026-06]
            for a, b in ((1.5, e - 0.37), (w.L - e + 0.37, w.L - 1.5)):
                with K.tinted((0.55, 0.54, 0.52)):
                    w.quad(K, "hi", CREAM, a, b, Z1 + i * STOREY + 0.78, Z1 + i * STOREY + 0.81, o=0.01)
    else:                                       # the end piers run into the corner
        strips = [(0, 0.45), (0.6, 1.1)] + strips[2:-2] + [(w.L - 1.1, w.L - 0.6), (w.L - 0.45, w.L)]
    for a, b in strips:
        z = foot(a, b)
        w.box(K, "md", CREAM, a, b, z + 0.05 if z else 0, TOP + 0.12, 0, PROUD)
    runs, u = [], 0.0                           # splayed foot along the free stretches [seen sv_b2, sv_nw]
    for u0, u1, _ in sorted(blocked):
        runs, u = runs + [(u, u0)], max(u, u1)
    for a, b in runs + [(u, w.L)]:
        if b - a < 0.3:
            continue
        lo, hi_, zf = PROUD + 0.09, PROUD + 0.02, 0.35
        ends = [(-o if a == 0 else a, b + o if b == w.L else b) for o in (lo, hi_)]
        K.face("md", CREAM, [P(ends[0][0], lo, 0), P(ends[0][1], lo, 0), P(ends[1][1], hi_, zf), P(ends[1][0], hi_, zf)], n3)
        K.face("md", CREAM, [P(ends[1][0], hi_, zf), P(ends[1][1], hi_, zf), P(b, 0, zf), P(a, 0, zf)], (0, 0, 1))


def tower(K):
    ring = mk.ring(O["floors"]["04"]["polygons"][0]["exterior"])     # 31.6 x 22.8 m
    hides = {"SW": [(SE_U - 0.1, NW_U + 0.1, LT)],
             "NE": [(*AN_U, AN_T), (3.5, 8.4, BRIDGE_Z)]}            # BR_EDT_SH enters at tower u 3.6-8.3 (OSM 7, 5)
    with K.tinted(PRECAST):
        for w in ak.walls(ring):
            blocked = [(*sorted(u_of(w, uv(u, 0)) for u in h[:2]), h[2]) for h in hides.get(side(w), [])]
            tower_face(K, w, blocked, short=w.L < 27)
    with K.tinted(TAN):
        ak.parapet(K, ring, ZR, TOP - ZR, CREAM, CREAM, "cf_roof_white", t=0.3)


def penthouse(K):
    """Roofed NW part to 57.7, a lower step SE of it, then an open screened enclosure [lidar, Esri]."""
    main, step, yard = box_uv(-1.5, 10.8, -5.6, 6.0), box_uv(-5.0, -1.5, -5.6, 6.0), box_uv(-11.3, -5.0, -5.6, 6.0)
    with K.tinted((0.95, 0.95, 0.93)):
        ak.prism(K, main, ZR, ZP, "cf_metal_white")
        ak.prism(K, step, ZR, 54.6, "cf_metal_white")
        with K.tinted((0.88, 0.87, 0.85)):      # weathered membrane [City aerial 2026-09]
            ak.parapet(K, main, ZP - 0.5, 0.5, "cf_metal_white", "cf_metal_white", "cf_roof_white", t=0.2)
            K.poly("lo", "cf_roof_white", step, 54.6)
    for w in ak.walls(main):                # louvre bands on the long walls [inferred]
        if side(w) in ("NE", "SW"):
            ak.band(K, w, 51.0, 52.6, 0.05, "cf_rooftop_mech", 2.0, w.L - 2.0, tag="hi")
    ak.prism(K, yard, ZR, 54.0, "cf_rooftop_mech")
    ak.parapet(K, yard, ZR + 0.1, 54.0 - ZR - 0.1, "cf_rooftop_mech", "cf_metal_white", "cf_roof_white", t=0.15)
    ak.prism(K, box_uv(-10.3, -7.8, -3.5, 3.0), ZR + 0.1, ZR + 2.0, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    ak.prism(K, box_uv(-7.2, -5.6, -4.5, -1.0), ZR + 0.1, ZR + 1.5, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    for p, q in zip(*(lambda c: (c, c[1:] + c[:1]))(box_uv(-13.2, 13.2, -8.8, 8.8))):      # pipe loop round the roof [seen City aerial 2026-09]
        ak.rod(K, "hi", "cf_rooftop_mech", (*p, ZR + 0.35), (*q, ZR + 0.35), 0.08)
    ak.prism(K, box_uv(4.9, 6.9, 1.1, 3.1), ZP, ZP + 1.2, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")


def link_front(K, w, ground):
    """Upper half of one long front: dark glass with bronze fins, cream beam below, white slab edge above; `ground` =
    set-back of the ground glass (closes the soffit) [seen sv_N, sv_link_E 2026-07]."""
    with K.tinted((0.66, 0.7, 0.68)):
        w.quad(K, "lo", "cf_glass_clear", 0, w.L, LG, LS)
    with K.tinted(PRECAST):
        w.quad(K, "lo", CREAM, 0, w.L, LB, LG)
        w.box(K, "md", CREAM, 0, w.L, LB - 0.02, LB, -ground, -0.01)
    for i in range(19):                                              # 18 bays of 0.88 m
        u = 0.05 + i * (w.L - 0.1) / 18
        w.box(K, "md", "cf_mullion_bronze", u - 0.045, u + 0.045, LG - 0.12, LS, 0.0, 0.2)
    for z in (LG + 0.04, 7.1, 9.55):                                 # 3 pane rows
        w.box(K, "md", "cf_mullion_bronze", 0, w.L, z - 0.03, z + 0.03, 0.0, 0.06)
    w.box(K, "lo", "cf_metal_white", 0, w.L, LS, LT, 0.0, 0.45)      # slab edge
    w.box(K, "md", "cf_metal_white", 0, w.L, LT, LT + 0.08, 0.2, 0.44)


def plaza(K):
    """Ground floor on the plaza: dark glass, a light-framed door pair at each end, and in front of it the slat screen on
    concrete blocks with the word EDUCATION [seen sv_link_E, EDT sv_mid 2026-07]."""
    w = across(SE_U + 0.3, LV0, LV1)
    doors = [(a - LV0, b - LV0) for a, b in PLAZA_DOORS]
    u = 0.0
    for a, b in doors + [(w.L, w.L)]:
        with K.tinted(DARK):
            ak.curtain(K, w, 0, LB, "cf_glass_clear", "cf_mullion_black", u0=u, u1=a, mullion=1.6, transoms=[2.5] if a - u > 1 else [])
            if b > a:
                ak.curtain(K, w, 2.45, LB, "cf_glass_clear", "cf_mullion_black", u0=a, u1=b, mullion=2.0)
        if b > a:
            ak.entrance(K, w, a, b, doors=2, leaf=0.9, head=2.3, top=2.45, recess=0, frame=PALE, glass=("cf_glass_clear", (0.55, 0.6, 0.58)))
        u = b
    s = across(SE_U - 1.0, *SCREEN)
    foot = 2.5                                                       # the slats left of here stop at the block
    for a, b, z0 in ((0, foot, 0.5), (foot, s.L, 0.1)):
        with K.tinted((0.4, 0.32, 0.25)):
            s.box(K, "lo", CREAM, a, b, z0, 4.0, 0.0, 0.05, back=True)
        with K.tinted((0.74, 0.61, 0.48)):
            for i in range(round((b - a) / 0.1)):
                s.box(K, "hi", CREAM, a + 0.1 * i + 0.02, a + 0.1 * i + 0.075, z0, 4.02, 0.05, 0.11)
    with K.tinted((0.8, 0.2, 0.16)):                               # letters, 5 x 7 cells of 0.15 m, vertical runs
        for k, ch in enumerate("EDUCATION"):
            cells = FONT[ch].split()
            for x in range(5):
                run = None
                for y in range(8):
                    on = y < 7 and cells[y][x] == "1"
                    if on and run is None:
                        run = y
                    elif not on and run is not None:
                        a = 0.55 + k * 0.94 + x * 0.15
                        s.quad(K, "hi", CREAM, a, a + 0.15, 2.75 - 0.15 * y, 2.75 - 0.15 * run, o=0.12)
                        run = None
    with K.tinted((0.9, 0.88, 0.85)):
        for a, b in ((1.15, 2.3), (7.2, 8.0)):
            s.box(K, "md", CREAM, a, b, 0, 0.5, 0.12, 1.3, back=True)


def portal(K):
    """NW ground floor: dark glazing from the tower to EDC and the projecting brown-tile portal with four brass leaves,
    a clear transom and a thin cream slab [seen sv_N 2026-07, sv_nw 2026-06]."""
    g = across(NW_U - 0.2, LV1, LV0)
    with K.tinted(DARK):
        for a, b in ((0, LV1 - PORTAL[1]), (LV1 - PORTAL[0], g.L)):
            ak.curtain(K, g, 0, LB, "cf_glass_clear", "cf_mullion_bronze", u0=a, u1=b, mullion=1.78, transoms=[3.1])
    f = across(PORTAL_U, PORTAL[1], PORTAL[0])
    h0, h1, top = 0.75, 4.55, 3.6
    with K.tinted(PRECAST), K.tinted(TILE):
        for a, b in ((0, h0), (h1, f.L)):
            f.quad(K, "lo", CREAM, a, b, 0, top)
        for a, b in ((NW_U - 0.2, PORTAL_U), (PORTAL_U, NW_U - 0.2)):
            v = PORTAL[1] if a < b else PORTAL[0]
            ak.Wall(uv(a, v), uv(b, v)).quad(K, "lo", CREAM, 0, PORTAL_U - NW_U + 0.2, 0, top)
    ak.entrance(K, f, h0, h1, doors=4, leaf=0.875, head=2.2, top=top, recess=0.3, frame=BRASS, wall=(CREAM, TILE),
                stone=(CREAM, (0.8, 0.8, 0.8)), transom=(0.6, 0.64, 0.62))
    for u in (0.85, 2.7):
        rails(K, f, u, 0.875, 2, -0.3)
    with K.tinted(PRECAST):
        ak.slab(K, box_uv(NW_U - 0.1, PORTAL_U + 0.25, PORTAL[0] - 0.6, PORTAL[1] + 0.15), top, top + 0.18, CREAM)


def rails(K, w, u, leaf, n, o):
    """Wide mid rail of the brass leaves, dark glass under it [seen sv_N, sv_face_e 2026]."""
    for i in range(n):
        a, b = u + i * leaf + 0.09, u + (i + 1) * leaf - 0.09
        with K.tinted(BRASS[1]):
            w.box(K, "hi", CREAM, a, b, 0.88, 1.08, o, o + 0.045)
        with K.tinted((0.4, 0.42, 0.42)):
            w.quad(K, "hi", "cf_glass_clear", a, b, 0.26, 0.88, o=o + 0.02)


def name_signs(K):
    """The school's name: white with its red mark on the dark panel over the plaza door next to the tower [seen SV Jul
    2026], dark letters across both end faces of the annex slab [seen SV May 2023 NW, Jun 2026 SE]."""
    w = across(SE_U + 0.3, LV0, LV1)
    a = PLAZA_DOORS[1][0] - LV0
    with K.tinted((0.75, 0.1, 0.08)):
        w.quad(K, "md", "cf_metal_white", a - 0.06, a + 0.14, 2.84, 3.13, 0.08)
    for text, z, width in (("Werklund", 2.93, 0.82), ("School of Education", 2.68, 1.65)):
        letters(Pen(K, "cf_metal_white"), text, w.p(a + 0.21, 0.08, z), 0.17, right=w.t, max_w=width, align="LEFT")
    for e in ak.walls(box_uv(*AN_U, TV - 0.4, AN_V)):
        if e.L < 4:                                                     # the two ends, not the road side and the back
            letters(Pen(K, "cf_metal_white"), "Werklund School of Education", e.p(e.L / 2, 0.04, 3.55), 0.2,
                    right=e.t, tint=(0.12, 0.11, 0.1), max_w=2.95)


def link(K):
    """Entrance link between the tower and EDC (the whole of it: EDC draws none)."""
    link_front(K, across(SE_U, LV0, LV1), 0.3)
    link_front(K, across(NW_U, LV1, LV0), 0.2)
    ring = box_uv(SE_U, NW_U, LV0, LV1)
    with K.tinted(TAN):
        K.poly("lo", "cf_roof_white", ring, LT)
    with K.tinted(PRECAST):
        ak.Wall(uv(NW_U, LV0), uv(SE_U, LV0)).quad(K, "lo", CREAM, 0, NW_U - SE_U, 0, LT)      # against EDC, hidden
    plaza(K)
    portal(K)


def annex(K):
    """One storey under the BR_EDT_SH skybridge: road wall with 5 slots and a proud plate at each end; a brass door pair and
    a dark side light in both ends, 1.2 m back under the roof slab. OSM doors (15.5, 3.4) SE and (10.1, 12.8) NW."""
    (a0, a1), (d0, d1) = AN_U, AN_D
    road = ak.Wall(uv(a0, AN_V), uv(a1, AN_V))
    slots = [(u - a0 - 0.14, u - a0 + 0.14, 0.3, 2.9) for u in (1.05, 2.2, 3.5, 4.6, 5.7)]
    with K.tinted(PRECAST):
        cuts = [0, *((p[1] + q[0]) / 2 for p, q in zip(slots, slots[1:])), road.L]
        for a, b, o in zip(cuts, cuts[1:], slots):      # one call per slot: lo then draws 5 slots, not one wide window
            ak.punched(K, road, 0, AN_S, CREAM, [o], "cf_glass_clear", depth=0.2, u0=a, u1=b)
        for a, b in ((-0.25, 1.75), (road.L - 1.5, road.L + 0.05)):
            road.box(K, "md", CREAM, a, b, 0.3, 2.95, 0.0, 0.45)
        for u, z, inner in ((a0, -1, d0), (a1, 1, d1)):                 # ends and backs of the road wall beside the doors
            e = across(u, AN_V, AN_V - 0.3) if z > 0 else across(u, AN_V - 0.3, AN_V)
            e.quad(K, "lo", CREAM, 0, 0.3, 0, AN_S)
            p, q = (u, inner) if z > 0 else (inner, u)
            ak.Wall(uv(p, AN_V - 0.3), uv(q, AN_V - 0.3)).quad(K, "lo", CREAM, 0, abs(u - inner), 0, AN_S)
        ring = box_uv(a0, a1, TV - 0.4, AN_V)
        for w in ak.walls(ring):
            w.quad(K, "lo", CREAM, 0, w.L, AN_S, AN_T)
        K.poly("lo", CREAM, ring, AN_S, up=False)
    with K.tinted(TAN):
        K.poly("lo", "cf_roof_white", ring, AN_T)
    for w, near in ((across(d0, TV, AN_V - 0.3), True), (across(d1, AN_V - 0.3, TV), False)):
        side_, door_ = ((0, 0.75), (0.75, w.L)) if near else ((w.L - 0.75, w.L), (0, w.L - 0.75))
        with K.tinted(DARK):
            ak.curtain(K, w, 0, AN_S, "cf_glass_clear", "cf_mullion_black", u0=side_[0], u1=side_[1], mullion=1.0, transoms=[2.35])
            ak.curtain(K, w, 2.35, AN_S, "cf_glass_clear", "cf_mullion_black", u0=door_[0], u1=door_[1], mullion=2.0)
        ak.entrance(K, w, *door_, doors=2, leaf=0.82, head=2.2, top=2.35, recess=0, frame=BRASS, glass=("cf_glass_clear", (0.55, 0.6, 0.58)))
        rails(K, w, (door_[0] + door_[1]) / 2 - 0.82, 0.82, 2, 0.0)


def build():
    K = ak.Kit()
    K.tint["cf_glass_clear"] = (0.78, 0.82, 0.82)          # windows read grey-green, not teal
    tower(K)
    penthouse(K)
    link(K)
    annex(K)
    name_signs(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Education Tower", storeys=14,
                  notes="LiDAR heights (NRCan HRDEM 2020); facades from Street View 2026; "
                        "the glazed link to EDC is all in this model; BR_EDT_SH models the NE skybridge")


if __name__ == "__main__":
    main()
