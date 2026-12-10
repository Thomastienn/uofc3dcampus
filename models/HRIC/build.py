"""HRIC (Health Research Innovation Centre, Foothills campus) on the archkit pipeline.
Facts, tags and sources: refpack/REFS.md and refs/SOURCES.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/HRIC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).

Slab frame (from OSM way/487856208): s along the long axis (63.7 deg from east, NNE), t across it
towards ESE, origin at the OSM vertex (-36.27, -20.07) on the west face.
Entrances: no OSM entrance nodes exist for HRIC (osm_doors.py lists none), so every door position
is [inferred] from the UCalgary hero photo (N-end glass door [seen]) and from the plan.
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
REFS = 3                         # committable reference photos in refs/
LO_MERGE = {"cf_glass_green": "cf_glass_blue", "cf_glass_clear": "cf_glass_blue",
            "cf_glass_spandrel": "cf_glass_blue", "cf_mullion_silver": "cf_metal_silver",
            "cf_rooftop_mech": "cf_metal_silver"}

TH = math.radians(63.7)
U = (math.cos(TH), math.sin(TH))
NV = (math.sin(TH), -math.cos(TH))
P0 = (-36.27, -20.07)

G1 = 4.5                         # ground storey (colonnade on the west face) [inferred]
BAND = 3.68                      # nine equal bands G1A..04A [seen hero]; roof 37.6 from LiDAR 38.1 top incl. parapet
LV = [0.0] + [G1 + i * BAND for i in range(10)]      # storey floors; LV[10] = bar roof
ROOF = LV[10]                    # 37.62 [lidar 38.1 m incl. parapet]
LOW = LV[8]                      # 30.26: N tip and S end of the C-wing [lidar 30.5 m]
PARA = 0.45
ATR1, ATR2 = 17.2, 22.1          # atrium roofs [lidar 17.1 m; 22.1 m at the N end]
ANNEX = LV[3]                    # 15.54 [lidar 15.3 m]
S_TIP, S_SW, S_ATR = 76.0, -46.0, 64.0
HEIGHT = 41.5                    # top of the exhaust stacks [lidar 41.5 m]
GREY = (0.78, 0.80, 0.84)
BLUE, GREEN, CLEAR = "cf_glass_blue", "cf_glass_green", "cf_glass_clear"
MUL, PANEL, ROOFM = "cf_mullion_silver", "cf_metal_silver", "cf_roof_gravel"


def sc(p):
    return (p[0] - P0[0]) * U[0] + (p[1] - P0[1]) * U[1]


def st(s, t):
    return (P0[0] + U[0] * s + NV[0] * t, P0[1] + U[1] * s + NV[1] * t)


def srect(s0, s1, t0, t1):
    return mk.ring([st(s0, t0), st(s1, t0), st(s1, t1), st(s0, t1)])


def clip(ring, c, ge):
    """Keep the part of ring with s >= c (ge) or s <= c; CCW is kept."""
    out, n = [], len(ring)
    for i in range(n):
        a, b = ring[i], ring[(i + 1) % n]
        fa, fb = (sc(a) - c) * (1 if ge else -1), (sc(b) - c) * (1 if ge else -1)
        if fa >= 0:
            out.append(a)
        if fa * fb < 0:
            k = fa / (fa - fb)
            out.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
    return out


def find(ws, p):
    """(wall, u) nearest to point p."""
    def d(w):
        u = max(0, min(w.L, (p[0] - w.a[0]) * w.t[0] + (p[1] - w.a[1]) * w.t[1]))
        q = w.p(u, 0, 0)
        return math.hypot(q[0] - p[0], q[1] - p[1]), u
    w = min(ws, key=lambda w: d(w)[0])
    return w, d(w)[1]


def shifted(w, d):
    """Same wall d metres further in (colonnade plane)."""
    return ak.Wall(w.p(0, -d, 0)[:2], w.p(w.L, -d, 0)[:2])


def cut_at(w, c):
    return abs(sc(w.a) - c) < 0.05 and abs(sc(w.p(w.L, 0, 0)) - c) < 0.05


# ---- wall treatments ------------------------------------------------------------------------
def glass(K, w, z0, z1, u0, u1, mat, mull=1.5, hole=None, floors=True):
    """Curtain wall with a dark spandrel band over each floor line; `hole` = (u0, u1, top) left empty."""
    sp = [(f - 0.5, f + 0.5) for f in LV[1:10] if z0 < f - 0.5 and f + 0.5 < z1] if floors else []
    if floors and z1 > ROOF - 1:
        sp.append((z1 - PARA - 0.5, z1))
    segs = [(u0, u1, z0)] if not hole else [(u0, hole[0], z0), (hole[1], u1, z0), (hole[0], hole[1], hole[2])]
    for a, b, z in segs:
        if b - a > 0.05:
            ak.curtain(K, w, z, z1, mat, MUL, a, b, mullion=mull, spandrels=[s for s in sp if s[0] > z])


def panel(K, w, z0, z1, u0, u1, mat=BLUE):
    """Grey metal panel wall with a strip window per storey [inferred]."""
    bands = [(LV[i] + 0.9, LV[i + 1] - 0.7) for i in range(10) if LV[i] >= z0 - 0.01 and LV[i + 1] <= z1 + 0.01]
    ak.punched(K, w, z0, z1, PANEL, [(u0 + 0.6, u1 - 0.6, a, b) for a, b in bands], mat,
               mullion=3.0, frame=MUL, u0=u0, u1=u1)


def tile(K, w, roof, zb=0.0, hole=None, colonnade=False):
    """Facade of one bar wall by its outward direction [seen hero N and W; E, S inferred]."""
    top = roof + PARA
    nu, nv = w.n[0] * U[0] + w.n[1] * U[1], w.n[0] * NV[0] + w.n[1] * NV[1]
    s0, s1 = sc(w.a), sc(w.p(w.L, 0, 0))
    if w.L < 1.5:                                               # 1 m jog in the OSM ring
        w.quad(K, "lo", PANEL, 0, w.L, zb, top)
        return
    if nu > 0.7:
        kinds = [(0, w.L, "blue")]
    elif nv < -0.7:
        cuts = sorted({0, w.L, *[(c - s0) / (s1 - s0) * w.L for c in (S_TIP, S_ATR) if (c - s0) * (c - s1) < 0]})
        kinds = [(a, b, "blue" if sc(w.p((a + b) / 2, 0, 0)) > S_TIP else "panel"
                  if sc(w.p((a + b) / 2, 0, 0)) > S_ATR else "green") for a, b in zip(cuts, cuts[1:])]
    else:
        kinds = [(0, w.L, "panel")]
    for a, b, k in kinds:
        if k == "panel":
            panel(K, w, zb, top, a, b)
            continue
        mat = BLUE if k == "blue" else GREEN
        col = colonnade and k == "green"
        if col:                                                 # ground colonnade, 1.5 m recess, columns every 9 m [seen hero]
            w2 = shifted(w, 1.5)
            glass(K, w2, 0, G1, a, b, CLEAR, 2.0, floors=False, hole=hole)
            for u in [x for x in (13.5 + 9 * i for i in range(8)) if a + 1 < x < b - 1]:
                w.box(K, "md", PANEL, u - 0.3, u + 0.3, 0, G1, -1.5, 0.0, back=True)
            w.box(K, "lo", PANEL, a, b, G1 - 0.15, G1, -1.5, 0.0, bottom="cf_metal_silver")
        else:
            glass(K, w, 0, G1, a, b, CLEAR, 2.0, floors=False, hole=hole if k != "panel" and not colonnade else None)
        glass(K, w, G1, top, a, b, mat, 1.5 if k == "blue" else 3.0)


def bar_east(K, w, ring_top):
    """Bar wall above the annex and atrium roofs (t = 28.8)."""
    s0, s1 = sc(w.a), sc(w.p(w.L, 0, 0))
    u_of = lambda s: (s - s0) / (s1 - s0) * w.L
    for sa, sb, z in ((-99, 15.0, ANNEX), (15.0, S_ATR, ATR1), (S_ATR, S_TIP, ATR2)):
        a, b = max(0, u_of(max(sa, s0))), min(w.L, u_of(min(sb, s1)))
        if b - a > 0.5:
            panel(K, w, z, ring_top, a, b)


def build():
    K = ak.Kit()
    K.tint[PANEL] = GREY
    bar = mk.ring([(-58.12, -66.54), (-36.68, -77.24), (-31.07, -65.47), (-25.79, -67.82),
                   (-10.81, -35.72), st(-2.8, 28.8), (24.96, 38.77), (26.18, 41.36), (21.28, 43.56),
                   (23.24, 47.52), (15.32, 52.31), (5.43, 59.45), (2.99, 54.67), (1.03, 55.31),
                   (-36.27, -20.07), (-37.31, -23.31)])
    main = clip(clip(bar, S_SW, True), S_TIP, False)
    tip, sw = clip(bar, S_TIP, True), clip(bar, S_SW, False)
    ent = {}

    # --- N tip: low block with the glass N end and the main entrance (wall 5) [seen hero, u inferred]
    wt = ak.walls(tip)
    w5, u5 = find(wt, (23.24 - 5.5, 47.52 + 3.3))
    for w in wt:
        if cut_at(w, S_TIP):
            continue
        tile(K, w, LOW, hole=(4.1, 5.3, 3.8) if w is w5 else None)
    # single leaf, thin silver frame, flush, no canopy/steps/opener post [seen hero uc_hero.jpg 2015-03-02, view-only]
    ak.entrance(K, w5, 4.1, 5.3, doors=1, leaf=0.95, head=2.4, top=3.8, recess=0.05, glass=CLEAR, frame=MUL)
    ent["N"] = (w5, 4.7)  # u [inferred]; door [seen hero]
    ak.parapet(K, tip, LOW, PARA, PANEL, PANEL, ROOFM)

    # --- main bar, nine upper bands
    wm = ak.walls(main)
    for w in wm:
        if cut_at(w, S_TIP):
            panel(K, w, LOW, ROOF + PARA, 0, w.L)
        elif cut_at(w, S_SW):
            panel(K, w, LOW, ROOF + PARA, 0, w.L)
        elif abs(w.n[0] * NV[0] + w.n[1] * NV[1]) > 0.7 and w.n[0] * NV[0] + w.n[1] * NV[1] > 0 and w.L > 60:
            bar_east(K, w, ROOF + PARA)
        else:
            west_main = w.L > 60 and w.n[0] * NV[0] + w.n[1] * NV[1] < -0.7
            hole = (24.2, 27.8, 3.8) if west_main else None
            tile(K, w, ROOF, hole=hole, colonnade=west_main)
            if west_main:                                       # W colonnade door at s ~ 50 [inferred]
                ak.entrance(K, shifted(w, 1.5), 24.2, 27.8, doors=2, leaf=0.95, head=2.4, top=3.8, recess=0.3,
                            glass=CLEAR, frame=MUL, opener=(28.4, 0.8))
                ent["W"] = (w, 26.0)
    ak.parapet(K, main, ROOF, PARA, PANEL, PANEL, ROOFM)

    # --- S end of the C-wing, low
    for w in ak.walls(sw):
        if not cut_at(w, S_SW):
            tile(K, w, LOW)
    ak.parapet(K, sw, LOW, PARA, PANEL, PANEL, ROOFM)

    # --- SE annex (GB00B) [plan]: storefront ground, panel above; roof 15.3 [lidar]
    anx = mk.ring([(-10.81, -35.72), (11.23, -46.77), (19.08, -30.49), (10.45, -26.39), st(15.0, 28.8), st(-2.8, 28.8)])
    for w in ak.walls(anx)[:4]:
        panel(K, w, 0, ANNEX + 0.4, 0, w.L)
    ak.parapet(K, anx, ANNEX, 0.4, PANEL, PANEL, ROOFM)

    # --- atrium E of the bar: clear glass walls, membrane roof, two skylight strips [seen aerial]
    atr = mk.ring([(10.45, -26.39), (38.87, 32.92), (36.0, 33.97), (24.96, 38.77), st(15.0, 28.8)])
    a1, a2 = clip(atr, S_ATR, False), clip(atr, S_ATR, True)
    for ring, roof in ((a1, ATR1), (a2, ATR2)):
        for w in ak.walls(ring):
            cs = [c for c in (S_ATR, 15.0) if cut_at(w, c)]
            m = w.p(w.L / 2, 0, 0)
            if abs((m[0] - P0[0]) * NV[0] + (m[1] - P0[1]) * NV[1] - 28.8) < 0.6:
                continue                                        # shared with the bar
            if cs and ring is a1 and cs[0] == S_ATR:
                continue                                        # inside the taller N end
            zb = ANNEX if cs and cs[0] == 15.0 else ATR1 if cs else 0.0
            east = w.L > 30 and w.n[0] * NV[0] + w.n[1] * NV[1] > 0.7
            if east and ring is a1:
                _, u = find([w], st(40.0, 44.7))
                hole = (u - 1.9, u + 1.9, 3.8)
                glass(K, w, zb, roof + 0.3, 0, w.L, CLEAR, 2.0, hole=hole, floors=False)
                ak.entrance(K, w, hole[0], hole[1], doors=2, leaf=0.95, head=2.4, top=3.8, recess=0.3,
                            glass=CLEAR, frame=MUL,
                            canopy=dict(out=2.4, z=4.2, fascia=0.3, u=(hole[0] - 0.5, hole[1] + 0.5),
                                        cols=[hole[0] - 0.3, hole[1] + 0.3], mat=PANEL), opener=(hole[1] + 0.6, 1.0))
                ent["E"] = (w, u)
            else:
                glass(K, w, zb, roof + 0.3, 0, w.L, CLEAR, 2.0, floors=False)
        ak.parapet(K, ring, roof, 0.3, PANEL, PANEL, ROOFM)
    for t0 in (32.0, 38.5):                                     # two skylight strips, top 18.7 [lidar]
        ak.skylight(K, srect(17.0, 60.0, t0, t0 + 3.0), ATR1, 1.5, CLEAR, PANEL)

    # --- roof: stair/elevator penthouses [plan P1, tops lidar] and lab exhaust stacks [seen ref1, positions inferred]
    for s0, s1, t0, t1, z0, z1 in ((80.5, 86.5, 4.0, 22.0, LOW, 36.1), (-8.0, -1.0, 4.0, 20.0, ROOF, 39.9),
                                   (-48.0, -42.0, 4.0, 18.0, LOW, 33.5)):
        ak.prism(K, srect(s0, s1, t0, t1), z0, z1, PANEL, PANEL)
    for s in (12, 16, 20, 24, 44, 48, 52, 56):
        ak.prism(K, srect(s, s + 0.9, 13.0, 13.9), ROOF, HEIGHT, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    for s, t in ((30, 8), (36, 20), (4, 6)):                    # rooftop mechanical boxes [inferred]
        ak.prism(K, srect(s, s + 3.0, t, t + 2.5), ROOF, ROOF + 1.6, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    return K, ent


def cams(ent):
    def eye(k, du, out):
        w, u = ent[k]
        return ((w.p(u + du, out, 1.7), w.p(u, 0, 1.6), 24.0), (1024, 640))
    return {f"ent_{k}": eye(k, d, o) for k, d, o in (("N", 3.5, 11.0), ("W", 3.0, 12.0), ("E", 3.0, 12.0))}


def main(render=True):
    K, ent = build()
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams(ent), render,
                  views={"vo_hero": (((-25.0, 95.0, 1.7), (8.0, 35.0, 17.0), 20.0), (1024, 410))},
                  name="Health Research Innovation Centre", storeys="G1 + 9 bands (G1A..04A)",
                  notes="Foothills campus; slab frame 63.7 deg from east; door positions inferred (no OSM entrance nodes)")


if __name__ == "__main__":
    main()
