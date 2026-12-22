"""IH: International House, archkit remodel (models/_tools/REMODEL.md). References: refpack/REFS.md.

Footprint OSM way/273190755 (ODbL). Three bent wings over a recessed ground floor of dark glass and stacked stone. Per long face:
three rows with yellow panels, two with orange ones (shifted half a bay), then level 7: a ribbon under a white eave
on the south-east side, dark slate cladding on the north side. Glass stair strips where the wings meet.
Roof in two heights: high strip along the south-east and the west wing, low one behind it [lidar, aerial Sep 2026].
Entrances (osm_paths.json positions, no node ids): four-panel sliding door on the south-east face (wall 24, u 15.5, OSM
entrance=main) and the pair at the north corner (wall 31, OSM entrance=main, door=hinged), both seen; plus a single
door on the north face seen in 2026. Emergency doors and nodes 6+ m off the footprint are not modelled.
Frame: origin = vertex mean of the ring; z = 0 floor of level 1; rows of level 2 start at SILL.
Run inside Blender: import runpy; runpy.run_path("/abs/models/IH/build.py")["main"]()
"""

import math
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
REFS = 0
LO_MERGE = {"cf_mullion_silver": "cf_concrete_board", "cf_roof_grey": "cf_concrete_board"}      # GB: dark_glass_lo()

# ---- heights above z = 0: lidar for roofs, storeys from the Street View panos (refpack/REFS.md)
BASE = 3.45                      # underside of the upper floors
STOREY = 2.78
SILL = [5.1 + k * STOREY for k in range(5)]      # window rows of levels 2-6
ROW = 1.27
SILL7 = 5.1 + 5 * STOREY         # level 7
LOWTOP, TOP = 21.7, 22.7         # north strip and high strip [lidar 21.7, 22.4-22.9]
INFILL = 7.7                     # courtyard part west of the south wing [lidar]
LOW, LOWROOF = 4.9, 4.5          # triangle at the south end [lidar]
SKIRT = -2.03                    # wall foot under the viewer terrain (16 m grid drops to -1.73 here)
D = 0.15                         # windows sit this deep
BAY, PANEL = 6.4, 2.5
SETBACK, NSET = 1.2, 0.4         # ground floor behind the upper floors, south-east and north
OPEN_SE, OPEN_N = 31.1, 12.1     # open ground floor at the north-east end: u from / to on each face
W0, W1 = 11.5, 23.4              # open ground floor of the west wing, u along its north face

WHITE, SOFFIT = (0.98, 0.97, 0.945), (0.88, 0.83, 0.74)
YELLOW, ORANGE = (1.0, 0.80, 0.29), (0.94, 0.55, 0.32)
SLATE = (0.34, 0.37, 0.41)       # dark blue-grey cladding, drawn on the white trim so every tier has it
STONE = (0.66, 0.62, 0.58)
STACK = (0.62, 0.70, 0.79)      # on the buff brick: grey-brown stacked stone [seen sv_SE_h340 2023-05, ext 2026-10]
DARK = (0.53, 0.60, 0.64)        # turns the clear glass into the blue one
PANE = (0.82, 0.89, 0.87)        # bedroom glass, pale blinds behind it
PALE = (0.78, 0.78, 0.76)
WM, BD, GB, GC, MS, RG, BB = ("cf_trim_white", "cf_concrete_board", "cf_glass_blue", "cf_glass_clear", "cf_mullion_silver",
                              "cf_roof_grey", "cf_brick_buff")

