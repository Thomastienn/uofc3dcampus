"""IH: International House mobile exterior on the shared trim sheet. References in refpack/REFS.md.
Uses frame() and run() from models/KA/build.py (same OSM-only residence pipeline).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/IH/build.py"); result = ns["main"]()
"""

import math
import os
import runpy
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
KA = runpy.run_path(os.path.join(HERE, "..", "KA", "build.py"))
mk = KA["mk"]
mt = KA["mt"]
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
from lettering import letters  # noqa: E402

CODE = "IH"
NAME = "International House"
O, PTS, SKIRT = KA["frame"](HERE, 273190755)

# Heights above z = 0 [DSM flat roof 22.8; osm height 23, 7 storeys]
G = 4.2                         # level 2 floor [inferred split]
STOREY = 2.95                   # 6 upper storeys [seen: 6 window rows]
FASCIA = 22.1                   # dark metal roof edge [seen]
TOP = 23.0
LOW = 4.0                       # low part at the south-east corner [DSM about 3-5]

WHITE = (0.97, 0.96, 0.93)
CREAM_SIGN = (0.9, 0.87, 0.78)  # pale name band
YELLOW, ORANGE = (0.98, 0.66, 0.03), (0.90, 0.40, 0.12)
STONE = (0.42, 0.43, 0.45)
SLATE = (0.55, 0.58, 0.64)

T = (3.2, -29.8)                # south-east corner of the tall south wing [DSM]
TALL = [0, 1, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14, T, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 31, 32, 34, 36, 37, 38, 39, 40]
LOW_RING = [T, 14, 15, 16, 17, 18, 19]
# facade kind by wall (start vertex); everything not listed is a plain panel wall
LONG = {1, 3, 7, T, 19, 24, 31, 38}
GLASS = {20, 21, 22, 23}        # curved stair glazing between the south and north-east wings [seen]
GLASS_FRONT = {T, 19, 24}       # glazed ground floor, south-east side [seen]
TOWER = 2.0                     # the glazing also takes this much of the two long walls beside the curve
OPEN = 13.0                     # north-east end of the south-east face: ground floor set back behind columns [seen]
RECESS = 3.0


def pt(i):
    return i if isinstance(i, tuple) else PTS[i]


def upper(W, u0, u1):
    """White panel wall, level 2 to the roof, with the dark fascia."""
    W.quad(u0, u1, G, FASCIA, "panel_white", tint=WHITE)
    W.quad(u0, u1, FASCIA, TOP, "metal_panel_h", tint=SLATE)


def bands(W, u0, u1):
    """Six window rows: coloured panels alternating with paired windows, a white ledge under each [seen]."""
    upper(W, u0, u1)
    L = u1 - u0
    n = max(1, round((L - 0.6) / 5.9))
    bay = (L - 0.6) / n
    for k in range(6):
        z0, z1 = G + k * STOREY + 0.95, G + k * STOREY + 2.4
        colour = ORANGE if k >= 4 else YELLOW
        for i in range(n):
            a = u0 + 0.3 + i * bay
            p = bay * 0.42
            W.quad(a, a + p - 0.05, z0, z1, "neutral", off=0.03, tint=colour)
            mid, end = a + p + (bay - p) / 2, a + bay - 0.05
            for b, c in ((a + p, mid - 0.15), (mid + 0.15, end)):
                W.quad(b, c, z0, z1, "glass_pale", off=0.03, tint=(0.78, 0.86, 0.86), fit=True)
            with mt.tier(W.B, "md"):
                W.quad(mid - 0.15, mid + 0.15, z0, z1, "neutral", off=0.03, tint=SLATE)
        with mt.tier(W.B, "md"):
            W.box(u0 + 0.05, u1 - 0.05, z0 - 0.22, z0 - 0.04, 0, 0.32, "white")


def ground_glass(W, u0, u1):
    W.quad(u0, u1, 0.0, G - 0.5, "curtain_clear", fit=False)
    W.quad(u0, u1, G - 0.5, G, "panel_white", tint=WHITE)
    W.quad(u0, u1, SKIRT, 0.0, "concrete_board", tint=STONE, stack=True)


