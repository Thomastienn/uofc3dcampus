"""LSIH exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Life Sciences Innovation Hub (former Shell Technology Centre Calgary), University Research Park.
Walls: UCalgary photos of Nov 2018 (newest that show them) and floor plans; roofs: City aerial of Sep 2026; heights: LiDAR
2020 and both photos. Marks ([seen] / [aerial] / [lidar] / [plan] / [inferred]) and details in refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/LSIH/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: LSIH.blend, LSIH.glb (hi), LSIH_md.glb, LSIH_lo.glb, meta.json, renders/.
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
REFS = 0                         # no free-licence photo exists (refs/SOURCES.md)
CAMERAS = {}  # filled below once the entrance wall exists
# uc_*: UCalgary news photos of Nov 2018, camera solved from the building corners (residual < 10 px of 1140).
# sv_ne*, sv_e*: Street View panos of Jul 2026 that Google no longer serves (no photo on disk).
VIEWS = {
    "uc_2634b": ak.sv_cam(61.3, 59.2, 1.1, 228.0, 4.57, 55.5, (1140, 761)),
    "uc_2645": ak.sv_cam(0.5, 78.7, 0.5, 178.6, 5.66, 64.6, (1140, 761)),
    "sv_ne_z": ak.sv_cam(72.6, 69.3, 1.2, 232, 3, 30, (1880, 785)),
    "sv_ne": ak.sv_cam(72.6, 69.3, 1.2, 225, 3, 75, (1880, 785)),
    "sv_e_265": ak.sv_cam(72.1, 0.4, 0.6, 265, 5, 60, (1880, 785)),
    "sv_N_h175": ak.sv_cam(-5, 149, 1.2, 175, 5, 25, (1280, 577)),   # Oct 2025 TMC path pano, trees in front
    "vo_dock": (((45.0, -75.0, 16.0), (17.0, -30.0, 3.0), 28.0), (1024, 640)),
    "vo_top": (((0.0, -3.0, 700.0), (0.0, -2.999, 0.0), 180.0), (768, 768)),
}
BRICK, GLASS, FRAME = "cf_brick_red", "cf_glass_clear", "cf_mullion_black"
ROOF, PALE, SCREEN, MECH = "cf_roof_grey", "cf_roof_white", "cf_ribbed_dark", "cf_rooftop_mech"
LO_MERGE = {FRAME: GLASS, PALE: ROOF, SCREEN: GLASS, MECH: ROOF}

# -------------------------------------------------------------------- BUILD ----
# z = 0 = floor 01 = LiDAR datum + 1.0 m (ground +0.5..+1.2 around the walls).
FLOORS = (0.0, 4.6, 9.2)          # floor-to-floor 4.6 m: decks 4.5 / 9.2 / 13.9 [lidar]
SILL, PANE, HEAD = 0.9, 1.35, 2.7  # ribbon per storey: black panel, then glass [seen uc_2645, uc_2634b, measured]
PLINTH = -0.6                     # walls start below z = 0 (ground falls to the S) [lidar]
PT = 0.3                          # parapet thickness
DECK3, BAR_TOP = 14.2, 15.4       # bar roof [lidar]; coping measured on uc_2645 (15.6) and uc_2634b (15.5)
PH, PH_TOP = 17.3, 17.7           # penthouse roof [lidar] and its lip
RACK0, RACK1 = 18.2, 19.5         # ribbed screen of the plant rack, open below [seen uc_2634b; shadow, aerial Sep 2026]

# Massing partition of OSM way/33531167 (CCW; shared edges reuse the same vertices). Bar and E block
# from the F03 plan trace snapped to OSM and LiDAR; N wing / W lobe = F02 minus the bar.
BAR = [(-23.9, 2.1), (-23.3, 1.0), (9.1, -10.2), (11.8, -13.35), (18.8, -9.7), (21.3, -9.8), (23.0, -12.6),
       (24.3, -12.6), (24.3, -23.4), (29.3, -23.7), (41.3, -23.6), (41.5, -11.4), (40.0, -9.6), (40.0, 0.16),
       (38.4, 0.2), (38.4, 4.6), (36.6, 7.1), (32.2, 8.7), (31.6, 7.2), (29.4, 7.8), (31.1, 12.5),
       (-0.6, 24.1), (-6.0, 26.0), (-7.44, 27.35), (-6.54, 30.77), (-8.23, 32.91), (-14.71, 30.05),
       (-18.6, 26.9), (-27.4, 20.2), (-31.17, 18.28), (-28.94, 12.12), (-30.74, 4.67)]
N_WING = [(-0.6, 24.1), (0.6, 27.6), (4.4, 26.2), (7.5, 34.8), (1.0, 44.2), (-8.5, 44.3), (-8.6, 40.7),
          (-18.7, 40.5), (-18.6, 26.9), (-14.71, 30.05), (-8.23, 32.91), (-6.54, 30.77), (-7.44, 27.35),
          (-6.0, 26.0)]
W_LOBE = [(-27.4, 20.2), (-40.2, 20.2), (-40.2, 16.8), (-48.0, 17.0), (-47.2, 12.2), (-45.8, 7.8),
          (-42.9, 3.8), (-39.7, 1.1), (-35.1, -1.0), (-32.7, 5.4), (-30.74, 4.67), (-28.94, 12.12),
          (-31.17, 18.28)]
S_BLOCK = [(-33.4, -24.0), (-16.9, -29.6), (-15.1, -32.8), (-15.0, -36.4), (-10.8, -36.4), (12.4, -36.6),
           (12.4, -27.5), (24.24, -27.5), (24.3, -23.4), (24.3, -12.6), (23.0, -12.6), (21.3, -9.8),
           (18.8, -9.7), (11.8, -13.35), (9.1, -10.2), (-23.3, 1.0), (-23.9, 2.1)]
HIGHBAY = [(12.4, -36.6), (19.2, -36.8), (24.1, -36.9), (24.24, -27.5), (12.4, -27.5)]
YARD = [(12.4, -36.6), (12.6, -49.8), (19.2, -49.9), (19.2, -36.8)]  # open truck dock between walls [aerial, plan F01]
E_STRIP = [(40.0, -9.6), (41.5, -11.4), (46.8, -11.6), (47.3, 0.0), (40.0, 0.16)]
# name: ring, roof deck, parapet top, facade, roof material
PIECES = {
    "bar": (BAR, DECK3, BAR_TOP, "ribbon", ROOF),
    "n_wing": (N_WING, 9.2, 9.6, "ribbon", ROOF),
    "w_lobe": (W_LOBE, 9.2, 9.6, "ribbon", ROOF),
    "s_block": (S_BLOCK, 4.5, 5.1, "ribbon", PALE),
    "e_strip": (E_STRIP, 4.5, 5.1, "blank", ROOF),
    "highbay": (HIGHBAY, 9.9, 10.4, "blank", ROOF),
}
# Floor 01 windows that are not one ribbon: start vertex of the edge -> [(u0, u1)] [plan F01]. The lab block has a
# long window to the W, short ones to the S and blank walls elsewhere.
GROUND = {(-23.9, 2.1): [(2.2, 18.6)], (-33.4, -24.0): [], (-16.9, -29.6): [], (-15.1, -32.8): [],
          (-15.0, -36.4): [(0.6, 3.8)], (-10.8, -36.4): [(7.3, 9.1), (11.2, 13.0), (15.0, 16.9)],
          (12.4, -27.5): [], (24.24, -27.5): [], (19.2, -36.8): [], (24.3, -23.4): [], (29.3, -23.7): [], (41.3, -23.6): [(4.8, 11.8)],
          (-27.4, 20.2): [(2.6, 12.2)], (-40.2, 20.2): [], (-40.2, 16.8): []}
# Doors: start vertex -> (u0, u1, leaves, z of the opening top). Positions [plan F01]; look of the leaves [inferred].
DOORS = {(-10.8, -36.4): (3.35, 5.25, 2, 2.5), (29.3, -23.7): (3.6, 5.5, 2, 2.5), (19.2, -36.8): (1.3, 3.2, 2, 2.5),
         (-8.6, 40.7): (1.05, 2.45, 1, 2.65)}
# N wing (Shell Atrium): the upper floor hangs out over an open colonnade. Facade line E - NE - N, pier centres on
# each face (the corners have no pier: the bays turn them) and the glass wall of floor 01 [plan F01, F02; seen uc_*].
WING = [(4.4, 26.2), (7.5, 34.8), (1.0, 44.2), (-8.5, 44.3)]
PIERS, PW = ((0.43, 5.7), (3.2, 8.25), (3.4, 9.07)), 0.85
LOBBY = [(0.6, 27.6), (2.5, 33.9), (1.6, 35.2), (2.15, 36.6), (0.85, 38.5), (-0.8, 38.5), (-1.7, 39.8), (-8.5, 39.7),
         (-8.6, 40.7)]
RETURNS = {(0.6, 27.6), (-8.5, 44.3)}                   # short closed sides of the overhang
WHEAD, WSILL, FAS1, FAS0, CEIL = 7.0, 5.6, 5.15, 4.15, 3.2   # measured on uc_2634b and uc_2645, +-0.1
END_WALL = (-8.6, 40.7)                                 # N face W of the colonnade: brick with two windows
MAIN = ak.Wall(LOBBY[3], LOBBY[4])                      # vestibule doors, facing the NE bay
CAMERAS["ent_ne"] = ((MAIN.p(MAIN.L / 2 + 4, 17, 1.7), MAIN.p(MAIN.L / 2, 0, 3.4), 20.0), (1024, 640))

# Roof objects are measured on the City aerial of 16-18 Sep 2026 (0.0938 m/px, 1120 px, centred on the origin).


def aer(x, y, dx=1.1, dy=0.6):
    """Aerial pixel -> model frame; dx, dy take out the lean of a roof (checked against the LiDAR)."""
    return (x - 560) * 0.0938 - dx, (560 - y) * 0.0938 - dy


def exposed(name):
    """Facade intervals of one piece: [(wall, u0, u1, z_from)] where the neighbour is lower or absent.
    shortcut: neighbours found by collinear opposite edges (tol 0.15 m); fine for this hand partition."""
    ring, deck = PIECES[name][0], PIECES[name][1]
    out = []
    for w in ak.walls(ring):
        cover = []                                     # (u0, u1, neighbour deck)
        for other, (r2, d2, *_rest) in PIECES.items():
            if other == name:
                continue
            for f in ak.walls(r2):
                if f.t[0] * w.t[0] + f.t[1] * w.t[1] > -0.99:
                    continue
                us = []
                for p in (f.a, f.p(f.L, 0, 0)[:2]):
                    dx, dy = p[0] - w.a[0], p[1] - w.a[1]
                    if abs(dx * w.n[0] + dy * w.n[1]) > 0.15:
                        break
                    us.append(dx * w.t[0] + dy * w.t[1])
                else:
                    a, b = max(0.0, min(us)), min(w.L, max(us))
                    if b - a > 0.05:
                        cover.append((a, b, d2))
        cover.sort()
        u = 0.0
        for a, b, d2 in cover + [(w.L, w.L, None)]:
            if a - u > 0.05:
                out.append((w, u, a, PLINTH))
            if d2 is not None and d2 < deck and b - a > 0.05:
                out.append((w, a, b, d2))
            u = max(u, b)
    return out


def reflex(ring, i):
    """Is the corner at ring[i] reflex (interior angle > 180 on a CCW ring)?"""
    a, b, c = ring[i - 1], ring[i], ring[(i + 1) % len(ring)]
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0


def parapet_run(K, ring, w, u0, u1, deck, top):
    """Inner parapet face + coping along one exposed interval; stretched across reflex corners."""
    i = next(k for k, p in enumerate(ring) if math.dist(p, w.a) < 1e-6)
    e0 = PT if u0 < 0.01 and reflex(ring, i) else 0.0
    e1 = PT if u1 > w.L - 0.01 and reflex(ring, (i + 1) % len(ring)) else 0.0
    w.quad(K, "lo", BRICK, u0 - e0, u1 + e1, deck, top, o=-PT, facing=-1)
    w.box(K, "lo", FRAME, u0 - e0, u1 + e1, top - 0.08, top, -PT, 0.04)


def bay_path(bay, d, c=0.45):
    """Line of one bay at depth d behind the brick, ends cut back 45 deg at the piers. bay = [(wall, u0, u1)], one
    or two walls (a bay that turns a corner)."""
    (w, a, _), (v, _, b) = bay[0], bay[-1]
    pts = [w.p(a, -d - c, 0)[:2], w.p(a + c, -d, 0)[:2]]
    if len(bay) == 2:
        k = d / (1 + w.n[0] * v.n[0] + w.n[1] * v.n[1])
        pts.append((v.a[0] - k * (w.n[0] + v.n[0]), v.a[1] - k * (w.n[1] + v.n[1])))
    return pts + [v.p(b - c, -d, 0)[:2], v.p(b, -d - c, 0)[:2]]


def wing(K):
    """N wing colonnade: brick band on piers; in each bay a window over a ribbed balcony front that slopes back below
    [seen uc_2634b, uc_2645, 2018]; dark open ground floor with the glass wall of the lobby behind [plan F01]."""
    ws = [ak.Wall(a, b) for a, b in zip(WING, WING[1:])]
    h = PW / 2
    for w, us in zip(ws, PIERS):
        w.quad(K, "lo", BRICK, 0, w.L, WHEAD, 9.6)
        for u in us:
            w.box(K, "lo", BRICK, u - h, u + h, PLINTH, WHEAD, -PW, 0.0, back=True)
            w.box(K, "md", FRAME, u - h, u + h, CEIL, WHEAD, -1.7, -PW - 0.02)
    (e, ne, n), (pe, pn, pw) = ws, PIERS
    bays = [[(e, pe[0] + h, pe[1] - h)], [(e, pe[1] + h, e.L), (ne, 0, pn[0] - h)], [(ne, pn[0] + h, pn[1] - h)],
            [(ne, pn[1] + h, ne.L), (n, 0, pw[0] - h)], [(n, pw[0] + h, pw[1] - h)]]
    for bay in bays:
        glass, front, back = (bay_path(bay, d) for d in (0.55, 0.2, 1.2))
        for i in range(len(glass) - 1):
            def strip(mat, lo, z0, hi, z1):
                w = ak.Wall(front[i], front[i + 1])
                K.face("lo", mat, [(*lo[i], z0), (*lo[i + 1], z0), (*hi[i + 1], z1), (*hi[i], z1)], (*w.n, 0))
            strip(GLASS, glass, WSILL, glass, WHEAD)
            strip(FRAME, front, FAS1, glass, WSILL)
            strip(SCREEN, front, FAS0, front, FAS1)
            strip(FRAME, back, CEIL, front, FAS0)
            g = ak.Wall(glass[i], glass[i + 1])
            m = max(1, round(g.L / 1.25))
            for k in range(m + 1 if i == len(glass) - 2 else m):
                g.box(K, "hi", FRAME, max(0, k * g.L / m - 0.04), min(g.L, k * g.L / m + 0.04), WSILL, WHEAD, 0, 0.06)
            g.box(K, "hi", FRAME, 0, g.L, WHEAD - 0.1, WHEAD, 0, 0.07)
        outer = [bay[0][0].p(bay[0][1], 0, 0)[:2]] + ([bay[1][0].a] if len(bay) == 2 else []) \
            + [bay[-1][0].p(bay[-1][2], 0, 0)[:2]]
        K.poly("md", FRAME, outer + glass[::-1], WHEAD, up=False)
    inset = bay_path([(e, 0, e.L), (ne, 0, ne.L)], 1.2, 0)[1:3] + bay_path([(ne, 0, ne.L), (n, 0, n.L)], 1.2, 0)[2:4]
    K.poly("lo", FRAME, inset + LOBBY[::-1], CEIL, up=False)
    for a, b in zip(LOBBY, LOBBY[1:]):
        g = ak.Wall(a, b)
        if a == MAIN.a:
            ak.entrance(K, g, 0.0, g.L, z=0.0, doors=2, head=2.3, top=CEIL, recess=0.15, glass=GLASS, frame=FRAME,
                        wall=FRAME, stone=ROOF)
        else:
            ak.curtain(K, g, PLINTH, CEIL, GLASS, FRAME, mullion=1.7, transoms=[2.3])


def wing_return(K, w, z1):
    w.quad(K, "lo", BRICK, 0, w.L, CEIL, z1)
    w.box(K, "lo", BRICK, 0.0, 0.7, PLINTH, CEIL, -0.7, 0.0, back=True)


def ribbon_wall(K, w, u0, u1, z0, deck, top):
    """Brick with one dark strip per storey: panes over a black panel [seen uc_2645, uc_2634b]. Floor 01 follows
    GROUND and DOORS where the plan shows something else."""
    ops = [(u0 + 0.6, u1 - 0.6, f + SILL, f + HEAD) for f in FLOORS
           if f + SILL >= z0 + 0.3 and f + HEAD <= deck - 0.5] if u1 - u0 > 2.6 else []
    if z0 == PLINTH and w.a in GROUND:
        ops = [q for q in ops if q[2] > SILL] + [(a, b, SILL, HEAD) for a, b in GROUND[w.a]]
    if PIECES["highbay"][0].count(w.a) and deck == PIECES["highbay"][1]:
        ops = []                                       # blank walls [aerial: S wall]
    if w.a == END_WALL:                                # [seen uc_2645; the wall between the windows is behind a tree]
        ops = [(1.05, 2.45, FLOORS[1] + SILL, WHEAD), (5.75, 9.7, FLOORS[1] + SILL, WHEAD)]
    parts = [(u0, u1, z0, top)]
    if z0 == PLINTH and w.a in DOORS:                  # split the foot of the wall at the door, keep the ribbons whole
        a, b, _, head = door(K, w)
        parts = [(u0, a, z0, 3.6), (a, b, head, 3.6), (b, u1, z0, 3.6), (u0, u1, 3.6, top)]
    for p, q, lo, hi in parts:
        ak.punched(K, w, lo, hi, BRICK, [o for o in ops if p <= o[0] and o[1] <= q and lo <= o[2] < hi], GLASS, depth=0.2,
                   mullion=1.45, frame=FRAME, u0=p, u1=q, mtag="hi")
    for a, b, s, _ in ops:
        w.box(K, "md", FRAME, a, b, s, s + PANE - SILL, -0.2, -0.1)


def door(K, w):
    """Dark door at z = 0 with the plinth below it; returns its DOORS entry."""
    a, b, leaves, top = DOORS[w.a]
    ak.entrance(K, w, a, b, z=0.0, doors=leaves, leaf=0.85, head=2.2, top=top, recess=0.15, glass=GLASS, frame=FRAME,
                wall=FRAME, stone=ROOF)
    w.quad(K, "lo", BRICK, a, b, PLINTH, 0.0)
    return DOORS[w.a]


def yard(K):
    """Truck dock S of the high bay: open to the sky, walls 3 m high, gate at the S end [aerial, lidar, plan F01]."""
    for w in ak.walls(YARD)[:3]:
        gate = w.a == YARD[1]
        w.box(K, "lo", SCREEN if gate else BRICK, 0.3 if gate else 0, w.L - (0.3 if gate else 0), -1.4, 3.0,
              -0.1 if gate else -0.3, 0.0, back=True)


def penthouse(K):
    """Plant storey on the bar (ribbed dark walls, flat roof) with an open steel rack along it: ribbed screen on the
    NE side and the ends, beams across, three large fans [aerial Sep 2026, lidar, seen uc_2634b, uc_2645].
    The LiDAR of 2020 has a 22 m mass at the W end; the shadow of 2026 shows it is gone."""
    A = lambda x, y, dy=0.5: aer(x / 1.9444 + 230, y / 1.9444 + 200, 0.8, dy)  # px of the 1400 px crop used to measure
    ring = [A(*p) for p in ((57, 338), (110, 425), (200, 525), (525, 633), (603, 577), (1060, 692), (1025, 800),
                            (1060, 860), (1340, 650), (1290, 590), (1215, 558), (1130, 612), (305, 297), (225, 228))]
    for w in ak.walls(ring):
        w.quad(K, "lo", SCREEN, 0, w.L, DECK3, PH_TOP)
    ak.parapet(K, ring, PH, PH_TOP - PH, SCREEN, FRAME, ROOF, t=0.2)
    sw, se, ne, nw = (A(*p) for p in ((282, 445), (1093, 680), (1122, 616), (316, 324)))
    south = ak.Wall(sw, se)
    D = ak.Wall(se, ne).L
    for a, b in ((se, ne), (ne, nw), (nw, sw)):
        w = ak.Wall(a, b)
        w.box(K, "lo", SCREEN, 0, w.L, RACK0, RACK1, -0.12, 0.0, back=True)
    for o in (0.0, -1.7):                              # pipe rail along the open side
        south.box(K, "md", FRAME, 0.1, south.L - 0.1, RACK1 - 0.5, RACK1 - 0.3, o - 0.15, o, back=True)
    n = 15
    for k in range(n + 1):
        u = 0.2 + k * (south.L - 0.4) / n
        if not 19 < u < 26:                            # no beams over the fans
            south.box(K, "hi", FRAME, u - 0.07, u + 0.07, RACK1 - 0.3, RACK1 - 0.1, -D + 0.13, 0.0, back=True)
        for o in (-0.15, -D + 0.3):
            south.box(K, "hi", FRAME, u - 0.07, u + 0.07, PH, RACK1 - 0.5, o - 0.14, o, back=True)
        if k % 2 and not 18 < u < 27:                  # pumps and valve boxes under the beams
            south.box(K, "hi", MECH, u, u + 1.5, PH, PH + 0.9, -D + 0.7, -D + 1.9, back=True)
    fans = [aer(x / 1.9444 + 230, y / 1.9444 + 200, 1.2, 0.6) for x, y in ((715, 563), (768, 582), (815, 600))]
    ak.prism(K, mk.rect(*fans[1], 8.6, 2.5, -20), PH, 18.9, MECH, MECH, tag="md")
    for c in fans:                                     # rim ~2.4 m over the screen [Jul 2026 pano]
        ak.cylinder(K, c, 1.0, 18.9, 21.0, MECH, top=MECH, n=12, tag="md")
        K.poly("md", FRAME, ak.circle(c, 0.8, 12), 21.03)
    ak.prism(K, mk.rect(*A(315, 495), 3.6, 2.6, -20), PH, PH + 0.8, FRAME, FRAME, tag="hi")
    ak.cylinder(K, A(130, 355), 0.7, PH, PH + 1.3, MECH, top=MECH, n=8, tag="hi")
    ak.prism(K, mk.rect(*A(1180, 725), 0.6, 1.0, 0), PH, PH + 1.0, FRAME, FRAME, tag="hi")
    ak.prism(K, mk.rect(*A(303, 200, 0.2), 1.5, 1.2, 30), DECK3, DECK3 + 0.6, FRAME, FRAME, tag="hi")
    for p, q in (((632, 610), (988, 714)), ((620, 632), (978, 742)), ((690, 672), (892, 735)), ((716, 722), (878, 772))):
        (x0, y0), (x1, y1) = A(*p, 0.3), A(*q, 0.3)    # solar panels in four rows
        w = ak.Wall((x0, y0), (x1, y1))
        K.face("md", GLASS, [w.p(0, 0, DECK3 + 0.25), w.p(w.L, 0, DECK3 + 0.25), w.p(w.L, -1.15, DECK3 + 0.6),
                             w.p(0, -1.15, DECK3 + 0.6)], (0, 0, 1))
        w.quad(K, "hi", FRAME, 0, w.L, DECK3 + 0.35, DECK3 + 0.6, o=-1.16, facing=-1)


def roof_units(K):
    """Skylights, vents and units where the aerial of Sep 2026 shows them. (x, y) = px of the 1100 px crop."""
    A = lambda x, y: aer(x / 1.7188 + 200, y / 1.7188 + 500)
    z = 4.5
    for x, y, deg in ((285, 115, -20), (243, 293, -20), (213, 367, -20), (202, 507, -20), (455, 220, -20), (395, 388, -20),
                      (617, 398, -30), (515, 478, -30), (500, 520, -30), (503, 585, -30), (336, 556, -30), (617, 578, 0)):
        ak.skylight(K, mk.rect(*A(x, y), 1.5, 1.5, deg), z, 0.35, GLASS, FRAME, rise=0.5)
    for x, y in ((831, 321), (732, 390), (591, 490)):
        ak.prism(K, mk.rect(*A(x, y), 1.1, 2.0, 30), z, z + 0.5, FRAME, FRAME, tag="hi")
    for x, y, a, b, h, mat in ((432, 172, 0.7, 0.9, 1.0, FRAME), (563, 275, 1.0, 2.4, 1.0, MECH), (487, 330, 0.7, 1.4, 1.2, FRAME),
                               (360, 370, 0.7, 1.6, 1.2, FRAME), (518, 295, 1.1, 1.5, 0.5, MECH), (505, 405, 2.0, 0.8, 0.9, FRAME),
                               (338, 425, 2.0, 2.4, 1.3, MECH), (440, 700, 0.8, 0.8, 0.8, MECH), (537, 735, 1.2, 1.8, 1.1, MECH)):
        ak.prism(K, mk.rect(*A(x, y), a, b, -15), z, z + h, mat, mat, tag="hi")
    ak.prism(K, mk.rect(*A(118, 487), 3.6, 2.2, -20), z, 6.4, MECH, MECH, tag="md")
    ak.prism(K, mk.rect(*A(800, 625), 5.4, 3.4, 0), z, 6.6, MECH, MECH, tag="md")
    for x, y, a, b, h, mat in ((1000, 422, 3.0, 2.0, 1.6, MECH), (1043, 505, 2.0, 1.6, 1.9, MECH), (925, 530, 1.7, 3.6, 1.2, FRAME),
                               (981, 530, 1.7, 3.6, 1.2, FRAME), (925, 375, 0.8, 1.2, 1.0, MECH)):  # E well of the lab block
        ak.prism(K, mk.rect(*A(x, y), a, b, 0), z, z + h, mat, mat, tag="hi")
    B = lambda x, y: aer(x * 1.09375, y * 1.09375, 2.0, 0.2)
    for x, y, a, b, h, mat, z in ((786, 629, 0.9, 1.7, 0.7, MECH, DECK3), (796, 629, 0.9, 1.7, 0.7, MECH, DECK3),
                                  (786, 647, 0.9, 1.7, 0.7, MECH, DECK3), (796, 647, 0.9, 1.7, 0.7, MECH, DECK3),
                                  (873, 585, 1.1, 3.8, 1.0, MECH, DECK3), (826, 706, 2.4, 2.4, 1.0, FRAME, DECK3),
                                  (913, 646, 0.7, 0.7, 0.9, MECH, DECK3), (828, 592, 0.7, 0.9, 0.9, MECH, DECK3),
                                  (965, 513, 2.6, 1.4, 0.9, MECH, 4.5), (974, 577, 1.0, 1.8, 0.8, MECH, 4.5)):
        ak.prism(K, mk.rect(*B(x, y), a, b, 0), z, z + h, mat, mat, tag="hi")
    ak.prism(K, mk.rect(*B(455, 197), 1.6, 3.2, 38), 9.2, 10.3, MECH, MECH, tag="hi")


def pergola(K):
    """Free-standing slatted shade on the W patio [aerial Sep 2026]; height 2.8 m [inferred]."""
    a, b, c, d = (aer(x * 1.09375, y * 1.09375, 0.8, 0.5) for x, y in ((14, 420), (62, 515), (82, 490), (32, 402)))
    w = ak.Wall(a, b)
    W = math.dist(b, c)
    for o in (-0.1, -W / 2, -W + 0.2):
        w.box(K, "md", FRAME, 0, w.L, 2.5, 2.65, o - 0.1, o, back=True)
    n = round(w.L / 0.42)
    for k in range(n):
        u = 0.05 + k * w.L / n
        w.box(K, "hi", FRAME, u, u + 0.16, 2.65, 2.8, -W, 0.0, back=True)
    for u in (0.05, w.L / 2, w.L - 0.2):
        for o in (-0.1, -W + 0.2):
            w.box(K, "md", FRAME, u, u + 0.12, PLINTH, 2.5, o - 0.1, o, back=True)


def roofs(K, name, ring, deck, roof):
    if name != "s_block":
        return K.poly("lo", roof, ring, deck)
    on = lambda i, x: (x, ring[i][1] + (x - ring[i][0]) * (ring[i + 1][1] - ring[i][1]) / (ring[i + 1][0] - ring[i][0]))
    p, q = on(0, -23.4), on(-3, -14.5)                 # the W strip has the plain membrane, the rest is pale and mottled
    K.poly("lo", ROOF, [ring[0], p, q, *ring[-2:]], deck)
    K.poly("lo", roof, [p, *ring[1:-2], q], deck)
    ak.Wall(p, q).box(K, "hi", FRAME, 0.4, math.dist(p, q) - 0.4, deck, deck + 0.12, -0.1, 0.1, back=True)


def build():
    K = ak.Kit()
    K.tint[BRICK] = (0.85, 0.78, 0.77)                # muted red-brown brick [seen uc_2638]
    K.tint[GLASS] = (0.62, 0.64, 0.66)                # panes read dark grey [seen]
    K.tint[ROOF] = (1.0, 0.98, 0.92)                  # warm light grey (179, 173, 159) [aerial Sep 2026]
    K.tint[PALE] = (0.72, 0.7, 0.645)                 # a little lighter, (191, 186, 172) [aerial Sep 2026]
    for name, (ring, deck, top, kind, roof) in PIECES.items():
        roofs(K, name, ring, deck, roof)
        for w, u0, u1, z0 in exposed(name):
            if name == "n_wing" and w.a in RETURNS:
                wing_return(K, w, top)
            elif (kind == "ribbon" and w.a not in WING[:3]) or (z0 == PLINTH and w.a in DOORS):
                ribbon_wall(K, w, u0, u1, z0, deck, top)
            elif kind == "blank":
                dock = w.a == YARD[0]
                w.quad(K, "lo", BRICK, u0, u1, -1.4 if dock else z0, top)
                if dock:                               # overhead door behind the truck [plan F01]
                    w.box(K, "md", SCREEN, 2.4, 6.4, 0.1, 3.8, 0.0, 0.06)
            parapet_run(K, ring, w, u0, u1, deck, top)
    wing(K)
    yard(K)
    penthouse(K)
    roof_units(K)
    pergola(K)
    VIEWS["vo_sw"] = (ak.overview(K, 215, 32), (1024, 700))
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, 40, 30), (640, 480)), **CAMERAS}
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Life Sciences Innovation Hub", storeys=3,
                  notes="former Shell Technology Centre Calgary; heights from NRCan HRDEM LiDAR")


if __name__ == "__main__":
    main()