CAMERAS = {}                     # filled in build(): ent_main, ent_north
# Street View panos (refs/view_only/SHOTS.md): Google May 2023 on University Gate, UC Geospatial 2026 on University Court
SV_SE, SV_N = (33.0, 0.45, 2.3), (3.3, 32.6, 2.2)
VIEWS = {"sv_se_s": ak.sv_cam(*SV_SE, 250, 8, 80, (1280, 720)), "sv_se_door": ak.sv_cam(*SV_SE, 340, 8, 80, (1280, 720)),
         "sv_n": ak.sv_cam(*SV_N, 165, 0, 70, (768, 480)), "sv_nw": ak.sv_cam(*SV_N, 230, 0, 70, (768, 480)),
         "ext": (((15.98, 33.35, 1.65), (9.85, -11.37, 23.15), 12.86), (1920, 768)),      # UCalgary photo, Oct 2026 [fitted]
         "ne": (((85, 45, 14), (45, 25, 10), 40), (1000, 700)), "wend": (((-60, 45, 12), (-28, 10, 9), 40), (1000, 700))}

P = [tuple(p) for p in O["osm_footprint"]]
T = (3.2, -29.8)                 # south-east corner of the tall south wing [lidar]
MB = (-15.6, 0.8)                # west wing: end of the high roof, south face
C1, C2, C3 = (-10.5, -0.55), (-1.77, -15.5), (-4.21, -22.9)      # courtyard corner, west face of the south wing [lidar]
TALL = [P[0], P[1], MB, C1, C2, C3, P[9], P[11], P[12], P[13], T, *P[19:25], P[26], P[27], P[28], P[29], P[31], P[33],
        P[34], P[39], P[40]]
STEP = [(47.4, 31.0), (9.6, 9.45), (6.3, 7.2), (3.9, 4.3), (2.4, 1.0), C2]     # high strip, inner edge [aerial, 9.2 m wide]
LOW_RING = [T, *P[14:20]]


def wall(a, b):
    return ak.Wall(a, b)


def back(w, u, o):
    return w.p(u, o, 0)[:2]


def tinted_quad(K, rgb, w, tag, mat, *a, **kw):
    with K.tinted(rgb):
        w.quad(K, tag, mat, *a, **kw)


def strip(K, w, u0, u1, prof, caps=True):
    """Profile [(o, z, rgb of the face up to the next point), ...] drawn from the outside top down, run along the wall."""
    up = [(o, z) for o, z, _ in prof]
    for (o0, z0, rgb), (o1, z1, _) in zip(prof, prof[1:]):
        f = tuple(c * (z0 - z1) for c in w.n) + (o1 - o0,)
        with K.tinted(rgb):
            K.face("lo", WM, [w.p(u0, o0, z0), w.p(u1, o0, z0), w.p(u1, o1, z1), w.p(u0, o1, z1)], f)
    if caps:
        with K.tinted(WHITE):
            for u, s in ((u0, -1), (u1, 1)):
                K.face("md", WM, [w.p(u, o, z) for o, z in up], (w.t[0] * s, w.t[1] * s, 0))


def window(K, w, a, b, z0, z1):
    """Wide pane, white casement, slate pier, white casement, wide pane [seen ext 2026-10]."""
    tinted_quad(K, PANE, w, "lo", GC, a, b, z0, z1, o=-D)
    m = (a + b) / 2
    if b - a < 2.6:
        return
    tinted_quad(K, SLATE, w, "md", WM, m - 0.17, m + 0.17, z0, z1, o=-D + 0.05)
    for c in (m - 0.47, m + 0.47):
        w.quad(K, "md", WM, c - 0.3, c + 0.3, z0, z1, o=-D + 0.03)
        tinted_quad(K, PANE, w, "md", GC, c - 0.22, c + 0.22, z0 + 0.08, z1 - 0.08, o=-D + 0.05)


def row(K, w, u0, u1, z0, z1, first, rgb):
    """One window row u0..u1: panels at first + i * BAY, windows between."""
    x = u0
    for i in range(-1, 12):
        a, b = max(u0, first + i * BAY), min(u1, first + i * BAY + PANEL)
        if b - a < 0.2:
            continue
        if a - x > 0.3:
            window(K, w, x, a, z0, z1)
        tinted_quad(K, rgb, w, "lo", WM, a, b, z0, z1, o=-D)
        for j in (1, 2):
            c = first + i * BAY + j * PANEL / 3
            if a < c < b:
                tinted_quad(K, tuple(0.6 * v for v in rgb), w, "hi", WM, c - 0.02, c + 0.02, z0, z1, o=-D + 0.02)
        x = b
    if u1 - x > 0.3:
        window(K, w, x, u1, z0, z1)


