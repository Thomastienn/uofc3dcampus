"""CD (Cascade Hall) exterior on archkit. Sources, tags and gaps: refpack/REFS.md.

Residence of pale buff brick (visible courses) on a sawtooth plan. Each long wall has a white-framed glazed
bay stack between two columns of white windows with teal lintels; south stacks carry open louvres. Pale metal entrance box under a grey-green stair recess.
Facades follow Street View of Jun-Aug 2026, roofs the City aerial of Sep 2026, heights LiDAR 2020.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/<CODE>/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.blend, <CODE>.glb (hi), <CODE>_md.glb, <CODE>_lo.glb, meta.json, renders/.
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
REFS = 2                         # ref1_cd_s (S front), ref2_cd_e (E wing)
# The wall is pale buff brick, sunlit (234, 229, 194), in units of 0.3 x 0.1 m [seen sv_chamfer 2026-08]. cf_brick_buff is far
# darker and a tint only darkens, so this is the library's brick relief on its white sheet, tinted buff in build(). Lo merges
# the white parts into it: on a white sheet they keep their own colours.
BRICK, GLASS, WHITE, METAL = "cf_brick_white", "cf_glass_blue", "cf_trim_white", "cf_metal_white"
ak.LIB[BRICK] = {**ak.LIB["cf_brick_buff"], "base": ak.LIB["cf_roof_white"]["base"], "tile_m": 1.8}
CONC, ROOFM = "cf_concrete_grey", "cf_roof_grey"
LO_MERGE = {CONC: BRICK, WHITE: BRICK, METAL: BRICK}
TEAL, PANEL, STAIR = (0.3, 0.47, 0.55), (0.88, 0.95, 0.93), (0.62, 0.64, 0.54)   # on WHITE: lintels, spandrels, stair cladding
ROOFC = (0.96, 0.95, 0.91)       # neutral grey roof [seen City aerial 2026-09]
ST, N = 2.95, 5                  # storey height, storeys [lidar: roof 15.5 m over datum, floor 0 = datum + 0.4]
ROOF, PAR = ST * N, 0.4          # main roof deck / parapet [lidar peak 15.5]
TOP = ROOF + PAR
LOW = ST * (N - 1)               # the two south end blocks are one storey lower [lidar 12.1 m]
ANNEX = 5.9                      # two-storey north annex, parapet 6.3 [lidar 6.7 m over datum]
SILL, HEAD, BAR = 0.6, 2.35, 1.18    # window opening and its low bar, over the floor [seen sv_chamfer, sv_s_a]
HB = 1.5                         # half width of a bay stack [fitted on sv_main]

SV = {"ent_s": ((-6.2, -22.0, 1.7), (-6.2, -8.9, 1.6), 24.0),     # main entrance [OSM node main, -6.0 -4.5]
      "ent_ne": ((45.0, -5.0, 1.7), (38.1, -2.4, 1.6), 24.0),     # east wing notch [OSM node main, 39.0 0.1]
      "ent_n": ((44.8, 47.0, 1.7), (44.8, 36.9, 1.6), 24.0)}      # north [OSM node entrance=yes, 44.8 36.7]
CAMERAS = {"ref1_cd_s": (((-28.32, -57.39, 0.8), (-1.16, -16.15, 8.6), 47.53), (592, 400)),
           "ref2_cd_e": (((50.7, -26.7, 1.7), (64.4, 10.9, 10.7), 28.0), (768, 432)),
           **{k: (v, (1024, 640)) for k, v in SV.items()}}
VIEWS = {"sv_main": ak.sv_cam(-3.6, -14.2, 2.7, 14.2, 0, 80, (1280, 577)),    # Street View Jun 2026, view-only; fitted
         "sv_chamfer": ak.sv_cam(48.4, -9.2, 2.5, 318.4, 0, 80, (1280, 577)),   # Aug 2026
         "sv_s_a": ak.sv_cam(30.4, -50.3, 2.6, 333, 0, 80, (1280, 577)),       # Aug 2026
         "sv_w_c": ak.sv_cam(-78.3, -8.1, 2.6, 120, 0, 80, (1280, 577)),       # Aug 2026
         "n_high": (((-60.0, 90.0, 45.0), (5.0, 5.0, 5.0), 40.0), (1280, 577)),    # own check of the north side, no photo
         "top": (((0.0, 0.0, 700.0), (0.0, 0.01, 0.0), 190.0), (1024, 740))}


def merged(pts, drop):
    """Ring without the near-collinear vertices in `drop` (two OSM edges that are one wall)."""
    return [p for p in pts if all(abs(p[0] - d[0]) > 0.3 or abs(p[1] - d[1]) > 0.3 for d in drop)]


def near(w, x, y, tol=0.6):
    mx, my = w.p(w.L / 2, 0, 0)[:2]
    return abs(mx - x) < tol and abs(my - y) < tol


def white(K, w, tag, u0, u1, z0, z1, o, rgb=(1, 1, 1)):
    with K.tinted(rgb):
        w.quad(K, tag, WHITE, u0, u1, z0, z1, o=o)


def window(K, w, a, b, z0, z1, us=(), zs=(), wall=BRICK, lintel=True, d=0.1):
    """White-framed window in an empty hole: panes between the bars at `us` and `zs`, brick reveals, a teal steel lintel
    wider than the opening and a pale sill [seen sv_chamfer, sv_s_a]. d = 0: stands on the wall instead."""
    P, t = w.p, (*w.t, 0)
    if d:
        for u, f in ((a, t), (b, tuple(-c for c in t))):
            K.face("hi", wall, [P(u, 0, z0), P(u, -d, z0), P(u, -d, z1), P(u, 0, z1)], f)
        for z, f in ((z1, -1), (z0, 1)):
            K.face("hi", wall, [P(a, 0, z), P(b, 0, z), P(b, -d, z), P(a, -d, z)], (0, 0, f))
    g, m = (-d, 0.12) if d else (0.04, 0)                    # the frame runs behind the brick: md has no reveals
    white(K, w, "md", a - m, b + m, z0 - m, z1 + m, g)
    w.quad(K, "lo_only", GLASS, a + 0.05, b - 0.05, z0 + 0.05, z1 - 0.05, o=0.04)
    es, hs = [a + 0.03, *us, b - 0.03], [z0 + 0.03, *zs, z1 - 0.03]
    for u0, u1 in zip(es, es[1:]):
        for za, zb in zip(hs, hs[1:]):
            w.quad(K, "md", GLASS, u0 + 0.045, u1 - 0.045, za + 0.045, zb - 0.045, o=g + 0.015)
    if lintel:
        with K.tinted(TEAL):
            u0, u1, zl = max(a - 0.15, 0.02), min(b + 0.15, w.L - 0.02), z1 + 0.18
            w.quad(K, "md", WHITE, u0, u1, z1, zl, o=0.07)
            for u, f in ((u0, tuple(-c for c in t)), (u1, t)):
                K.face("hi", WHITE, [P(u, 0, z1), P(u, 0.07, z1), P(u, 0.07, zl), P(u, 0, zl)], f)
            for z, f in ((zl, 1), (z1, -1)):
                K.face("hi", WHITE, [P(u0, 0, z), P(u1, 0, z), P(u1, 0.07, z), P(u0, 0.07, z)], (0, 0, f))
        with K.tinted((0.93, 0.9, 0.8)):
            w.box(K, "hi", WHITE, a - 0.08, b + 0.08, z0 - 0.08, z0, 0.0, 0.07)


def panel(K, w, z0, z1, cols, u0=0.0, u1=None):
    """Brick u0..u1 x z0..z1 around the holes of `cols`: [(a, b, [(za, zb), ...])]; no holes = all open (a bay stack)."""
    for a, b, holes in [*sorted(cols), (w.L if u1 is None else u1, None, [])]:
        w.quad(K, "md", BRICK, u0, a, z0, z1)
        if b is None:
            return
        zs = [z0, *(z for h in holes for z in h), z1] if holes else []
        for za, zb in zip(zs[::2], zs[1::2]):
            w.quad(K, "md", BRICK, a, b, za, zb)
        u0 = b


def bay(K, w, c, nst, first=0, z0=0.0, awn=False, hw=HB):
    """Glazed bay stack, nearly flush with the brick: per storey three lites over three low lites, then a pale spandrel, in
    a white frame [seen sv_chamfer, sv_s_a, sv_w_c 2026-08]. awn: louvres at the storey lines, south faces only."""
    u0, u1, zt = c - hw, c + hw, nst * ST + PAR + 0.02
    w.box(K, "md", WHITE, u0, u1, z0, zt, 0.0, 0.1)
    white(K, w, "lo_only", u0, u1, z0, zt, 0.04, PANEL)
    e = (u0 + 0.1, u0 + 0.1 + 0.24 * (2 * hw - 0.2), u1 - 0.1 - 0.24 * (2 * hw - 0.2), u1 - 0.1)
    for k in range(first, nst):
        f = k * ST
        za = max(f - 0.15, 0.2) if k == 0 or first == 0 else max(f - 0.15, z0 + 0.25)
        w.quad(K, "lo_only", GLASS, u0 + 0.1, u1 - 0.1, za, f + 2.1, o=0.07)
        for a, b in zip(e, e[1:]):
            for q0, q1 in ((za, f + 0.5), (f + 0.57, f + 2.1)):
                w.quad(K, "md", GLASS, a + 0.03, b - 0.03, q0, q1, o=0.115)
        if k < nst - 1:
            white(K, w, "md", u0 + 0.12, u1 - 0.12, f + 2.17, f + ST - 0.22, 0.115, PANEL)
    for u in (u0 + 0.05, e[1], e[2], u1 - 0.05):
        w.box(K, "hi", WHITE, u - 0.03, u + 0.03, z0 + 0.05, nst * ST - 0.75, 0.1, 0.17)
    if awn:
        for k in range(1, nst):
            awning(K, w, u0 - 0.1, u1 + 0.1, k * ST - 0.12)
        awning(K, w, u0 - 0.1, u1 + 0.1, nst * ST + PAR - 0.05)


def awning(K, w, u0, u1, z, out=1.25, drop=0.35, n=6):
    """Open louvre: white blades with gaps, sloping down from the wall, on four arms [seen sv_s_a, sv_main; ref1]."""
    P = w.p
    at = lambda u, s, dz=0.0: P(u, 0.12 + s * out, z - s * drop + dz)
    K.face("lo_only", WHITE, [at(u0, 0), at(u1, 0), at(u1, 1), at(u0, 1)], (0, 0, 1))
    for f in (1, -1):
        for i in range(n):
            s0, s1 = (i + 0.2) / n, (i + 1) / n
            K.face("md", WHITE, [at(u0, s0), at(u1, s0), at(u1, s1), at(u0, s1)], (0, 0, f))
    for i in range(4):
        u = u0 + 0.15 + i * (u1 - u0 - 0.3) / 3
        ak.rod(K, "hi", WHITE, at(u, -0.02, -0.04), at(u, 1, -0.04), 0.03)


def facade(K, w, nst, cols, stack=None, wide=False, first=0, lobby=None, door=False):
    """Brick wall of nst storeys: 1.1 m windows centred at `cols`, a bay stack centred at `stack`. wide: the top storey's outer
    windows run to a teal corner post [seen sv_w_c, ref1]. lobby: this column is a two-storey lobby window [seen ref1, sv_main]. door: the stack stops
    at 2.5 m over a deep notch with a double door [seen sv_chamfer]."""
    z1 = nst * ST + PAR
    z0 = 2.5 if door else 0.0
    w.quad(K, "lo_only", BRICK, 0, w.L, z0, z1)
    if door:
        u0, u1 = stack - HB, stack + HB
        for a, b in ((0, u0), (u1, w.L)):
            w.quad(K, "lo_only", BRICK, a, b, 0, z0)
        ak.entrance(K, w, u0, u1, z=0.0, doors=2, leaf=0.88, head=2.3, top=z0, recess=2.9, glass=GLASS,
                    frame=WHITE, wall=BRICK, stone=CONC)
    gap = [(stack - HB, stack + HB, [])] if stack else []
    zz = lambda k: (k * ST + SILL, k * ST + HEAD)
    split = (nst - 1) * ST if wide else z1
    low = []
    for c in cols:
        a, b = c - 0.55, c + 0.55
        ks = range(first, nst - 1 if wide else nst)
        holes = [zz(k) for k in ks]
        if c == lobby:                                       # wider than the windows above it
            a0, b0 = (0.5, 2.15) if c < w.L / 2 else (w.L - 2.15, w.L - 0.5)
            window(K, w, a0, b0, 0.35, ST + HEAD, us=[a0 + 0.55, b0 - 0.55], zs=[0.35 + i * 0.825 for i in range(1, 6)])
            panel(K, w, 0, 2 * ST, [(a0, b0, [(0.35, ST + HEAD)])], *((0, stack - HB) if c < w.L / 2 else (stack + HB, w.L)))
            holes = holes[2:]
        for za, zh in holes:
            window(K, w, a, b, za, zh, zs=[za - SILL + BAR])
        low.append((a, b, holes))
    if lobby:                                                # the lobby half already has its first two storeys
        half = [(0, stack - HB), (stack + HB, w.L)]
        for i, (a, b) in enumerate(half):
            panel(K, w, 2 * ST if (i == 0) == (lobby < stack) else 0, split, low[i:i + 1], a, b)
    else:
        panel(K, w, 0, split, low + gap)
    if wide:
        za, zh = zz(nst - 1)
        top = []
        for c in cols:
            right = c > w.L / 2
            a, b = (c - 0.55, w.L - 0.28) if right else (0.28, c + 0.55)
            window(K, w, a, b, za, zh, us=[a + 0.55 if right else b - 0.55], zs=[za - SILL + BAR])
            with K.tinted(TEAL):                             # wraps the corner
                w.box(K, "md", WHITE, *((b, w.L + 0.03) if right else (-0.03, a)), za, zh, -0.25, 0.03)
            top.append((a, b, [(za, zh)]))
        panel(K, w, split, z1, top + gap)
    if stack:
        bay(K, w, stack, nst, first=int(door), z0=z0, awn=w.n[1] < -0.9)


def grid_lines(K, w, z0, z1, pitch=1.0, step=ST / 3, rgb=(0.86, 0.87, 0.84)):
    """Pale joint lines of the stair cladding, about 1 m apart both ways [seen sv_main, ref1]."""
    n = max(1, round(w.L / pitch))
    for i in range(1, n):
        white(K, w, "md", i * w.L / n - 0.025, i * w.L / n + 0.025, z0, z1, 0.02, rgb)
    for i in range(1, int((z1 - z0 - 0.1) / step) + 1):
        white(K, w, "md", 0, w.L, z0 + i * step - 0.025, z0 + i * step + 0.025, 0.025, rgb)


def roof(K, ring, z, h, side, rgb=(1, 1, 1)):
    """Parapet with white coping round a grey roof (its own shade of white in lo, which has no roof material to spare)."""
    with K.tinted(rgb):
        ak.parapet(K, ring, z, h, side, WHITE, ROOFM)


def entrance_box(K, w):
    """Main entrance: pale metal box standing out of the stair recess; two pairs of doors under a deep canopy whose soffit rises
    to the front [seen sv_main 2026-06, ref1; plan size from the City aerial 2026-09]."""
    a, b, D, F, zt = 0.45, 5.8, 4.4, 7.6, 4.05               # u span, door plane, canopy front, top
    P, t = w.p, (*w.t, 0)
    nt = tuple(-c for c in t)
    for u, f in ((a, nt), (b, t)):
        K.face("lo", METAL, [P(u, 0, 0), P(u, D, 0), P(u, D, zt), P(u, 0, zt)], f)
        K.face("lo", METAL, [P(u, D, 2.35), P(u, F, 3.1), P(u, F, zt), P(u, D, zt)], f)
    w.quad(K, "lo", METAL, a, b, 3.1, zt, o=F)
    with K.tinted((0.86, 0.87, 0.88)):
        K.face("lo", WHITE, [P(a, D, 2.35), P(b, D, 2.35), P(b, F, 3.1), P(a, F, 3.1)], (0, 0, -1))
    under = lambda u, s: P(u, D + s * (F - D), 2.335 + s * 0.75)
    with K.tinted((0.4, 0.4, 0.38)):                         # panel joints of the soffit, running on up the fascia
        for u in (2.0, 3.5, 5.0):
            K.face("hi", WHITE, [under(u - 0.015, 0), under(u + 0.015, 0), under(u + 0.015, 1), under(u - 0.015, 1)], (0, 0, -1))
            w.quad(K, "hi", WHITE, u - 0.015, u + 0.015, 3.1, zt, o=F + 0.01)
        for s in (0.33, 0.67):
            K.face("hi", WHITE, [under(a, s), under(b, s), under(b, s + 0.01), under(a, s + 0.01)], (0, 0, -1))
    for u in (1.25, 4.25):                                   # lights
        K.face("hi", WHITE, [under(u + x, 0.5 + y) for x, y in ((-0.1, 0.0), (0.0, -0.03), (0.1, 0.0), (0.0, 0.03))], (0, 0, -1))
    ring = [P(u, o, 0)[:2] for u, o in ((a, 0.02), (a, F), (b, F), (b, 0.02))]
    roof(K, ring, zt - 0.15, 0.15, METAL)
    d = ak.walls([P(u, o, 0)[:2] for u, o in ((a, D), (b, D), (b, 0), (a, 0))])[0]
    for u0, u1 in ((0, 0.7), (4.65, d.L)):
        d.quad(K, "lo", METAL, u0, u1, 0, 2.35)
    d.quad(K, "lo", GLASS, 2.55, 2.8, 0, 2.35)               # fixed glass between the pairs
    for u0 in (0.7, 2.8):
        ak.entrance(K, d, u0, u0 + 1.85, z=0.0, doors=2, leaf=0.83, head=2.3, top=2.35, recess=0.0, glass=GLASS,
                    frame=WHITE, wall=METAL, stone=CONC)


def stair_wall(K, w):
    """Stair recess over the entrance: grey-green cladding with a 1 m grid, two window columns [seen sv_main, ref1]."""
    white(K, w, "lo", 0, w.L, 0, TOP, 0.0, STAIR)
    grid_lines(K, w, ST + 1.3, TOP - 0.1)
    w.quad(K, "md", GLASS, 0.1, 4.2, 4.15, 4.9, o=0.05)      # dark strip over the canopy [seen ref1]
    for k in (2, 3, 4):
        for c in (1.2, w.L - 1.2):
            z = k * ST + 0.8
            window(K, w, c - 0.5, c + 0.5, z, z + 1.5, zs=[z + 0.5], lintel=False, d=0.0)
    entrance_box(K, w)


def penthouse(K, ring, z1, out, louvre=None):
    """Stair penthouse in the same cladding; the top metre flares out to the roof edge [seen ref1; aerial 2026-09]."""
    top, zf = ak.offset_ring(ring, out), z1 - 1.3
    with K.tinted(STAIR):
        ak.prism(K, ring, ROOF, zf, WHITE)
        ak.loft(K, "lo", WHITE, ring, zf, top, z1 - 0.3)
        for w in ak.walls(top):
            w.quad(K, "lo", WHITE, 0, w.L, z1 - 0.3, z1)
    for w in ak.walls(ring):
        grid_lines(K, w, ROOF + PAR, zf)
    roof(K, top, z1 - 0.2, 0.2, WHITE)
    if louvre is not None:
        w = ak.walls(top)[louvre]
        awning(K, w, 0.1, w.L - 0.1, z1 - 0.1, out=1.5, drop=0.4)


def side_entrance(K, w, u, wide=2.2):
    """Recessed double glass door on the north side [inferred: no photo]."""
    u0, u1 = u - wide / 2, u + wide / 2
    for a, b, z in ((0, u0, 0), (u1, w.L, 0), (u0, u1, 3.0)):
        w.quad(K, "lo", BRICK, a, b, z, TOP)
    ak.entrance(K, w, u0, u1, z=0.0, doors=2, leaf=0.85, head=2.4, top=3.0, recess=0.4, glass=GLASS,
                frame=WHITE, wall=WHITE, stone=CONC,
                canopy=dict(out=1.8, z=3.3, thick=0.25, mat=CONC, soffit=CONC))


def glazed_end(K, w):
    """Narrow corridor-end wall, glazed over its whole width [W one seen sv_w_c 2026-08; the E twin inferred]."""
    w.quad(K, "md", BRICK, 0, w.L, 0, TOP)                   # behind the glazing, closes the corners
    w.quad(K, "lo_only", BRICK, 0, w.L, 0, TOP)
    bay(K, w, w.L / 2, N, hw=w.L / 2 - 0.02)


def wall(K, w, nst):
    """One footprint edge -> its facade, by length: the plan repeats four wall types [osm]. Which faces are seen: REFS.md."""
    L = w.L
    if near(w, 54.4, 12.1):                                  # short wall with a stack only [seen sv_chamfer, ref2]
        facade(K, w, nst, [], stack=L / 2)
    elif 9.0 < L < 10.5 or near(w, 1.7, -7.0):               # stack between two window columns
        lobby = L - 1.25 if near(w, -14.1, -7.1) else 1.25 if near(w, 1.7, -7.0) else None
        facade(K, w, nst, [1.25, L - 1.25], stack=L / 2, wide=nst == N, lobby=lobby)
    elif near(w, 38.1, -5.0):                                # east wing entrance [seen sv_chamfer, positions fitted]
        facade(K, w, nst, [1.2], stack=6.6, door=True)
    elif nst == N - 1 and 5.0 < L < 5.5:                     # blank, a small vent per storey [seen sv_w_c]
        facade(K, w, nst, [])
        for k in range(nst):
            white(K, w, "hi", L / 2 - 0.35, L / 2 + 0.35, k * ST + 2.1, k * ST + 2.25, 0.02, (0.3, 0.32, 0.33))
    elif L > 5.6:
        facade(K, w, nst, [1.35, L - 1.35], first=2 if near(w, -6.7, 9.1) else 0)
    elif L > 2.85:
        facade(K, w, nst, [L / 2], first=2 if near(w, -2.0, 8.7) else 0)
    elif any(near(w, *q) for q in ((39.1, 0.1), (-37.9, -5.4), (25.2, -5.4))):   # chamfers [E seen sv_chamfer; court: aerial]
        facade(K, w, nst, [L / 2])
    else:
        w.quad(K, "lo", BRICK, 0, L, 0, nst * ST + PAR)      # returns are blank [seen ref1]


def annex(K):
    """Two-storey block behind the stair [seen City aerial 2021-2026; lidar height]. Its facade is [inferred] from the wings."""
    ring = [(-11.9, 9.2), (-0.9, 9.2), (-0.9, 14.1), (-11.9, 14.1)]
    ws = ak.walls(ring)
    facade(K, ws[1], 2, [ws[1].L / 2])
    facade(K, ws[2], 2, [1.35, ws[2].L / 2, ws[2].L - 1.35])
    facade(K, ws[3], 2, [ws[3].L / 2])
    roof(K, ring, ANNEX, PAR, BRICK)


def build():
    K = ak.Kit()
    K.tint[BRICK] = (0.935, 0.88, 0.745)
    K.tint[ROOFM] = ROOFC
    osm = mk.ring(O["osm_footprint"])
    # low end blocks: OSM vertices 13..21 (W) and 61..68 (E), roof one storey down
    west, east = osm[13:22], osm[61:69]
    tall = osm[:14] + osm[21:61] + osm[69:]
    tall = merged(tall, [osm[40], osm[77], osm[96], (23.6, -23.5), (-36.3, -22.8)])
    for lo_ring in (west, east):
        for w in ak.walls(lo_ring):
            if w.n[1] > 0.7:                                 # shared with the tall slab, but for the end that sticks out
                if w.L < 5:
                    w.quad(K, "lo", BRICK, 0, w.L, 0, LOW + PAR)
                elif w.L > 15:
                    w.quad(K, "lo", BRICK, 0, 3.9, 0, LOW + PAR)
                continue
            wall(K, w, N - 1)
        roof(K, lo_ring, LOW, PAR, BRICK)
    for w in ak.walls(tall):
        mx, my = w.p(w.L / 2, 0, 0)[:2]
        if w.n[1] < -0.7 and abs(my + 24.3) < 0.4 and w.L > 10:      # south face above the low blocks
            w.quad(K, "lo", BRICK, 0, w.L, LOW, TOP)
            if mx > 0:                                       # its west end sticks out past the E block
                w.quad(K, "lo", BRICK, 0, east[0][0] - w.p(0, 0, 0)[0] + 0.05, 0, LOW)
        elif near(w, -6.4, -4.5):
            stair_wall(K, w)
        elif near(w, -48.3, -23.1) or near(w, 36.1, -22.9):
            glazed_end(K, w)
        elif abs(my - 36.9) < 0.3 and 41 < mx < 47 and w.n[1] > 0.7:
            side_entrance(K, w, 1.9)
        else:
            wall(K, w, N)
            if near(w, 49.0, 10.1):                          # low glazed box in the notch [seen sv_chamfer, aerial]
                w.box(K, "md", WHITE, 2.65, 5.97, 0, 1.25, 0.0, 1.5)
                for i in range(5):                           # white panels over a low row of glass
                    u = 2.65 + i * 0.664
                    w.quad(K, "md", GLASS, u + 0.04, u + 0.624, 0.08, 0.48, o=1.515)
                    if i:
                        white(K, w, "hi", u - 0.012, u + 0.012, 0.54, 1.2, 1.51, (0.6, 0.62, 0.63))
    roof(K, tall, ROOF, PAR, BRICK)
    annex(K)
    penthouse(K, mk.rect(-6.5, 4.4, 5.6, 7.7), 19.6, 0.6)
    penthouse(K, mk.rect(31.0, 3.3, 4.8, 2.4, -45.0), 20.0, 0.3, louvre=0)
    tri, apex = [(33.6, -2.0), (33.6, -5.4), (36.7, -5.4)], (34.5, -4.4, ROOF + 1.2)       # skylight [seen aerial 2026-09]
    ak.prism(K, tri, ROOF, ROOF + 0.25, WHITE, tag="md")
    for p, q in zip(tri, tri[1:] + tri[:1]):
        K.face("md", GLASS, [(*p, ROOF + 0.25), (*q, ROOF + 0.25), apex], (0, 0, 1))
    for x, y in ((-44.8, 13.7), (-43.3, 8.4), (-44.8, 1.8), (-30.7, 1.2), (-15.3, 1.2), (0.7, 1.2), (16.1, 1.4), (-44.8, -14.7),
                 (31.7, -14.7), (47.0, 26.8), (47.0, 17.4), (39.2, 9.0), (-44.7, -25.7)):   # vents [seen aerial 2026-09]
        z = LOW if y < -24.4 else ROOF
        with K.tinted((0.75, 0.76, 0.78)):
            ak.prism(K, mk.rect(x, y, 0.6, 0.6), z, z + 1.0, METAL, METAL, tag="hi")
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Cascade Hall", storeys=N,
                  notes="Upper-year residence, built 1999. z=0 = main entrance floor (datum + 0.4 m). Heights [lidar]; "
                        "the north faces and the annex facade are [inferred].")


if __name__ == "__main__":
    main()
