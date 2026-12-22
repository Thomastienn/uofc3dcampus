"""ENE (Engineering Block E, 1964) on archkit (models/_tools/REMODEL.md). Run inside Blender:
    import runpy; meta = runpy.run_path("/abs/models/ENE/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).

OSM way/270493221 only: data/ENE.json has no plan geometry and no layout placement. Four parts
(sources, dates and measures in refpack/REFS.md):
  north wing  y > -14.9: windowless sawtooth of smooth grey-beige panels [seen ref1 2017, sat], roof 9.7
              [lidar], 3.6 m under END's roof
  south part  y -14.9..-55.2, reclad in white: 3 window rows over z 0 between white piers every 3.28 m,
              a dark fin at each window, S end blank [seen sv Jul 2026 (E), sat (W)]; roof 13.3 [lidar].
              Below z 0 the W face keeps the beige base with small windows [seen ref1 2017]
  corner block  cream panels on the NE corner of the south part, 1.3 m proud, top 15.0 [seen sv; lidar]
  upper box   plain white, faint staggered joints [seen sv Jul 2026], x -3.6..17.4, y -39.2..S wall: roof 19.1,
              rim 20.1 [lidar]. It runs down to the ground S of y -55.2, where the south part stops: OSM's two
              S corners are open ground [sat; lidar]
The cream "SCHULICH" end wall with the loading door seen from the W parking lot is ENF's W end,
not ENE (KartaView 105702079/81, renders/view_only/ctx_*).
NRCan HRDEM 2020 DSM: flat 1125.24 m asl over 797 m2 = 9.7 above z 0 (viewer base 1115.5) [lidar]

Entrances (OSM nodes via models/_tools/osm_doors.py; node ids not kept in data/osm_paths.json;
positions [seen] in OSM, look [inferred]: no eye-level ref shows them):
  main    (-5.9, 3.1) wheelchair=yes, in the sawtooth notch on the W face, W lane grade -2.1
  north   (-5.8, 37.0) entrance=yes, 1.0 m edge in the N sawtooth notch, grade -2.9
  service (-7.5, -53.2) entrance=service, S part W face on the W lot, grade -5.5 (lowest ground)
Not ENE's: (15.7, -11.6) level 1 = ENG link; (15.5, -1.0) level 0 = ENG side; (-19, 47) and the
staircase / service nodes at y < -68 stand in the yard.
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
REFS = 1                         # committable reference photos in refs/
PRE, WHT, GLS, ROOF, COP, MUL = ("cf_precast_cream", "cf_trim_white", "cf_glass_clear", "cf_roof_white",
                                 "cf_trim_dark", "cf_mullion_silver")
LO_MERGE = {ROOF: WHT, COP: GLS, MUL: WHT}   # lo tier: at most 3 materials

# Heights: NRCan HRDEM 2020 DSM [lidar], above z 0 (= 1115.5 m asl, viewer base).
N_ROOF = 9.7                     # DSM flat 1125.24 m asl over 797 m2
S_ROOF = 13.3                    # south part, DSM flat 1128.84 m asl over 441 m2
BOX_TOP = 19.1                   # upper box, DSM flat 1134.64 m asl over 228 m2
BOX_RIM = 1.0                    # its parapet, DSM 20.1 along the edges
BLOCK_TOP = 15.0                 # NE corner block, DSM
PARA = 0.6
GREIGE = (0.90, 0.91, 0.90)      # north wing panels and the W base, a greyer beige than the corner block
PALE = (0.78, 0.80, 0.80)        # south part and box roofs [sat]; the north wing has tan gravel, drawn in the panel colour
GLASS = (0.98, 0.97, 0.92)      # grey-green, less blue than the library glass [seen sv]
FIN = (0.5, 0.5, 0.54)
CUT = -14.9                      # N edge of the south part (Esri roof step, ENG link lands on it)
S_END = -55.2                    # S end of the south part; only the upper box goes on to ENF [sat; lidar]
PITCH, PIER0 = 3.28, -51.3       # white piers: spacing, southernmost one [seen sv lawn; sat scallops]

SRC = [tuple(p) for p in O["osm_footprint"][:-1]]
i = SRC.index((4.23, -14.86))
# OSM nodes shared with ENG (its link and W edge), moved 8-12 cm into ENE to keep >= 5 cm off ENG's glb
MOVE = {(8.86, -11.51): (8.78, -11.43), (4.23, -12.59): (4.23, -12.51)}
NORTH_RING = [MOVE.get(p, p) for p in SRC[:i + 1]]      # (-7.74, -14.93) .. (4.23, -14.86), closed along CUT
SOUTH_RING = [SRC[0], (-7.56, S_END), (19.33, S_END)] + [(x, y - 0.12) for x, y in SRC[i:i + 3]][::-1]   # N edge E of x 4.2 under the ENG link


def ys(x):                       # y of the S wall (-7.73, -58.84)..(19.35, -58.47), 0.35 m inside it
    return -58.84 + (x + 7.73) * 0.37 / 27.08 + 0.35


BOX_RING = [(-3.6, ys(-3.6)), (17.4, ys(17.4)), (17.4, -39.2), (-3.6, -39.2)]
BLOCK_RING = [(18.0, -20.8), (20.7, -20.8), (20.7, -14.8), (18.0, -14.8)]
NW, SW = ak.walls(mk.ring(NORTH_RING)), ak.walls(mk.ring(SOUTH_RING))


def at(ws, x, y):
    return next(w for w in ws if abs(w.a[0] - x) < 0.05 and abs(w.a[1] - y) < 0.05)


def u_at(w, y):
    return (y - w.a[1]) / w.t[1]


# Entrance holes: wall -> (u0, u1, floor z, top above floor). Look [inferred].
MAIN, NORTH, WEST = at(NW, -5.86, 3.06), at(NW, -5.8, 37.05), at(SW, -7.74, -14.93)
EAST = at(SW, 19.33, S_END)
SERVICE = u_at(WEST, -52.1)
HOLES = {id(MAIN): (0.14, 1.24, -2.08, 2.5), id(NORTH): (0.1, 0.9, -2.88, 2.5),
         id(WEST): (SERVICE, SERVICE + 2.1, -5.48, 3.0)}

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1: KartaView 105702077 (768 x 576) from the W parking lot, fitted to ENF's W end and ENE's S part
# corners within 10 px (roll left out); the N wing's S end then falls on the smooth blank wall at its left edge.
CAMERAS = {"ref1_kv_sw": ak.sv_cam(-102.2, -4.1, -3.3, 113.7, 9.5, 35.4, (768, 576)),
           "ent_main": ((MAIN.p(1.2, 7.0, -0.4), MAIN.p(0.7, 0, -1.0), 24.0), (1024, 640)),
           "ent_north": ((NORTH.p(1.0, 7.0, -1.2), NORTH.p(0.5, 0, -2.0), 24.0), (1024, 640)),
           "ent_service": ((WEST.p(SERVICE + 1.8, 9.0, -3.8), WEST.p(SERVICE + 1.1, 0, -4.2), 24.0), (1024, 640))}
VIEWS = {"vo_top": (((5.0, -8.5, 1000.0), (5.0, -8.49, 0.0), 720.0), (300, 676)),   # Esri roof cmp (x -20..30, y -65..48)
         # Street View photospheres, Jul 2026 (refs/view_only/SHOTS.md); eye heights fitted to the pier tops
         "sv_yard_sw": ak.sv_cam(36.1, -6.85, 2.3, 225, 0, 80, (960, 433)),
         "sv_yard_w": ak.sv_cam(36.1, -6.85, 2.3, 270, 0, 80, (960, 433)),
         "sv_lawn_w": ak.sv_cam(49.1, -25.4, 0.0, 270, 0, 80, (960, 433)),
         "close_e": (((34.0, -30.0, 5.0), (19.0, -24.5, 6.0), 24.0), (1024, 768)),
         "close_sw": (((-26.0, -70.0, 8.0), (-5.0, -52.0, 5.0), 24.0), (1024, 768)),
         "ne": (((75.0, 25.0, 55.0), (6.0, -33.0, 5.0), 35.0), (1024, 768))}


def on_cut(w):
    return abs(w.a[1] - CUT) < 0.1 and abs(w.t[1]) < 0.01


def grade(w):
    """Lowest DTM grade 1.5 m outside north wing wall w [lidar, z from 1115.5 asl]; walls reach it (buried below it is fine)."""
    x, y = w.p(w.L / 2, 0, 0)[:2]
    return -4.5 if x > 4 else (-2.9 if y > 30 else -2.1)    # E courtyard, NW end, W lane


W_GRADE, E_GRADE = -5.5, -1.8                    # south part: W lot, E lane


def door(K, w):
    """The entrance in HOLES[w] -> (u0, u1, z, top)."""
    a, b, z, h = HOLES[id(w)]
    two = b - a > 1.8
    ak.entrance(K, w, a, b, z=z, doors=2 if two else 1, leaf=0.95 if two else b - a - 0.2, head=z + h, top=z + h, recess=0.15,
                glass=COP if w is WEST else GLS, frame=MUL, wall=PRE, stone=PRE)
    return a, b, z, z + h


def panels(K, w, z0, z1, us, zs):
    """Hairline joints of large smooth panels, 2 cm dark lines just off the wall."""
    with K.tinted((0.8, 0.8, 0.8)):
        for u in us:
            w.quad(K, "hi", PRE, u - 0.015, u + 0.015, z0, z1, o=0.012)
        for z in zs:
            w.quad(K, "hi", PRE, 0, w.L, z - 0.015, z + 0.015, o=0.016)


def blank(K, w):
    """North wing wall: windowless smooth panels about 2.6 x 2.4 m."""
    g, zt = grade(w), N_ROOF + PARA
    if id(w) in HOLES:
        a, b, z, top = door(K, w)
        for q in ((0, a, g, zt), (b, w.L, g, zt), (a, b, top, zt)):
            w.quad(K, "lo", PRE, *q)
        return
    w.quad(K, "lo", PRE, 0, w.L, g, zt)
    if w.a[0] < 4 or w.p(w.L, 0, 0)[0] < 4:      # the E side stands against ENG
        n = max(1, round(w.L / 2.6))
        panels(K, w, g, zt - 0.1, [w.L * k / n for k in range(1, n)], [zt - 2.2 - 2.4 * k for k in range(5) if zt - 2.2 - 2.4 * k > g])


def white(K, w, ys, z0):
    """South part, E or W face: one window per bay (centres ys, S to N) with a small opening pane, on
    alternating sides, and a storey-high dark fin beside it; a white pier on each bay line."""
    zt = S_ROOF + PARA
    south = -w.t[1]                              # +1 when u runs south
    cs = [u_at(w, y) for y in ys]
    rows = [(0.95 + k * S_ROOF / 3, 2.4 + k * S_ROOF / 3) for k in range(3)]
    ak.punched(K, w, z0, zt, WHT, [(c - 1.2, c + 1.2, a, b) for c in cs for a, b in rows], GLS, depth=0.2,
               u1=u_at(w, -20.7) if w is EAST else w.L)   # the corner block hides the rest of the E face
    for i, c in enumerate(cs):
        for k, (a, b) in enumerate(rows):
            d = south if (i + k) % 2 == 0 else -south       # side of the pane
            e, m = c + 1.2 * d, c + 0.62 * d                # window end, pane post
            lo, hi = min(e, m), max(e, m)
            for q in ((lo, hi, a, a + 0.07), (lo, hi, b - 0.07, b), (lo, lo + 0.07, a + 0.07, b - 0.07),
                      (hi - 0.07, hi, a + 0.07, b - 0.07)):
                w.quad(K, "hi", WHT, *q, o=-0.17)
            f = c + 0.45 * d
            with K.tinted(FIN):
                w.box(K, "lo", MUL, f - 0.07, f + 0.07, max(a - 1.25, z0 + 0.05), b + 1.7, 0.01, 0.3)
    for y in [ys[0] - PITCH / 2] + [y + PITCH / 2 for y in ys]:
        u = u_at(w, y)
        w.box(K, "lo", WHT, u - 0.25, u + 0.25, z0, zt - 0.05, 0, 0.4)
        w.box(K, "lo", WHT, u - 0.25, u + 0.25, zt - 0.05, zt + 0.3, -0.35, 0.4, back=True)     # its cap laps over the parapet


def base(K, w, ys):
    """W face below z 0: beige base, one small window per bay, a ledge under the white wall [seen ref1 2017]."""
    a, b, _, top = door(K, w)
    cs = sorted(u_at(w, y) for y in ys)
    ends = [0, *((c + d) / 2 for c, d in zip(cs, cs[1:])), a]
    for c, u0, u1 in zip(cs, ends, ends[1:]):    # bay by bay: the lo tier fills one call's row with a single glass strip
        ak.punched(K, w, W_GRADE, 0, PRE, [(c - 0.5, c + 0.5, -1.55, -0.7)], GLS, u0=u0, u1=u1)
    w.quad(K, "lo", PRE, b, w.L, W_GRADE, 0)
    w.quad(K, "lo", PRE, a, b, top, 0)
    ak.band(K, w, -0.3, 0, 0.45, WHT, tag="lo")


def south_part(K):
    ys = [PIER0 + PITCH * (k + 0.5) for k in range(11)]     # bay centres; the 11th only on the W face
    white(K, WEST, ys, 0)
    with K.tinted(GREIGE):
        base(K, WEST, ys)
    white(K, EAST, ys[:9], E_GRADE)
    for w in SW:
        if w is WEST or w is EAST:
            continue
        if w.t[0] > 0.9:                         # S end: only the bits beside the upper box show
            w.quad(K, "lo", WHT, 0, u_x(w, -3.6), 0, S_ROOF + PARA)
            with K.tinted(GREIGE):
                w.quad(K, "lo", PRE, 0, u_x(w, -3.6), W_GRADE, 0)
            w.quad(K, "lo", WHT, u_x(w, 17.4), w.L, E_GRADE, S_ROOF + PARA)
        else:                                    # N side: the north wing covers it W of x 4.2, up to its parapet
            w.quad(K, "lo", WHT, 0, w.L, N_ROOF + PARA if w.p(w.L, 0, 0)[0] < 0 else -5.0, S_ROOF + PARA)
    ring = mk.ring(SOUTH_RING)
    ak.parapet(K, ring, S_ROOF, PARA, WHT, WHT, ROOF)
    for w in ak.walls(mk.ring(BLOCK_RING)):      # corner block: large cream panels
        proud = w.p(w.L / 2, 0, 0)[0] > 18.1
        w.quad(K, "lo", PRE, 0, w.L, E_GRADE if proud else S_ROOF, BLOCK_TOP)
        if proud:
            panels(K, w, E_GRADE, BLOCK_TOP - 0.1, [w.L * k / 3 for k in (1, 2)], [0.4 + 2.4 * k for k in range(6)])
    with K.tinted((0.75, 0.75, 0.75)):
        ak.parapet(K, mk.ring(BLOCK_RING), BLOCK_TOP - 0.3, 0.3, PRE, COP, ROOF)


def u_x(w, x):
    return (x - w.a[0]) / w.t[0]


def box_wall(K, w, u0, u1, z0, z1):
    """Plain white with faint joints: courses 3.6 m high under a 2.1 m one, 2.6 m panels, each course shifted half a panel."""
    w.quad(K, "lo", WHT, u0, u1, z0, z1)
    n = max(1, round((u1 - u0) / 2.6))
    with K.tinted((0.86, 0.86, 0.86)):
        b, course = z1, 0
        while b > z0:
            a = max(z0, z1 - 2.1 - 3.6 * course)
            if a > z0:
                w.quad(K, "hi", WHT, u0, u1, a - 0.015, a + 0.015, o=0.016)
            for k in range(n):
                u = u0 + (u1 - u0) * (k + course % 2 / 2) / n
                if u > u0:
                    w.quad(K, "hi", WHT, u - 0.015, u + 0.015, a, b, o=0.012)
            b, course = a, course + 1


def upper_box(K):
    ring, zt = mk.ring(BOX_RING), BOX_TOP + BOX_RIM
    for w in ak.walls(ring):
        if abs(w.t[1]) < 0.5:                    # N wall over the roof; S wall down to the ground, against ENF
            box_wall(K, w, 0, w.L, S_ROOF if w.t[0] < 0 else W_GRADE, zt)
            continue
        u, west = u_at(w, S_END), w.t[1] < 0
        n, s = ((0, u), (u, w.L)) if west else ((u, w.L), (0, u))
        box_wall(K, w, *n, S_ROOF, zt)
        box_wall(K, w, *s, W_GRADE if west else E_GRADE, zt)
    ak.parapet(K, ring, BOX_TOP, BOX_RIM, WHT, WHT, ROOF)


def build():
    K = ak.Kit()
    K.tint[ROOF], K.tint[GLS] = PALE, GLASS
    with K.tinted(GREIGE):
        for w in NW:
            if not on_cut(w):                    # the cut edge is inside the south part
                blank(K, w)
        ak.parapet(K, mk.ring(NORTH_RING), N_ROOF, PARA, PRE, PRE, PRE)   # roof: pale tan gravel, the same shade [sat]
    south_part(K)
    upper_box(K)
    # plant unit and three round stacks N of the box [sat; sv yard; lidar 21.7]
    ak.prism(K, mk.rect(10.9, -35.8, 4.2, 1.4), S_ROOF, S_ROOF + 2.0, MUL, MUL)
    with K.tinted((0.62, 0.65, 0.65)):
        for x in (10.3, 11.8, 13.3):
            ak.cylinder(K, (x, -37.2), 0.55, S_ROOF, 21.9, MUL, COP, n=10)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Engineering Block E",
                  storeys=3, notes="OSM way/270493221 footprint; heights NRCan HRDEM 2020 [lidar]; see refpack/REFS.md")


if __name__ == "__main__":
    main()