def jambs(K, w, u0, u1, z0, z1, o=-D - 0.2):
    with K.tinted(WHITE):
        for u, s in ((u0, 1), (u1, -1)):
            K.face("lo", WM, [w.p(u, o, z0), w.p(u, 0, z0), w.p(u, 0, z1), w.p(u, o, z1)], (w.t[0] * s, w.t[1] * s, 0))


def joints(K, w, u0, u1, first, z0, z1, o):
    """Vertical joints of a spandrel, two per bay [seen ext 2026-10]."""
    for i in range(-2, 24):
        u = first + PANEL / 2 + i * BAY / 2
        if u0 + 0.3 < u < u1 - 0.3:
            tinted_quad(K, (0.72, 0.71, 0.68), w, "hi", WM, u - 0.015, u + 0.015, z0, z1, o=o + 0.02)


def eave(K, w, u0, u1):
    """White roof edge of the south-east side: deep sloped soffit over the level-7 ribbon."""
    strip(K, w, u0, u1, [(0.6, TOP, WHITE), (0.6, TOP - 0.6, SOFFIT), (-D, SILL7 + 1.95, WHITE)])
    with K.tinted(WHITE):
        K.face("lo", WM, [w.p(u0, -0.35, TOP), w.p(u1, -0.35, TOP), w.p(u1, 0.6, TOP), w.p(u0, 0.6, TOP)], (0, 0, 1))


def sunny(K, w, u0, u1, first):
    """South-east side: spandrels stand out 0.32 m with a sloped soffit over each window row."""
    jambs(K, w, u0, u1, BASE, TOP)
    for k, z in enumerate(SILL + [SILL7]):
        foot = SILL[k - 1] + ROW if k else BASE
        strip(K, w, u0, u1, [(-D, z, WHITE), (0.32, z, WHITE), (0.32, foot + 0.32, SOFFIT), (0.0 if k else 0.1, foot, WHITE)]
              + ([(-D, foot, WHITE)] if k else []))
        joints(K, w, u0, u1, first, foot + 0.32, z, 0.32)
    for k, z in enumerate(SILL):
        row(K, w, u0, u1, z, z + ROW, first + (0.56 * BAY if k >= 3 else 0.0), ORANGE if k >= 3 else YELLOW)
    tinted_quad(K, PANE, w, "lo", GC, u0, u1, SILL7, SILL7 + 1.95, o=-D)
    n = round((u1 - u0) / 1.28)
    for i in range(1, n):
        u = u0 + i * (u1 - u0) / n
        wide = i % 5 == 0
        with K.tinted(SLATE if wide else (1, 1, 1)):
            w.quad(K, "md", WM if wide else MS, u - (0.2 if wide else 0.04), u + (0.2 if wide else 0.04), SILL7, SILL7 + 1.95, -D + 0.04)
    eave(K, w, u0, u1)


