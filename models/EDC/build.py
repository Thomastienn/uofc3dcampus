"""EDC (Education Classroom Block) exterior on archkit (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/EDC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Remodelled 2026-12-21 from Street View of Jul 2026 (SE, NE, N) and the City aerial of Sep 2026 (roof, SE yard).
Sources and tags: refpack/REFS.md. Marks: [lidar] NRCan HRDEM 2020, [sat] City aerial, [seen] photo, [plan] UCalgary
floor plans (data/EDC.json), [osm] OSM way/4973050 entrance nodes (osm_paths.json, node ids unknown:
Overpass blocked), [inferred] guess. z = 0 is the ground floor (LiDAR ground +0.1 m all round).
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # committable reference photos in refs/

CREAM, BRICK, GLASS, MULL, ROOF, WHITE = ("cf_precast_cream", "cf_brick_buff", "cf_glass_dark",
                                          "cf_mullion_black", "cf_aggregate", "cf_metal_white")
LO_MERGE = {BRICK: CREAM, WHITE: CREAM, MULL: GLASS, "cf_mullion_silver": GLASS, "cf_glass_clear": GLASS}   # lo tier: 3 materials
STONE = (CREAM, (0.85, 0.83, 0.8))                  # concrete door sills, wall caps, ramp
BRASS = ("cf_mullion_silver", (0.85, 0.62, 0.25))   # brass-tone door frames [seen sv 2026-07 sv_N]

# Education Classroom Block: a cream precast box, two storeys of tray panels, on broad piers over a
# recessed dark-brick ground storey; one mechanical penthouse.
Z1 = 4.5                         # top of recessed ground floor = soffit of the upper box [seen sv 2026-07 sv_SEface] +-0.3
ZC = 6.4                         # top of the pier capital, which stands proud of the box [seen sv_SEface, sv_sw]
ZR = 13.4                        # main roof surface [lidar] 13.5 above datum, ground +0.1 (2472 m2)
PAR = 0.6                        # parapet [inferred], Esri shadow ratio vs penthouse (REFS.md)
TOP = ZR + PAR
ZP = 16.4                        # penthouse roof [lidar] 16.5 above datum (131 m2)
HEIGHT = ZP
# Facade grid: 1.6 m piers with 5 or 6 precast panels of 1.4 m between them, u along each face. It reproduces every pier
# edge in sv_SEface, sv_Eface, sv_link_E, sv_sw and sv_N within 11 px of 1280 and fills both face lengths.
MOD, PIER = 1.4, 1.6
BAYS = {"NE": (5, 6, 6, 6, 6, 5, 5), "SE": (5, 6, 6, 5),            # [seen sv 2026-07]
        "NW": (5, 6, 6, 5), "SW": (5, 5, 6, 6, 6, 6, 5)}            # opposite faces mirrored [inferred]
NORMAL = {"NE": (0.87, 0.5), "SE": (0.49, -0.87), "NW": (-0.49, 0.87), "SW": (-0.87, -0.5)}
SLOT_BAY = {"SE": (1, 0.4), "SW": (1, 0.0)}   # bay above each entrance: 4 glazed slots instead of trays; shift off its centre [seen sv_SEface]
LINK_BAY = {"NE": 5}             # hidden behind the glazed link of EDT
ZB, ZT = 5.1, 13.3               # foot and head of the tray fields [seen sv_SEface]
LINK_D = 8.0                     # link to the Education Tower, depth out of the NE face: outer face at the sv_N door (OSM (10.8, 22.3)) [seen sv 2026-07 sv_N] +-2 m
LINK_H = Z1 - 0.3                # link roof [inferred]
DOOR_SW = (-30.7, -6.6)          # OSM entrance, door=hinged, wheelchair=yes, level 0 [osm]
DOOR_LINK = (10.8, 22.3)         # OSM entrance, door=double, wheelchair=yes, level 0 [osm]; brass link door of sv_N [seen sv 2026-07]
# OSM (10.5, 11.6) (on the EDC face, inside the link) and (20.0, 16.8) (EDT yard) are not modelled
# separately; the SE side of the link has two door sets instead [seen sv 2026-07 sv_link_E].


def ring_of(level):
    return mk.ring(O["floors"][level]["polygons"][0]["exterior"])


def uo(w, pt):
    """(u, o) of pt in wall w."""
    d = (pt[0] - w.a[0], pt[1] - w.a[1])
    return d[0] * w.t[0] + d[1] * w.t[1], d[0] * w.n[0] + d[1] * w.n[1]


def locate(ws, pt):
    """(wall, u) of the wall whose plane is nearest to pt, among those pt projects onto."""
    c = [(abs(uo(w, pt)[1]), i) for i, w in enumerate(ws) if 0 < uo(w, pt)[0] < w.L]
    w = ws[min(c)[1]]
    return w, uo(w, pt)[0]


def geom():
    up, g = ring_of("02"), ring_of("01")
    r = ring_of("04")                # its 4 corners match the City aerial of Sep 2026 within 1 m; no notch there [sat]
    ph = [min(r, key=lambda p: (p[0] - x) ** 2 + (p[1] - y) ** 2) for x, y in ((12.8, -22.7), (-1.7, -30.9), (2.0, -37.6), (16.7, -29.3))]
    uw = ak.walls(up)
    ne = next(w for w in uw if w.n[0] > 0.5 and w.n[1] > 0.2)
    u0, u1 = sorted(uo(ne, p)[0] for p in ((7.78, 6.51), (3.63, 18.94)))
    link = [ne.p(u0, 0.05, 0)[:2], ne.p(u0, LINK_D, 0)[:2], ne.p(u1, LINK_D, 0)[:2], ne.p(u1, 0.05, 0)[:2]]
    return up, g, ph, uw, link


UP, G, PH, UW, LINK = geom()
LW = ak.walls(LINK)[1]                                   # outer (NE) face of the link
LU = min(uo(LW, DOOR_LINK)[0], LW.L - 1.6)
SW_G, SW_U = locate(ak.walls(G), DOOR_SW)
SW_N = (-0.867, -0.497)
N_G, JOG = ak.walls(G)[0], ak.walls(G)[13]   # NE wall north of the link; 2.5 m return beside the link
SE_G = ak.walls(G)[9]            # 4.8 m alcove in the SE face: glazed double door [seen sv 2026-07 sv_SEface], pos +-4 m
SV_G = ak.walls(G)[11]           # SE face east of the alcove: ramp + dark service door [seen sv 2026-07 sv_SEface]
# Street View panos of Jul 2026, camera fitted to the pier edges of the face (residuals under 11 px of 1280)
VIEWS = {n: ak.sv_cam(x, y, z, h, 0, 80, (1024, 462)) for n, (x, y, z, h) in {
    "sv_SEface": (14.1, -61.5, 1.8, 346.9), "sv_link_E": (30.6, -5.3, 2.5, 314.1), "sv_sw": (30.9, -5.3, 2.5, 263.1),
    "sv_N": (7.5, 31.8, 2.5, 154.2), "sv_Eface": (43.1, -22.8, 2.5, 274.0)}.items()}

CAMERAS = {}
# ref1 (Qyd aerial crop, 750 x 550): roof corners W, S, E (parapet top), soffit S, E, penthouse
# roof centre. Nearly affine view, so distance/lens is weakly determined; guess fixes it.
CAMERAS["ref1_aerial_qyd"] = (mk.fit_camera(
    [(-38.52, 7.53, TOP), (-3.32, -53.92, TOP), (33.5, -33.13, TOP), (-3.32, -53.92, Z1),
     (33.5, -33.13, Z1), (7.5, -30.1, ZP)],
    [(108, 155), (378, 388), (565, 318), (378, 425), (548, 358), (410, 272)],
    (750, 550), guess=((-100, -1500, 1200), (0, -15, 5), 300)), (750, 550))
# eye-level views of the two entrances: SW (main), 12 m out along the face normal; link, 11 m out
CAMERAS["ent_sw"] = (((DOOR_SW[0] + SW_N[0] * 12, DOOR_SW[1] + SW_N[1] * 12, 1.7),
                      (DOOR_SW[0], DOOR_SW[1], 1.6), 28.0), (1024, 640))
CAMERAS["ent_se"] = ((SE_G.p(SE_G.L / 2 + 1, 9.5, 1.7), SE_G.p(SE_G.L / 2, 0, 1.6), 24.0), (1024, 640))
CAMERAS["ent_dock"] = ((SV_G.p(9, 14, 1.7), SV_G.p(10, 0, 1.6), 20.0), (1024, 640))
CAMERAS["ent_link"] = ((LW.p(LU + 3, 11, 1.7), LW.p(LU, 0, 1.6), 24.0), (1024, 640))


# -------------------------------------------------------------------- BUILD ----
def side(w):
    return max(NORMAL, key=lambda s: w.n[0] * NORMAL[s][0] + w.n[1] * NORMAL[s][1])


def layout(w):
    """Left edge of every pier and (left edge, panel count) of every bay on a wall of the upper box."""
    bays = BAYS[side(w)]
    u = (w.L - PIER * (len(bays) + 1) - MOD * sum(bays)) / 2
    piers, out = [u], []
    for n in bays:
        out.append((u + PIER, n))
        u += PIER + n * MOD
        piers.append(u)
    return piers, out


def slotted(K, w, z0, z1, mat, slots, u0, u1, depth):
    """Wall u0..u1 with glazed slots (a, b, za, zb), one ak.punched call each: a shared call would glaze lo from end to end."""
    cuts = [u0] + [(p[1] + q[0]) / 2 for p, q in zip(slots, slots[1:])] + [u1]
    for s, a, b in zip(slots, cuts, cuts[1:]):
        ak.punched(K, w, z0, z1, mat, [s], GLASS, depth=depth, u0=a, u1=b)


def tray(K, w, a, b):
    """One precast panel field: a tilted plate, 0.12 m deep at the head and 0.15 m proud at the foot, with bevelled
    sides and a lip that throws a shadow [seen sv 2026-07 sv_SEface, sv_N, sv_Eface]."""
    P, n, f = w.p, (*w.n, 0), 0.07
    a0, a1, b1, b0 = P(a, 0, ZB), P(b, 0, ZB), P(b, 0, ZT), P(a, 0, ZT)
    d0, d1 = P(a + f, 0.15, ZB + 0.04), P(b - f, 0.15, ZB + 0.04)
    c0, c1 = P(a + f, -0.12, ZT - 0.04), P(b - f, -0.12, ZT - 0.04)
    K.face("md", CREAM, [d0, d1, c1, c0], n)
    K.face("md", CREAM, [a0, a1, d1, d0], (0, 0, -1))
    K.face("md", CREAM, [c0, c1, b1, b0], (0, 0, -1))
    with K.tinted((0.86, 0.86, 0.85)):
        for tri in ((a0, d0, c0), (a0, c0, b0), (a1, c1, d1), (a1, b1, c1)):
            K.face("md", CREAM, tri, n)


def joint(K, w, u, z0, z1, o=0.015):
    """Open joint between two precast panels."""
    with K.tinted((0.42, 0.42, 0.42)):
        w.quad(K, "hi", CREAM, u - 0.02, u + 0.02, z0, z1, o)


def upper(K, w):
    """One face of the upper box with its piers."""
    s, (piers, bays) = side(w), layout(w)
    edges = [0.0] + [u for b, n in bays for u in (b, b + n * MOD)] + [w.L]
    for a, b in zip(edges[::2], edges[1::2]):                       # flat strips over the piers and at the corners
        w.quad(K, "lo", CREAM, a, b, Z1, TOP)
    foot = -0.95 if s == "SE" else -0.3                             # the service drive lies 0.9 m lower [lidar]
    for u in piers:
        w.box(K, "lo", CREAM, u, u + PIER, foot, ZC, -1.0, 0.12, back=True)
        joint(K, w, u + PIER / 2, ZC, TOP - 0.12)
        joint(K, w, u + PIER / 2, 0, ZC - 0.15, 0.135)
    for i, (b, n) in enumerate(bays):
        e = b + n * MOD
        if i == LINK_BAY.get(s):
            w.quad(K, "lo", CREAM, b, e, Z1, TOP)
        elif i == SLOT_BAY.get(s, (None,))[0]:
            # SE: 3 slots seen above the entrance, a tree hides the 4th [seen sv 2026-07 sv_SEface];
            # SW: a group of 4 over the main entrance [seen vo flickr, undated]
            c = [(b + e) / 2 + SLOT_BAY[s][1] + (k - 1.5) * MOD for k in range(4)]
            slotted(K, w, Z1, TOP, CREAM, [(m - 0.36, m + 0.36, 5.5, ZT) for m in c], b, e, 0.3)
            for m in c:
                w.box(K, "md", CREAM, m - 0.36, m + 0.36, 8.7, 9.6, -0.3, -0.2)          # spandrel at floor 03
                w.box(K, "hi", MULL, m - 0.36, m + 0.36, 11.4, 11.48, -0.3, -0.24)       # transom
        else:
            w.quad(K, "lo_only", CREAM, b, e, Z1, TOP)
            w.quad(K, "md", CREAM, b, e, Z1, ZB)
            w.quad(K, "md", CREAM, b, e, ZT, TOP)
            for k in range(n):
                tray(K, w, b + k * MOD + 0.11, b + (k + 1) * MOD - 0.11)
            for k in range(n + 1):
                u = b + k * MOD
                u0, u1 = max(u - 0.11, b), min(u + 0.11, e)
                w.quad(K, "md", CREAM, u0, u1, ZB, ZT)
                joint(K, w, min(max(u, b + 0.02), e - 0.02), Z1 + 0.02, TOP - 0.12)
                with K.tinted((0.8, 0.8, 0.8)):
                    w.quad(K, "lo_only", CREAM, u0, u1, ZB, ZT, 0.03)


def slits(w):
    """Full-height window slits every 2 m in the bays in front of ground wall w, as (u0, u1, z0, z1)."""
    s = side(w)
    uw = next(x for x in UW if side(x) == s)
    off = (w.a[0] - uw.a[0]) * uw.t[0] + (w.a[1] - uw.a[1]) * uw.t[1]
    # SE: only the first bay; the next ones hold the entrance recess, the dock and the yard [seen sv 2026-07 sv_SEface].
    # NE: none north of the link [seen sv_N]. NW and SW like NE [inferred]
    bays = layout(uw)[1][:{"SE": 1, "NE": 5}.get(s)]
    c = [b - PIER / 2 + (1 if n == 6 else 2) + 2 * k - off for b, n in bays for k in range(n - 1)]
    return [(u - 0.2, u + 0.2, 0.0, Z1) for u in c if 0.4 < u < w.L - 0.4]


def ground(K, w, hole=None, mat=BRICK):
    """Dark grey-brown brick ground storey, slits from floor to soffit with a light pane at head and foot
    [seen sv 2026-07 sv_link_E, sv_sw, sv_SEface]; hole=(a, b, top) left empty for an entrance."""
    sl = slits(w) if w.L > 8 else []
    if hole:
        a, b, top = hole
        sl = [o for o in sl if o[1] < a - 0.3 or o[0] > b + 0.3]
        w.quad(K, "lo", mat, a, b, top, Z1)
    for u0, u1 in ((0, a), (b, w.L)) if hole else ((0, w.L),):
        part = [o for o in sl if u0 <= o[0] and o[1] <= u1]
        if part:
            slotted(K, w, 0, Z1, mat, part, u0, u1, 0.2)
        elif u1 > u0:
            w.quad(K, "lo", mat, u0, u1, 0, Z1)
    with K.tinted((0.8, 0.82, 0.84)):
        for a, b, _, _ in sl:
            for z0, z1 in ((0.05, 0.65), (3.8, 4.4)):
                w.quad(K, "md", CREAM, a + 0.04, b - 0.04, z0, z1, -0.17)


ROCK = ((0.86, 0.78, 0.76), (0.66, 0.68, 0.72), (0.9, 0.84, 0.72), (0.82, 0.83, 0.86), (0.52, 0.52, 0.56), (0.74, 0.63, 0.55), (0.72, 0.72, 0.72))


def fieldstone(K, w, u0, u1, z0, z1, o0, o1):
    """Free-standing rubble wall of pink, grey, tan and dark fieldstone with a flat concrete cap
    [seen sv 2026-07 sv_SEface, sv_NW]. hi: irregular stones on the outer face, 2 cm off the mortar."""
    with K.tinted((0.68, 0.65, 0.6)):
        w.box(K, "md", CREAM, u0, u1, z0, z1, o0, o1, back=True)
    with K.tinted(STONE[1]):
        w.box(K, "md", CREAM, u0 - 0.05, u1 + 0.05, z1 + 0.005, z1 + 0.12, o0 - 0.05, o1 + 0.05, back=True, bottom=CREAM)
    rnd = random.Random(11)
    nu, nz = round((u1 - u0) / 0.42), round((z1 - z0) / 0.3)
    du, dz = (u1 - u0) / nu, (z1 - z0) / nz
    g = [[(u0 + du * (i + (rnd.uniform(-0.3, 0.3) if 0 < i < nu else 0)), z0 + dz * (j + (rnd.uniform(-0.3, 0.3) if 0 < j < nz else 0)))
          for j in range(nz + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nz):
            q = (g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])
            cu, cz = sum(p[0] for p in q) / 4, sum(p[1] for p in q) / 4
            with K.tinted(rnd.choice(ROCK)):
                K.face("hi", CREAM, [w.p(cu + (u - cu) * 0.9, o1 + 0.02, cz + (z - cz) * 0.88) for u, z in q], (*w.n, 0))


def site(K, w, nw):
    """Terrace wall, ramp and generator yard along the SE face w, garden wall along the NW face nw. Positions from the
    City aerial of Sep 2026 and the 2020 LiDAR steps, look from sv_SEface and sv_NW (Jul 2026) [seen]."""
    P = w.p
    fieldstone(K, w, -2.0, 18.9, -1.1, 0.55, 6.4, 6.8)              # terrace edge; the lawn lies 1 m lower [lidar]
    with K.tinted((0.68, 0.65, 0.6)):
        w.box(K, "md", CREAM, 18.6, 18.9, -0.95, 0.55, 0.3, 6.35, back=True)
    for k in range(7):                                              # slatted dark rail on the return wall
        ak.rod(K, "hi", MULL, P(18.75, 0.4, 0.72 + k * 0.16), P(18.75, 6.6, 0.72 + k * 0.16), 0.035)
    for o in (0.4, 2.45, 4.5, 6.6):
        ak.rod(K, "hi", MULL, P(18.75, o, 0.5), P(18.75, o, 1.75), 0.04)
    with K.tinted(STONE[1]):                                        # ramp from the yard down to the drive
        K.face("md", CREAM, [P(30.4, 0.3, 0.15), P(31.6, 0.3, 0.15), P(31.6, 5.0, -0.8), P(30.4, 5.0, -0.8)], (0, 0, 1))
        K.face("md", CREAM, [P(30.4, 0.3, 0.15), P(30.4, 5.0, -0.8), P(30.4, 5.0, -1.0), P(30.4, 0.3, -1.0)], (-w.t[0], -w.t[1], 0))
    ak.rod(K, "hi", MULL, P(30.5, 0.4, 1.05), P(30.5, 4.9, 0.15), 0.03)
    for o in (0.4, 2.6, 4.9):
        ak.rod(K, "hi", MULL, P(30.5, o, -0.8), P(30.5, o, 1.05 - 0.2 * (o - 0.4)), 0.03)
    fieldstone(K, w, 31.7, 41.6, -0.95, 0.15, 4.9, 5.2)             # yard edge
    w.box(K, "md", MULL, 33.0, 37.6, 0.05, 0.9, 1.7, 3.4, back=True)         # generator, black base and tan housing
    with K.tinted((1.0, 1.0, 0.92)):
        w.box(K, "md", CREAM, 32.9, 37.7, 0.9, 2.5, 1.65, 3.45, back=True)
    corners = [(31.8, 0.3), (31.8, 5.05), (41.5, 5.05), (41.5, 0.3)]
    for (a, oa), (b, ob) in zip(corners, corners[1:]):              # chain-link yard fence: posts and top rail
        for k in range(3):
            u, o = a + (b - a) * k / 3, oa + (ob - oa) * k / 3
            ak.rod(K, "hi", "cf_mullion_silver", P(u, o, 0), P(u, o, 2.2), 0.03)
        ak.rod(K, "hi", "cf_mullion_silver", P(a, oa, 2.18), P(b, ob, 2.18), 0.025)
    fieldstone(K, nw, 17.0, 42.3, -0.75, 0.05, 8.4, 8.8)


def roof(K, nw):
    """Gravel roof, white coping, raised joint strips, vents and hatch, all from the City aerial of Sep 2026 [sat].
    p runs along the NW edge from the N corner, q away from it."""
    ak.parapet(K, UP, ZR, PAR, CREAM, WHITE, ROOF, t=0.6)
    for p0, p1, q0, q1, h in ((11.8, 12.15, 0.6, 51.5, 0.12), (11.8, 12.15, 59.2, 70.2, 0.12),      # two long strips, broken by the penthouse
                              (29.3, 29.65, 0.6, 51.5, 0.12), (29.3, 29.65, 59.2, 70.2, 0.12),
                              (12.15, 29.3, 11.0, 11.35, 0.1), (0.6, 11.8, 38.8, 39.15, 0.1),        # cross strips
                              (12.15, 29.3, 38.8, 39.15, 0.1), (29.65, 41.7, 38.8, 39.15, 0.1)):
        nw.box(K, "lo", WHITE, p0, p1, ZR, ZR + h, -q1, -q0, back=True)
    ak.prism(K, PH, ZR, ZP, CREAM, ROOF)                            # cream walls [seen] ref1
    ak.prism(K, mk.rect(-27.6, 4.6, 2.7, 1.2, 29.4), ZR, ZR + 0.7, WHITE, WHITE, tag="hi")
    for x, y in ((-30.0, 9.0), (-8.9, 21.6), (-18.9, -1.8), (-3.5, 5.7), (-24.1, -5.5), (-12.0, -17.9), (9.4, -7.9), (19.8, -23.9),
                 (25.7, -29.0), (-6.5, -33.3), (15.1, -33.3)):
        ak.rod(K, "hi", MULL, (x, y, ZR), (x, y, ZR + 0.7), 0.1)


def storefront(K, w, u, width, top):
    """Main SW entrance (look [inferred]): hole `width` wide at u in the dark ground storey."""
    a, b = u - width / 2, u + width / 2
    ground(K, w, (a, b, top))
    ak.entrance(K, w, a, b, z=0.0, doors=2, leaf=0.95, head=2.4, top=top, recess=0.3, glass="cf_glass_clear",
                frame="cf_mullion_silver", wall=BRICK, stone=STONE)


def link_face(K, w, u, wide):
    """Link outer face: brass double door, dark fixed glass above, brick-tile piers, thin flat canopy,
    low black-framed glazing beside [seen sv 2026-07 sv_N]."""
    a, b = u - 1.2, u + 1.2
    for p0, p1 in ((a - 2.5, a), (b, b + 2.5)):                      # tile piers 2.5 m wide
        w.quad(K, "lo", BRICK, max(p0, 0), min(p1, w.L), 0, LINK_H)
    ak.curtain(K, w, 0, 2.6, GLASS, MULL, u0=0, u1=max(a - 2.5, 0), mullion=1.8)
    ak.curtain(K, w, 0, 2.6, GLASS, MULL, u0=min(b + 2.5, w.L), u1=w.L, mullion=1.8)
    for u0, u1 in ((0, max(a - 2.5, 0)), (min(b + 2.5, w.L), w.L)):
        if u1 > u0:
            w.quad(K, "lo", BRICK, u0, u1, 2.6, LINK_H)
    w.quad(K, "lo", BRICK, a, b, 3.0, LINK_H)
    ak.entrance(K, w, a, b, z=0.0, doors=2, leaf=0.95, head=2.4, top=3.0, recess=0.3, glass="cf_glass_clear",
                frame=BRASS, wall=BRICK, stone=STONE, transom=(0.25, 0.25, 0.3),
                canopy=dict(out=1.2, z=3.3, thick=0.12, u=(a - 0.6, b + 0.6), mat=CREAM))


def link_side(K, w):
    """SE side of the link: two glass door sets flanking a wood-slat screen [seen sv 2026-07 sv_link_E]."""
    L = w.L
    d0, d1 = 0.35, L - 0.35 - 1.2
    for d in (d0, d1):
        ak.curtain(K, w, 3.0, LINK_H, GLASS, MULL, u0=d, u1=d + 1.2, mullion=1.8)
    w.quad(K, "lo", BRICK, 0, d0, 0, LINK_H)
    w.quad(K, "lo", BRICK, d1 + 1.2, L, 0, LINK_H)
    with K.tinted((0.6, 0.4, 0.2)):                                     # wood slats (tinted cream) between the doors
        w.quad(K, "lo", CREAM, d0 + 1.2, d1, 0, LINK_H)
    for d in (d0, d1):
        ak.entrance(K, w, d, d + 1.2, z=0.0, doors=1, leaf=0.9, head=2.4, top=3.0, recess=0.3,
                    glass="cf_glass_clear", frame=MULL, wall=BRICK, stone=STONE)


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.95, 0.97, 0.9)         # grey-beige precast [seen sv 2026-07 sv_SEface, sunlit (180, 180, 150)]
    K.tint[ROOF] = (0.9, 0.96, 0.99)          # neutral grey gravel [sat Sep 2026]
    K.tint[BRICK] = (0.5, 0.56, 0.6)          # dark grey-brown brick, half as bright as the precast in the same shade [seen sv_sw]
    # ground floor: dark brick recess on the F01 outline [plan][seen sv sv_link_E, sv_SEface]
    for w in ak.walls(G):
        if w.L < 0.8:
            w.quad(K, "lo", BRICK, 0, w.L, 0, Z1)
        elif w.a == SW_G.a:
            storefront(K, w, SW_U, 3.2, 3.9)           # main entrance, look [inferred] (trees block sv_SW)
        elif w.a == SE_G.a:
            # two door pairs with light frames and a glazed panel between, across the whole recess [seen sv sv_SEface]
            c0, c1 = w.L / 2 - 0.45, w.L / 2 + 0.45
            ground(K, w, (0.05, w.L - 0.05, 3.0))
            ak.curtain(K, w, 0, 3.0, GLASS, "cf_mullion_silver", u0=c0, u1=c1, mullion=0.9, transoms=[2.4])
            for u0, u1 in ((0.05, c0), (c1, w.L - 0.05)):
                ak.entrance(K, w, u0, u1, z=0.0, doors=2, leaf=0.85, head=2.4, top=3.0, recess=0, glass="cf_glass_clear",
                            frame="cf_mullion_silver", wall=BRICK, stone=STONE)
        elif w.a == SV_G.a:
            # loading door and, at the right end of the bay, dark service doors [seen sv sv_SEface] +-1 m
            ground(K, w, (9.0, 10.9, 2.5))
            with K.tinted((0.3, 0.28, 0.25)):
                w.box(K, "md", CREAM, 4.8, 7.4, 0.02, 3.0, 0, 0.05)
            ak.entrance(K, w, 9.0, 10.9, z=0.0, doors=2, leaf=0.85, head=2.4, top=2.5, recess=0.3,
                        glass=MULL, frame=MULL, wall=BRICK, stone=STONE)
        elif w.a == JOG.a:
            # cream return wall beside the link with a dark double door [seen sv 2026-07 EDT sv_sw]
            w.quad(K, "lo", CREAM, 0, 0.1, 0, Z1)
            w.quad(K, "lo", CREAM, w.L - 0.2, w.L, 0, Z1)
            w.quad(K, "lo", CREAM, 0.1, w.L - 0.2, 2.9, Z1)
            ak.entrance(K, w, 0.1, w.L - 0.2, z=0.0, doors=2, leaf=0.98, head=2.8, top=2.9, recess=0.15,
                        glass=GLASS, frame=MULL, wall=CREAM, stone=STONE)
        else:
            ground(K, w)
    with K.tinted((0.45, 0.47, 0.52)):                              # louvre in the brick north of the link [seen sv sv_N]
        N_G.box(K, "md", "cf_mullion_silver", 1.1, 2.2, 0.35, 2.5, 0, 0.05)
    # upper box
    K.poly("lo", BRICK, UP, Z1, up=False)
    for w in UW:
        upper(K, w)
        if side(w) == "SW":                                         # coping steps out 0.3 m over the slot bay [sat Sep 2026]
            w.box(K, "md", WHITE, 11.7, 20.5, TOP - 0.6, TOP + 0.02, 0.0, 0.3)
    roof(K, next(w for w in UW if side(w) == "NW"))
    site(K, next(w for w in UW if side(w) == "SE"), next(w for w in UW if side(w) == "NW"))
    # half of the ground-floor link to the Education Tower on the NE face; entrance on its outer face
    lw = ak.walls(LINK)
    link_side(K, lw[0])
    lw[2].quad(K, "lo", BRICK, 0, lw[2].L, 0, LINK_H)
    link_face(K, lw[1], LU, 3.0)
    K.poly("lo", ROOF, LINK, LINK_H)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Education Classroom Block", storeys=3,
                  notes="LiDAR roof 13.4 / penthouse 16.4 above z0; F04 penthouse; tray panels of 1.4 m between 1.6 m piers; "
                        "ground floor recess from F01; entrances: SW main (OSM door), NE link (OSM door, brass) + 2 on its SE side, NE door beside the link, SE recess (2 pairs), SE service doors")


if __name__ == "__main__":
    main()