def ground_stone(W, u0, u1, windows=True, blank_end=0):
    W.quad(u0, u1, SKIRT, G, "concrete_board", tint=STONE, stack=True)
    n = int((u1 - u0) // 4.5)
    for i in range(n - blank_end if windows else 0):
        c = u0 + (i + 0.5) * (u1 - u0) / n
        W.quad(c - 1.1, c + 1.1, 1.1, 3.0, "glass_pale", off=0.03, tint=(0.7, 0.78, 0.8), fit=True)


def stair_glass(W, u0, u1):
    W.quad(u0, u1, SKIRT, 0.0, "concrete_board", tint=STONE, stack=True)
    for z0, z1 in [(0.0, G)] + [(G + k * STOREY, G + (k + 1) * STOREY) for k in range(6)]:
        W.quad(u0, u1, z0, z1 - 0.35, "glass_pale", tint=(0.68, 0.78, 0.84), fit=True)
        W.quad(u0, u1, z1 - 0.35, z1, "neutral", tint=SLATE)
    W.quad(u0, u1, G + 6 * STOREY, TOP, "metal_panel_h", tint=SLATE)
    if u1 - u0 > 1.0:
        with mt.tier(W.B, "hi"):
            W.box((u0 + u1) / 2 - 0.05, (u0 + u1) / 2 + 0.05, 0.0, FASCIA, 0, 0.08, "metal_light")


def end_wall(W):
    upper(W, 0, W.L)
    ground_stone(W, 0, W.L, windows=False)
    if W.L >= 4.0:
        for k in range(6):
            z0 = G + k * STOREY + 0.95
            W.quad(W.L / 2 - 0.9, W.L / 2 + 0.9, z0, z0 + 1.45, "glass_pale", off=0.03, tint=(0.78, 0.86, 0.86), fit=True)


def build():
    B = mk.Builder()
    ring = [pt(i) for i in TALL]
    assert mk.area(ring) > 0
    for k, i in enumerate(TALL):
        W = mk.Wall(B, pt(i), pt(TALL[(k + 1) % len(TALL)]))
        if i in GLASS:
            stair_glass(W, 0, W.L)
        elif i not in LONG:
            end_wall(W)
        else:
            u0 = TOWER if i == 24 else 0.0
            u1 = W.L - TOWER if i == 19 else W.L
            if i in (19, 24):
                stair_glass(W, *((u1, W.L) if i == 19 else (0.0, u0)))
            bands(W, u0, u1)
            if i == 24:
                cut = u1 - OPEN
                ground_glass(W, u0, cut)
            elif i == T:
                ground_stone(W, 0, 4.0, windows=False)      # slate at the south end [seen]
                ground_glass(W, 4.0, u1)
            elif i in GLASS_FRONT:
                ground_glass(W, u0, u1)
            elif i == 31:
                ground_stone(W, u0, u1, blank_end=1)        # windowless slate beside the north doors [survey 2026]
                W.quad(u1 - 5.4, u1 - 0.4, 1.8, 2.5, "white", off=0.03, tint=CREAM_SIGN)
                with mt.tier(B, "md"):
                    letters(B, "International House", W.p(u1 - 2.9, 0.045, 1.98), 0.32, right=W.d,
                            tint=(0.2, 0.2, 0.22), max_w=4.6)
            else:
                ground_stone(W, u0, u1)

    # north-east end: set-back glazed ground floor, soffit and columns
    a, b = pt(24), pt(26)
    W = mk.Wall(B, a, b)
    R = mk.Wall(B, W.p(W.L - OPEN, -RECESS, 0)[:2], W.p(W.L, -RECESS, 0)[:2])
    ground_glass(R, 0, R.L)
    mk.Wall(B, W.p(W.L - OPEN, 0, 0)[:2], R.a).quad(0, None, SKIRT, G, "concrete_board", tint=STONE, stack=True)
    mk.Wall(B, R.p(R.L, 0, 0)[:2], b).quad(0, None, SKIRT, G, "concrete_board", tint=STONE, stack=True)
    B.poly(mk.ring([R.a, R.p(R.L, 0, 0)[:2], b, W.p(W.L - OPEN, 0, 0)[:2]]), G - 0.001, "concrete", up=False)
    for u in (W.L - OPEN + 3.5, W.L - OPEN + 8.0, W.L - 0.5):
        x, y = W.p(u, -0.5, 0)[:2]
        with mt.tier(B, "md"):
            mk.prism(B, mk.rect(x, y, 0.55, 0.55, math.degrees(math.atan2(W.d[1], W.d[0]))), SKIRT, G, "concrete", "concrete")

    mk.parapet(B, ring, TOP - 0.3, h=0.3, t=0.3, outer=None, inner="metal_light", cap="grey_mid",
               roof="roof_membrane")

    # low part at the south-east corner [DSM, Esri]
    low = [pt(i) for i in LOW_RING]
    assert mk.area(low) > 0
    for k in range(1, len(low) - 1):                    # the first and closing edges lie on the tall wing
        W = mk.Wall(B, low[k], low[k + 1])
        W.quad(0, None, SKIRT, LOW - 0.5, "concrete_board", tint=STONE, stack=True)
        W.quad(0, None, LOW - 0.5, LOW, "panel_white", tint=WHITE)
    B.poly(low, LOW - 0.002, "roof_gravel")
    return mk.finish(B, CODE)


def main(render=True):
    return KA["run"](CODE, HERE, O, build, TOP, 0, {}, render, name=NAME,
                     levels={"level2_z": G, "roof_z": TOP, "skirt_z": SKIRT})


if __name__ == "__main__":
    main()