def shady(K, w, u0, u1, first, ribbons, k0=0, foot=BASE, split=None):
    """North side: a ledge under each row, its soffit sloping back to the spandrel; level 7 in dark slate."""
    jambs(K, w, u0, u1, foot, LOWTOP)
    for k, z in enumerate(SILL + [SILL7]):
        if k < k0:
            continue
        low = foot if k == k0 else SILL[k - 1] + ROW
        strip(K, w, u0, u1, [(-D - 0.2, z, WHITE), (0.32, z, WHITE), (0.32, z - 0.08, SOFFIT), (0.0, z - 0.4, WHITE), (0.0, low, WHITE)]
              + ([(-D, low, WHITE)] if k > k0 else []))
        joints(K, w, u0, u1, first, low, z - 0.4, 0.0)
    for k in range(k0, 5):
        row(K, w, u0, u1, SILL[k], SILL[k] + ROW, first + (0.53 * BAY if k >= 3 else 0.0), ORANGE if k >= 3 else YELLOW)
    parts = [(u0, u1, -0.25)] if split is None else [(u0, split, -0.25), (split, u1, -0.03)]
    for a, b, o in parts:
        tinted_quad(K, SLATE, w, "lo", WM, a, b, SILL7, LOWTOP, o=o)
        for c, d in ribbons:
            if c < a or d > b:
                continue
            tinted_quad(K, PANE, w, "lo", GC, c, d, SILL7 + 0.3, SILL7 + 1.65, o=o + 0.03)
            for i in range(round((d - c) / 1.2) + 1):
                u = c + i * (d - c) / round((d - c) / 1.2)
                w.quad(K, "md", MS, u - 0.04, u + 0.04, SILL7 + 0.3, SILL7 + 1.65, o + 0.06)
    if split is not None:
        with K.tinted(SLATE):
            K.face("lo", WM, [w.p(split, -0.25, SILL7), w.p(split, -0.03, SILL7), w.p(split, -0.03, LOWTOP), w.p(split, -0.25, LOWTOP)],
                   (-w.t[0], -w.t[1], 0))


def stair_glass(K, w, z1, mullion):
    """Glass stair strip with a slate band at each floor."""
    ak.curtain(K, w, BASE + 0.65, z1, GC, MS, mullion=mullion, bar=(0.05, 0.08))
    with K.tinted(SLATE):
        w.quad(K, "lo", WM, 0, w.L, BASE, BASE + 0.65, 0.02)
        for z in SILL[1:] + [SILL7]:
            w.box(K, "md", WM, 0, w.L, z - 1.05, z - 0.7, -0.01, 0.12)


def end_slab(K, w, u0, u1):
    with K.tinted(WHITE):
        w.box(K, "lo", WM, u0, u1, BASE, TOP, -0.36, 0.6)


def slate_wall(K, w, u0=0.0, u1=None, z1=BASE, rgb=STONE, mat=BD):
    tinted_quad(K, rgb, w, "lo", mat, u0, w.L if u1 is None else u1, SKIRT, z1)


def stone_wall(K, w, u0, u1):
    """Stacked stone: courses of thin long stones, some standing out in their own shade (hi)."""
    tinted_quad(K, (0.7, 0.69, 0.62), w, "lo_only", BD, u0, u1, SKIRT, BASE)      # mean colour of the tinted brick
    tinted_quad(K, STACK, w, "md", BB, u0, u1, SKIRT, BASE)
    rnd, z = random.Random(1), -0.4
    while z < BASE - 0.12:
        h, u = rnd.uniform(0.06, 0.12), u0 + rnd.uniform(0.0, 1.0)
        while u < u1 - 0.7:
            b, s = u + rnd.uniform(0.25, 0.7), rnd.uniform(0.6, 1.3)
            tinted_quad(K, tuple(c * s for c in STACK), w, "hi", BB, u, b, z, z + h, o=0.02)
            u = b + rnd.uniform(0.1, 1.2)
        z += h


def dark_glass_lo(K):
    """The far tier has one glass material: draw its dark glass as darkened clear glass."""
    faces, cols = K.parts.pop(("lo", GB)), K.cols.pop(("lo", GB))
    K.parts["md", GB] += faces
    K.cols["md", GB] += cols
    K.parts["lo_only", GC] += faces
    K.cols["lo_only", GC] += [tuple(a * b for a, b in zip(c, DARK)) for c in cols]


def glazing(K, w, u0, u1, plinth, rgb):
    """Ground-floor glass: thin mullions, one transom at two thirds, on a plinth."""
    if u1 - u0 < 0.05:
        return
    ak.curtain(K, w, plinth, BASE, GB, MS, u0=u0, u1=u1, mullion=1.5, transoms=[2.35], bar=(0.05, 0.08))
    tinted_quad(K, rgb, w, "lo", BD, u0, u1, SKIRT, plinth)


def soffit(K, ring):
    with K.tinted(PALE):
        K.poly("lo", BD, ring, BASE, up=False)


