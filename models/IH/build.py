"""IH: International House, archkit remodel (models/_tools/REMODEL.md). References: refpack/REFS.md.

Footprint OSM way/273190755 (ODbL). Three bent wings; six upper window rows (coloured panels beside
paired windows) over a glazed or slate ground floor; curved stair glazing where the wings meet.
Entrances (osm_paths.json positions, no node ids): main glazed door on the south-east face (wall 24,
u 15.5, OSM entrance=main) and the pair beside the blank slate on the north face (wall 31, end,
OSM entrance=main, door=hinged). Emergency doors and nodes 6+ m off the footprint are not modelled.
Frame: origin = vertex mean of the ring; z = 0 floor of level 1; level 2 at G.
Run inside Blender: import runpy; runpy.run_path("/abs/models/IH/build.py")["main"]()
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
REFS = 0
LO_MERGE = {"cf_ribbed_dark": "cf_concrete_board", "cf_mullion_silver": "cf_concrete_board",
            "cf_glass_clear": "cf_glass_blue", "cf_roof_grey": "cf_concrete_board"}

# ---- heights above z = 0 [lidar: flat roof 22.8 over ground +0.7; osm height 23, 7 storeys]
G = 4.2                          # level 2 floor [inferred split]
STOREY = 2.95                    # 6 upper storeys [seen: 6 window rows]
FASCIA = 22.1                    # dark metal roof edge [seen]
TOP = 23.0
LOW = 4.5                        # low part at the south-east corner [lidar 5.2-0.7]
SKIRT = -2.03                    # wall foot under the viewer terrain (16 m grid drops to -1.73 here)
RECESS, OPEN, TOWER = 3.0, 13.0, 2.0

WHITE = (0.97, 0.96, 0.93)
YELLOW, ORANGE = (0.98, 0.66, 0.03), (0.90, 0.40, 0.12)
STONE = (0.42, 0.43, 0.45)       # slate base, darkened board
PALE = (0.78, 0.78, 0.76)         # pale grey concrete/fascia [seen mapillary]
PLINTH = 0.8
SLATE = (0.55, 0.58, 0.64)
WM, BD, GB, GC, MS = "cf_metal_white", "cf_concrete_board", "cf_glass_blue", "cf_glass_clear", "cf_mullion_silver"
DK = "cf_ribbed_dark"

CAMERAS = {}                     # filled in build(): ent_main, ent_north
VIEWS = {}

P = O["osm_footprint"]
T = (3.2, -29.8)                 # south-east corner of the tall south wing [lidar]
TALL = [0, 1, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14, T, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 31, 32, 34, 36, 37, 38, 39, 40]
LOW_RING = [T, 14, 15, 16, 17, 18, 19]
LONG = {1, 3, 7, T, 19, 24, 31, 38}          # walls with window rows (by start vertex)
GLASS = {20, 21, 22, 23}                     # curved stair glazing [seen]
GLASS_FRONT = {T, 19, 24}                    # glazed ground floor, south-east side [seen]
LEVELS = [(0.0, G)] + [(G + k * STOREY, G + (k + 1) * STOREY) for k in range(6)]


def pt(i):
    return i if isinstance(i, tuple) else tuple(P[i])


def tint(mat, rgb):
    return (mat, rgb)


def stone_runs(K, w, a, b, holes=(), windows=True, blank_end=0):
    """Slate ground floor a..b (skirt to level 2), windows 1.1-3.0, empty over each hole (u0, u1)."""
    cuts = [a] + [x for h in holes for x in h] + [b]
    n = int((b - a) // 4.5)
    for r in range(0, len(cuts), 2):
        u0, u1 = cuts[r], cuts[r + 1]
        if u1 - u0 < 0.05:
            continue
        ops = []
        for i in range(n - blank_end if windows else 0):
            c = a + (i + 0.5) * (b - a) / n
            if c - 1.1 >= u0 and c + 1.1 <= u1:
                ops.append((c - 1.1, c + 1.1, 1.1, 3.0))
        with K.tinted(STONE):
            ak.punched(K, w, SKIRT, G, BD, ops, GB, depth=0.12, u0=u0, u1=u1, sill=BD)


def glass_runs(K, w, a, b, holes=()):
    """Glazed ground floor a..b: clear curtain wall, white fascia, slate skirt; empty over holes."""
    cuts = [a] + [x for h in holes for x in h] + [b]
    for r in range(0, len(cuts), 2):
        u0, u1 = cuts[r], cuts[r + 1]
        if u1 - u0 < 0.05:
            continue
        # dark tinted ribbon over a 0.8 m pale concrete plinth under a pale grey fascia [seen mapillary 1128408497662708; wall unmatched]
        ak.curtain(K, w, PLINTH, G - 0.5, GB, MS, u0=u0, u1=u1, mullion=1.8)
        with K.tinted(PALE):
            w.quad(K, "lo", WM, u0, u1, G - 0.5, G)
            w.quad(K, "lo", BD, u0, u1, 0.0, PLINTH)
        with K.tinted(STONE):
            w.quad(K, "lo", BD, u0, u1, SKIRT, 0.0)


def upper(K, w, u0, u1, ops=()):
    """White panel wall level 2 to the fascia, dark metal band to the roof."""
    with K.tinted(WHITE):
        ak.punched(K, w, G, FASCIA, WM, ops, GB, depth=0.15, mullion=1.2, frame=MS, u0=u0, u1=u1)
    with K.tinted(SLATE):
        w.quad(K, "lo", DK, u0, u1, FASCIA, TOP)


def bands(K, w, u0, u1):
    """Six window rows: coloured panel, paired window, white ledge under each [seen]."""
    L = u1 - u0
    n = max(1, round((L - 0.6) / 5.9))
    bay = (L - 0.6) / n
    ops = []
    for k in range(6):
        z0, z1 = G + k * STOREY + 0.95, G + k * STOREY + 2.4
        colour = ORANGE if k >= 4 else YELLOW
        for i in range(n):
            a = u0 + 0.3 + i * bay
            p = bay * 0.42
            ops.append((a + p, a + bay - 0.05, z0, z1))
            with K.tinted(colour):
                w.quad(K, "md", WM, a, a + p - 0.05, z0, z1, o=0.03)
        with K.tinted(WHITE):
            ak.band(K, w, z0 - 0.22, z0 - 0.04, 0.12, WM, u0 + 0.05, u1 - 0.05)
    upper(K, w, u0, u1, ops)


def stair_glass(K, w, u0, u1):
    """Full-height stair glazing with a dark spandrel at each floor [seen]."""
    ak.curtain(K, w, 0.0, G + 6 * STOREY, GB, MS, u0=u0, u1=u1, mullion=2.4, transoms=[z1 for _, z1 in LEVELS[:-1]])
    with K.tinted(SLATE):
        for _, z1 in LEVELS:
            ak.band(K, w, z1 - 0.35, z1, 0.1, DK, u0, u1)
        w.quad(K, "lo", DK, u0, u1, G + 6 * STOREY, TOP)
    with K.tinted(STONE):
        w.quad(K, "lo", BD, u0, u1, SKIRT, 0.0)


def end_wall(K, w):
    ops = []
    if w.L >= 4.0:
        for k in range(6):
            z0 = G + k * STOREY + 0.95
            ops.append((w.L / 2 - 0.9, w.L / 2 + 0.9, z0, z0 + 1.45))
    upper(K, w, 0, w.L, ops)
    stone_runs(K, w, 0, w.L, windows=False)


def build():
    K = ak.Kit()
    ring = [pt(i) for i in TALL]
    assert mk.area(ring) > 0
    ws = {i: ak.Wall(pt(i), ring[(k + 1) % len(ring)]) for k, i in enumerate(TALL)}
    ent = {}
    for k, i in enumerate(TALL):
        w = ws[i]
        if i in GLASS:
            stair_glass(K, w, 0, w.L)
        elif i not in LONG:
            end_wall(K, w)
        else:
            u0 = TOWER if i == 24 else 0.0
            u1 = w.L - TOWER if i == 19 else w.L
            if i in (19, 24):
                a, b = (u1, w.L) if i == 19 else (0.0, u0)
                stair_glass(K, w, a, b)
            bands(K, w, u0, u1)
            if i == 24:
                # main entrance, OSM entrance=main snapped at u 15.5 [position seen on OSM; look inferred]
                hole = (13.9, 17.1)
                glass_runs(K, w, u0, u1 - OPEN, holes=[hole])
                ak.entrance(K, w, *hole, z=0.0, doors=2, leaf=0.95, head=2.4, top=G - 0.5, recess=0.4, glass=GC,
                            frame=MS, wall=(BD, STONE), stone=(BD, STONE),
                            canopy=dict(out=2.2, z=3.5, thick=0.2, fascia=0.3, u=(hole[0] - 0.5, hole[1] + 0.5),
                                        mat=(WM, WHITE), soffit=(BD, STONE)),
                            opener=(hole[1] + 0.3, 0.1))
                ent["main"] = (w, 15.5)
            elif i == T:
                stone_runs(K, w, 0, 4.0, windows=False)         # slate at the south end [seen]
                glass_runs(K, w, 4.0, u1)
            elif i in GLASS_FRONT:
                glass_runs(K, w, u0, u1)
            elif i == 31:
                # north pair beside the blank slate, OSM entrance=main door=hinged at the SW corner [inferred u]
                hole = (w.L - 4.4, w.L - 1.2)
                stone_runs(K, w, u0, u1, holes=[hole], blank_end=1)     # windowless slate beside the doors [SV 2026]
                ak.entrance(K, w, *hole, z=0.0, doors=2, leaf=0.9, head=2.3, top=2.9, recess=0.35, glass=GC,
                            frame=MS, wall=(BD, STONE), stone=(BD, STONE),
                            canopy=dict(out=1.6, z=3.2, thick=0.18, fascia=0.25, u=(hole[0] - 0.3, hole[1] + 0.3),
                                        mat=(WM, WHITE), soffit=(BD, STONE)))
                with K.tinted(STONE):
                    w.quad(K, "lo", BD, *hole, 2.9, G)             # slate over the doors
                ent["north"] = (w, w.L - 2.8)
            else:
                stone_runs(K, w, u0, u1)

    # north-east end: set-back glazed ground floor, soffit and columns under the cantilevered upper floors [seen]
    w = ws[24]
    R = ak.Wall(w.p(w.L - OPEN, -RECESS, 0)[:2], w.p(w.L, -RECESS, 0)[:2])
    glass_runs(K, R, 0, R.L)
    for a, b in ((w.p(w.L - OPEN, 0, 0)[:2], R.a), (R.p(R.L, 0, 0)[:2], pt(26))):
        e = ak.Wall(a, b)
        with K.tinted(STONE):
            e.quad(K, "lo", BD, 0, e.L, SKIRT, G)
    with K.tinted(PALE):    # pale grey soffit and columns [seen mapillary 492748925265071]
        K.poly("lo", BD, [R.a, R.p(R.L, 0, 0)[:2], pt(26), w.p(w.L - OPEN, 0, 0)[:2]], G - 0.001, up=False)
    ang = math.degrees(math.atan2(w.t[1], w.t[0]))
    for u in (w.L - OPEN + 3.5, w.L - OPEN + 8.0, w.L - 0.5):
        x, y = w.p(u, -0.5, 0)[:2]
        with K.tinted(PALE):
            ak.prism(K, mk.rect(x, y, 0.8, 0.8, ang), SKIRT, G, BD, BD, tag="md")

    ak.parapet(K, ring, TOP - 0.3, 0.3, WM, "cf_roof_grey", "cf_roof_grey", t=0.3)
    # rooftop unit [lidar: 24.3 vs roof 23.5 at x -6, y -4..-8]
    ak.prism(K, mk.rect(-6.0, -5.5, 4.0, 3.5), TOP - 0.3, TOP + 0.6, DK, DK, tag="hi")

    # low part at the south-east corner [lidar, Esri]; first and closing edges lie on the tall wing
    low = [pt(i) for i in LOW_RING]
    assert mk.area(low) > 0
    for k in range(1, len(low) - 1):
        w = ak.Wall(low[k], low[k + 1])
        with K.tinted(STONE):
            w.quad(K, "lo", BD, 0, w.L, SKIRT, LOW - 0.5)
        with K.tinted(WHITE):
            w.quad(K, "lo", WM, 0, w.L, LOW - 0.5, LOW)
    K.poly("lo", "cf_roof_grey", low, LOW - 0.002)

    for name, key, du, out in (("ent_main", "main", -4.0, 11.0), ("ent_north", "north", -3.0, 9.0)):
        w, u = ent[key]
        CAMERAS[name] = ((w.p(u + du, out, 1.7), w.p(u, 0, 1.6), 24.0), (1024, 640))
    return K


def main(render=True):
    K = build()
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="International House",
                  levels={"level2_z": G, "roof_z": TOP, "skirt_z": SKIRT})


if __name__ == "__main__":
    main()