def roofs(K):
    inner = STEP[1:-1]
    high_w = wall(P[1], MB)
    n1, n2 = back(wall(P[0], P[1]), wall(P[0], P[1]).L - 6.9, 0), back(high_w, high_w.L, -6.9)
    high = [[P[1], MB, n2, n1], [C2, C3, P[12], P[13], T, *P[19:25], P[26], P[27], *inner]]
    low = [MB, C1, C2, *inner[::-1], P[28], P[29], P[31], P[33], P[34], P[39], P[40], P[0], n1, n2]
    stub = [C3, P[9], P[11], P[12]]
    for ring in high:
        assert mk.area(ring) > 0
        ak.parapet(K, ring, TOP - 0.2, 0.2, WM, WM, RG, t=0.3)
    for ring in (low, stub):
        assert mk.area(ring) > 0
        ak.parapet(K, ring, LOWTOP - 0.2, 0.2, WM, WM, RG, t=0.3)
    # the step between both roofs
    for a, b in [(n2, n1), (MB, n2), (C3, P[12]), *zip([P[28], *inner], [*inner, C2])]:
        tinted_quad(K, SLATE, wall(a, b), "lo", WM, 0, math.dist(a, b), LOWTOP - 0.2, TOP)
    # plant room [lidar 23.6; aerial]
    with K.tinted(PALE):
        ak.prism(K, mk.rect(-5.97, -3.7, 6.5, 3.6, -59.7), LOWTOP - 0.2, 23.6, WM, RG)


def build():
    K = ak.Kit()
    assert mk.area(TALL) > 0
    ent = {}
    se, s2, s1 = wall(P[24], P[26]), wall(P[19], P[20]), wall(T, P[19])
    n, w34 = wall(P[31], P[33]), wall(P[34], P[39])
    ws, cw, sw = wall(P[1], MB), wall(C1, C2), wall(C2, C3)

    # ---- upper floors
    sunny(K, se, 0.0, se.L - 2.0, 3.0)                       # yellow starts from Street View bearings
    end_slab(K, se, se.L - 2.0, se.L)
    sunny(K, s2, 0.0, s2.L, 7.6 - 12.9 + BAY)
    sunny(K, s1, 1.8, s1.L, 7.6)
    end_slab(K, s1, 0.0, 1.8)
    for a, b in zip(P[20:24], P[21:25]):
        w = wall(a, b)
        stair_glass(K, w, SILL7 + 1.95, w.L / round(w.L))
        eave(K, w, 0, w.L)
    shady(K, n, 0.0, n.L, 3.1, [(2 + i * 9.8, 9 + i * 9.8) for i in range(5)])
    stair_glass(K, wall(P[33], P[34]), LOWTOP, 1.05)
    shady(K, w34, 0.0, w34.L - 1.2, 1.4 - PANEL, [(1.0, 5.8), (14.8, w34.L - 1.6)], split=8.0)
    sunny(K, ws, 0.0, ws.L, 2.0)                             # [inferred] white roof edge seen in the 2026 aerial
    shady(K, wall(MB, C1), 0.0, 5.3, 1.0, [], k0=1, foot=INFILL - 0.3)
    shady(K, cw, 0.0, cw.L, 2.0, [], k0=1, foot=INFILL - 0.3)
    south = wall(P[13], T)
    for z0 in SILL + [SILL7]:                                # one window per floor kept from the older model [inferred]
        south.quad(K, "lo", GB, south.L / 2 - 0.9, south.L / 2 + 0.9, z0, z0 + ROW, 0.02)
    with K.tinted(WHITE):
        for a, b, z in ((C2, C3, TOP), (C3, P[9], LOWTOP), (P[9], P[11], LOWTOP), (P[11], P[12], LOWTOP), (P[12], P[13], TOP),
                        (P[13], T, TOP)):
            wall(a, b).quad(K, "lo", WM, 0, math.dist(a, b), BASE, z)
        w34.box(K, "lo", WM, w34.L - 1.2, w34.L, SILL7 - 0.45, SILL7, -0.36, 0.02)
    slate_wall(K, w34, w34.L - 1.2, z1=LOWTOP, rgb=SLATE, mat=WM)
    for a, b in ((P[39], P[40]), (P[40], P[0])):
        slate_wall(K, wall(a, b), z1=LOWTOP, rgb=SLATE, mat=WM)
    we = wall(P[0], P[1])
    slate_wall(K, we, 0, we.L - 6.9, z1=LOWTOP, rgb=SLATE, mat=WM)
    slate_wall(K, we, we.L - 6.9, z1=TOP, rgb=SLATE, mat=WM)
    for a, b, z in ((P[26], P[27], TOP), (P[27], P[28], TOP), (P[28], P[29], LOWTOP), (P[29], P[31], LOWTOP)):
        w = wall(a, b)
        tinted_quad(K, SLATE, w, "lo", WM, 0, w.L, BASE, z)
        if w.L > 8:                                          # one window per floor [aerial 2026, mapillary]
            for z0 in SILL + [SILL7]:
                w.quad(K, "md", WM, w.L / 2 - 0.95, w.L / 2 + 0.95, z0 - 0.05, z0 + ROW + 0.05, 0.02)
                w.quad(K, "lo", GB, w.L / 2 - 0.87, w.L / 2 + 0.87, z0 + 0.03, z0 + ROW - 0.03, 0.05)
    roofs(K)

    # ---- ground floor, south-east side: glass, doors and slate set back under the upper floors
    line = [back(s2, 0, -SETBACK), *[mk.offset_ring(TALL, -SETBACK)[TALL.index(P[i])] for i in (20, 21, 22, 23, 24)],
            back(se, OPEN_SE, -SETBACK)]
    outer = [P[19], *P[20:25], back(se, OPEN_SE, 0)]
    for (a, b), (c, d) in zip(zip(line, line[1:]), zip(outer, outer[1:])):
        soffit(K, [c, d, b, a])
    slate_wall(K, wall(P[19], line[0]), rgb=PALE)
    for a, b in zip(line[:-2], line[1:-1]):
        w = wall(a, b)
        glazing(K, w, 0, w.L, 0.8, PALE)
    g = wall(line[-2], line[-1])
    du = (line[-2][0] - P[24][0]) * se.t[0] + (line[-2][1] - P[24][1]) * se.t[1]
    hole = (13.4 - du, 17.0 - du)
    glazing(K, g, 0, hole[0], 0.5, PALE)
    # wide white frame, four sliding panels with a rail at half height [seen sv_SE_h290, h340 2023-05]
    ak.entrance(K, g, hole[0] + 0.2, hole[1] - 0.2, z=0.0, doors=4, leaf=0.73, head=2.45, top=2.45, recess=0.15,
                glass=(GC, DARK), frame=WM, wall=WM, stone=(BD, PALE))
    for a, b, z0, z1 in ((hole[0], hole[0] + 0.2, 0.0, 2.45), (hole[1] - 0.2, hole[1], 0.0, 2.45), (*hole, 2.45, 2.75)):
        g.box(K, "lo", WM, a, b, z0, z1, 0.0, 0.05)
    mid = sum(hole) / 2
    for u in (mid - 0.78, mid + 0.78):
        g.box(K, "md", WM, u - 0.05, u + 0.05, 0.02, 2.44, -0.14, -0.095)
    g.box(K, "md", WM, hole[0] + 0.21, hole[1] - 0.21, 1.14, 1.23, -0.14, -0.1)
    tinted_quad(K, STONE, g, "lo", BD, *hole, 2.75, BASE)
    slate_wall(K, g, *hole, z1=0.0)
    stone_wall(K, g, hole[1], 26.8 - du)
    glazing(K, g, 26.8 - du, g.L, 0.5, PALE)
    ent["main"] = (g, sum(hole) / 2)
    # entrance canopy hung on rods [seen Street View May 2023, aerial Sep 2026]
    with K.tinted(WHITE):
        se.box(K, "lo", WM, 11.1, 28.8, 2.72, 3.36, -SETBACK, 1.4)
    for u in (14.0, 20.0, 26.0):
        ak.rod(K, "hi", MS, se.p(u, 1.2, 3.35), se.p(u, 0.4, 4.9), 0.03)

    # north side
    m = wall(back(n, 0, -NSET), back(n, n.L, -NSET))
    stone_wall(K, m, OPEN_N, 21.5)
    single, pair = (28.1, 29.3), (46.2, 48.3)
    glazing(K, m, 21.5, single[0], 0.12, STONE)
    glazing(K, m, single[1], pair[0], 0.12, STONE)
    glazing(K, m, pair[1], n.L, 0.8, STONE)
    for (a, b), doors in ((single, 1), (pair, 2)):
        ak.entrance(K, m, a, b, z=0.0, doors=doors, leaf=0.9, head=2.35, top=2.6, recess=0.08, glass=GC, frame=WM, wall=(BD, STONE),
                    stone=(BD, PALE))
        m.quad(K, "lo", GB, a, b, 2.6, BASE)
        slate_wall(K, m, a, b, z1=0.0)
    ent["north"] = (m, sum(pair) / 2)
    corner = [m.p(m.L, 0, 0)[:2], back(wall(P[33], P[34]), 1.05, -NSET), back(w34, 0, -NSET)]
    for a, b in zip(corner, corner[1:]):
        w = wall(a, b)
        glazing(K, w, 0, w.L, 0.8, STONE)
    soffit(K, [corner[0], P[33], P[34], corner[2], corner[1]][::-1])
    soffit(K, [back(n, OPEN_N, 0), P[33], corner[0], back(n, OPEN_N, -NSET)])
    q = wall(back(w34, 0, -NSET), back(w34, W0, -NSET))
    glazing(K, q, 0, q.L, 0.8, STONE)

    # open ground floor at the north-east end: cross wall, soffit, concrete piers, some leaning [mapillary 2019, Street View 2023]
    x = wall(line[-1], back(m, OPEN_N, 0))
    glazing(K, x, 0, 4.0, 0.5, PALE)
    stone_wall(K, x, 4.0, x.L)                               # [inferred] same stone as the walls at both its ends
    soffit(K, [back(se, OPEN_SE, 0), P[26], P[27], P[28], P[29], P[31], back(n, OPEN_N, 0), back(m, OPEN_N, 0), line[-1]])
    ang = math.degrees(math.atan2(se.t[1], se.t[0]))
    with K.tinted(PALE):
        for w, u, lean in ((se, se.L - 1.6, 0.0), (se, se.L - 4.6, 0.35), (se, se.L - 7.4, -0.35), (se, se.L - 10.4, 0.35),
                           (n, 1.6, 0.0), (n, 5.0, 0.35), (n, 9.5, -0.35)):
            foot, head = back(w, u, -1.3), back(w, u + lean, -1.3)
            ak.loft(K, "lo", BD, mk.rect(*foot, 1.0, 0.6, ang), SKIRT, mk.rect(*head, 1.0, 0.6, ang), BASE)

    # west wing: open ground floor on dark columns, slate core at the end [seen ih_n2 2026]
    deep = (P[1][0] - P[34][0]) * -w34.n[0] + (P[1][1] - P[34][1]) * -w34.n[1]
    at = lambda u: back(w34, u, -deep)                       # point on the south face across from u
    e0 = wall(back(w34, W0, -NSET), at(W0))                  # faces west, into the open part
    glazing(K, e0, 0, e0.L, 0.0, STONE)
    for w in (wall(back(w34, w34.L - 1.2, 0), back(w34, W1, 0)),):
        w = wall(w.p(w.L, 0, 0)[:2], w.a)
        slate_wall(K, w, rgb=SLATE, mat=WM)
        w.quad(K, "md", WM, 1.0, 2.2, 0.0, 2.4, 0.02)
        w.quad(K, "md", GC, 1.1, 2.1, 0.05, 2.3, 0.05)
    slate_wall(K, wall(at(W1), back(w34, W1, 0)), rgb=SLATE, mat=WM)
    slate_wall(K, wall(P[1], at(W1)), rgb=SLATE, mat=WM)
    soffit(K, [back(w34, W0, 0), back(w34, W1, 0), at(W1), at(W0)])
    soffit(K, [P[34], back(w34, W0, 0), back(w34, W0, -NSET), corner[2]])
    slate_wall(K, wall(at(W0), C1))
    with K.tinted(SLATE):
        for u in (13.6, 17.4, 21.2):
            for o in (-1.0, -deep + 1.0):
                w34.box(K, "lo", WM, u - 0.3, u + 0.3, SKIRT, BASE, o - 0.3, o + 0.3, back=True)
    with K.tinted(PALE):
        plinth = [back(w34, W0, -0.3), back(w34, W1, -0.3), at(W1), at(W0)]
        K.poly("lo", BD, plinth, 0.0)
        K.poly("lo", BD, plinth, SKIRT, up=False)
        w34.quad(K, "lo", BD, W0, W1, SKIRT, 0.0, -0.3)
        wall(at(W1), at(W0)).quad(K, "lo", BD, 0, W1 - W0, SKIRT, 0.0)
        ak.stairs(K, w34, 13.0, 18.0, -0.45, 0.0, 3, BD, run=0.32)
    for u in (13.0, 15.5, 18.0):
        ak.rod(K, "hi", MS, w34.p(u, -0.2, 0.95), w34.p(u, 0.9, 0.5), 0.025)
        for o, z in ((-0.2, 0.95), (0.9, 0.5)):
            ak.rod(K, "hi", MS, w34.p(u, o, z - 1.0), w34.p(u, o, z), 0.025)

    # courtyard part west of the south wing, and the glazed link that meets the Dining Centre's half [lidar, aerial 2026]
    inf = [P[6], P[7], P[8], C3, C2, C1]
    assert mk.area(inf) > 0
    for a, b in zip(inf[:3], inf[1:4]):
        w = wall(a, b)
        slate_wall(K, w)
        tinted_quad(K, WHITE, w, "lo", WM, 0, w.L, BASE, INFILL)
    ak.parapet(K, inf, INFILL - 0.3, 0.3, WM, WM, RG, t=0.3)
    link = [(-21.9, -2.8), (-18.9, -3.5), (-18.95, 1.6), (-21.6, 2.3)]
    ak.prism(K, link, SKIRT, 3.0, GB, WM)
    # ground floor below the blank south walls
    for a, b in ((C3, P[9]), (P[9], P[11]), (P[11], P[12]), (P[12], P[13]), (P[13], T)):
        slate_wall(K, wall(a, b))

    # low triangle at the south end [Street View May 2023]: white fascia over a glass ribbon, solid at the tip
    assert mk.area(LOW_RING) > 0
    for a, b in zip(LOW_RING[1:], LOW_RING[2:]):
        w = wall(a, b)
        if b == P[19]:
            glazing(K, w, 3.0, w.L, 0.8, PALE)
            tinted_quad(K, WHITE, w, "lo", WM, 0, 3.0, SKIRT, BASE)
        else:
            slate_wall(K, w)
        with K.tinted(WHITE):
            w.box(K, "lo", WM, 0, w.L, BASE - 0.1, LOW, -0.3, 0.3 if b == P[19] else 0.02)
    with K.tinted((0.88, 0.87, 0.83)):
        K.poly("lo", WM, LOW_RING, LOWROOF)
    dark_glass_lo(K)

    for name, key, d, out in (("ent_main", "main", -4.0, 11.0), ("ent_north", "north", 3.0, 9.0)):
        w, u = ent[key]
        CAMERAS[name] = ((w.p(u + d, out, 1.7), w.p(u, 0, 1.6), 24.0), (1024, 640))
    return K


def main(render=True):
    K = build()
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="International House",
                  levels={"level2_z": 4.2, "roof_z": TOP, "skirt_z": SKIRT})


if __name__ == "__main__":
    main()
