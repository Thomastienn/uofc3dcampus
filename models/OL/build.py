"""OL (Olympus Hall) on the archkit pipeline. Sources and tags: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/OL/build.py")["main"]()

1988 athletes'-village residence: zigzag of four wings on one OSM ring (way/25619421, ODbL). Remade 2026-12-21
from Street View of Aug 2026 and the City aerial of Sep 2026: each wall piece that steps forward is tan brick over its
full height and carries cream three-sided bays under low gablets, with a narrow slot between two bays; the pieces
that step back are tan stucco over a brick ground floor, two-lite windows in flat cream surrounds [seen].
z = 0 is the floor at the main entrance, about 0.3 m over the LiDAR datum. Storey 2.75 m [seen, scaled on the wall corners].
Roof [lidar 2020, seen aerial 2026]: slopes of 0.225 falling from one ridge line to eaves that follow the zigzag of the
walls, ridges 8.9 (2-storey wings), 11.6 (3 storeys), 14.2 (4-storey north block), gable walls at the level steps,
from wall corner to wall corner.
Entrances:
  E1 main doors, OSM entrance=yes at (9.0, 20.0): glazed screen across the mouth of the notch between the middle wing
     and the north block, 1.4 m in front of the node, under an open barrel-arched porch on two round posts that runs
     6.5 m out over the path [seen sv Aug 2026, aerial]. The older build had the porch on the east wall and a second,
     guessed door here: photos and aerial show one entrance.
  E3 OSM entrance=yes at (-26.0, -19.2): single door in the inner corner at the west end of the SW wing, under a hipped
     tiled canopy [seen sv Aug 2026], 2.5 m along the wall from the node.
  (OSM entrance at (23.5, 62.1), access=private, is 19 m off the footprint: not modelled.)
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402


from footing import drop_fn, foot  # noqa: E402  exposed foundation down to the drawn ground [lidar]

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
DROP = drop_fn(O["centroid_latlon"])
REFS = 1                          # refs/ref1_ol_e.jpg (KartaView, CC BY-SA)
# photo camera of ref1 fitted to the wall corners (rms 6 px of 768); the KartaView GPS fix is 10 m further out
_x, _y, _h = 27.2, 16.9, math.radians(235.85)
CAMERAS = {"ref1_ol_e": (((_x, _y, 2.5), (_x + 30 * math.sin(_h), _y + 30 * math.cos(_h), 3.26), 17.2), (768, 432)),
           "ent_porch": (((24.0, 14.5, 1.7), (13.0, 18.2, 2.2), 28.0), (1024, 640)),
           "ent_sw": (((-37.5, -12.5, 1.7), (-28.0, -21.6, 2.0), 30.0), (1024, 640))}
VIEWS = {  # view-only photos; vertical fov 82 and positions fitted to the wall corners in the two porch photos
    "sv_porch_E1": ak.sv_cam(26.8, 21.2, 2.9, 230.5, 0, 82, (1024, 461)),
    "sv_porch_E1_close": ak.sv_cam(23.9, 11.6, 2.6, 273.4, 0, 82, (1024, 461)),
    "sv_E3_diag": ak.sv_cam(-37.7, -9.0, 2.5, 120, 0, 80, (1024, 461)),
    "sv_E2_from_NW": ak.sv_cam(-6.8, 38.2, 2.7, 139, 0, 80, (1024, 461)),
    "sv_north_block_N": ak.sv_cam(-6.8, 38.2, 2.7, 200, 0, 80, (1024, 461)),
    "roof_close": (((26, -34, 24), (2, -6, 6), 35.0), (1024, 640)),
    "aerial": (((0, -4, 700), (0, -3.999, 0), 35 * 700 / 108), (830, 1024))}
BRICK, STUCCO, CREAM, ROOF, GLASS = "cf_brick_buff", "cf_stucco", "cf_precast_cream", "cf_roof_grey", "cf_glass_dark"
FRAME, CONC = "cf_mullion_bronze", "cf_concrete_grey"
LO_MERGE = {BRICK: CREAM, STUCCO: CREAM, CONC: CREAM, FRAME: GLASS}
TINT = {BRICK: (0.93, 0.95, 0.94), STUCCO: (0.95, 0.9, 0.8), ROOF: (0.89, 0.85, 0.79)}
LO_TINT = {BRICK: (0.79, 0.73, 0.63), STUCCO: (0.96, 0.93, 0.86)}   # the same two colours on the cream of the lo tier
FASCIA = (0.74, 0.66, 0.6)                    # brown metal edge, on the roof material [seen]
BAY = (1.0, 0.98, 0.89)                       # pale yellow cream: (239,237,199) in the photo [seen sv_porch_E1_close]
PEDIMENT = (1.0, 0.95, 0.79)                  # gablet and porch fronts are yellower than the bays [seen]
SLOT = (0.88, 0.86, 0.84)                     # the slots between two bays: the same tan brick, a little darker [seen sv_porch_E1_close]
SURROUND, BLIND = (1.0, 0.96, 0.84), (0.6, 0.63, 0.61)   # window surrounds; panes with a pale blind drawn [seen]

# --------------------------------------------------------------------- ROOF ----
ST, SLOPE, OVER = 2.75, 0.225, 0.6
BASE = 2.6                                    # top of the brick ground floor [seen]
A, B, C, D, E = (-23.6, -27.7), (-6.4, -36.5), (11.9, -4.9), (-3.85, 22.4), (18.6, 35.35)   # ridge line [seen aerial]
RIDGE = {"low": 8.9, "mid": 11.6, "high": 14.2}
STOREYS = {"low": 2, "mid": 3, "high": 4}
END_T, END_DROP = -2.5, 1.4                   # SW end: a lower hip starts here (m along the ridge from A) [lidar, seen sv_E3_diag, aerial]


def unit(a, b):
    d = math.dist(a, b)
    return (b[0] - a[0]) / d, (b[1] - a[1]) / d


def dot(p, o, d):
    return (p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1]


def slopes(a, b, top, before=None, after=None):
    """The two roof slopes of ridge a-b -> [([keep functions], z function)]; mitred against the ridges before and after."""
    d, ends = unit(a, b), []
    for v, o, sgn in ((a, before, 1), (b, after, -1)):
        if o:
            e = unit(v, o)
            f = (d[0] * sgn - e[0], d[1] * sgn - e[1])      # normal of the mitre line, pointing to this ridge
            ends.append(lambda p, v=v, f=f: dot(p, v, f))
    return [([lambda p, n=n: dot(p, a, n), *ends], lambda p, n=n: top - SLOPE * dot(p, a, n))
            for n in ((-d[1], d[0]), (d[1], -d[0]))]


_d = unit(A, B)
_along = lambda p: dot(p, A, _d)              # metres along the SW ridge
_hip = lambda p: RIDGE["low"] - END_DROP + SLOPE * (_along(p) - END_T)
_low = slopes(A, B, RIDGE["low"], after=C)
REGIONS = {
    "low": [([*k, lambda p: _along(p) - END_T], z) for k, z in _low] + slopes(B, C, RIDGE["low"], before=A)
           + [([*k, lambda p: END_T - _along(p), lambda p, z=z: _hip(p) - z(p)], z) for k, z in _low]
           + [([lambda p: END_T - _along(p), *[lambda p, z=z: z(p) - _hip(p) for _, z in _low]], _hip)],
    "mid": slopes(B, C, RIDGE["mid"], after=D) + slopes(C, D, RIDGE["mid"], before=B),
    "high": slopes(C, D, RIDGE["high"], after=E) + slopes(D, E, RIDGE["high"], before=C)}


def roof_z(level, p):
    return max(REGIONS[level], key=lambda r: min(k(p) for k in r[0]))[1](p)


def clip(ring, keep):                         # Sutherland-Hodgman against one half-plane
    out = []
    for a, b in zip(ring, ring[1:] + ring[:1]):
        ka, kb = keep(a), keep(b)
        if ka >= 0:
            out.append(a)
        if ka * kb < 0:
            t = ka / (ka - kb)
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


def profile(level, a, b, n=40):
    """Roof height over the line a-b -> [(t, z)]: the ends and the kinks."""
    q = [(i / n, roof_z(level, (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))) for i in range(n + 1)]
    return [q[0], *[q[i] for i in range(1, n) if abs(q[i - 1][1] - 2 * q[i][1] + q[i + 1][1]) > 0.004], q[-1]]


def uphill(z, p):                             # unit vector up a slope
    return tuple((z((p[0] + e[0], p[1] + e[1])) - z(p)) / SLOPE for e in ((1, 0), (0, 1)))


def courses(K, poly, z, pitch=0.8, width=0.09):
    """Tile courses along a slope: dark lines, one for every second course of the real roof [seen aerial Sep 2026]."""
    g = uphill(z, poly[0])
    t = (-g[1], g[0])
    q = [(dot(p, (0, 0), t), dot(p, (0, 0), g)) for p in poly]
    lo, hi = min(s for _, s in q), max(s for _, s in q)
    with K.tinted((0.87, 0.86, 0.85)):
        for k in range(1, int((hi - lo) / pitch) + 1):
            s = lo + k * pitch
            us = sorted(a[0] + (b[0] - a[0]) * (s - a[1]) / (b[1] - a[1]) for a, b in zip(q, q[1:] + q[:1]) if (a[1] > s) != (b[1] > s))
            for u0, u1 in zip(us[::2], us[1::2]):
                if u1 - u0 > 0.5:
                    c = [(t[0] * u + g[0] * v, t[1] * u + g[1] * v) for u, v in ((u0, s), (u1, s), (u1, s + width), (u0, s + width))]
                    K.face("hi", ROOF, [(*p, z(p) + 0.035) for p in c], (0, 0, 1))


def roofs(K, ring, off):
    # at a level step both roofs meet over the line between the two wall corners, so the gable wall closes on both sides
    parts = {"low": off[65:] + off[:16] + [ring[15], ring[65]], "mid": off[15:31] + [ring[30], ring[59]] + off[59:66] + [ring[65], ring[15]],
             "high": off[30:60] + [ring[59], ring[30]]}
    for level, poly in parts.items():
        for keeps, z in REGIONS[level]:
            r = poly
            for k in keeps:
                r = clip(r, k)
            if len(r) > 2:
                K.face("lo", ROOF, [(*p, z(p)) for p in r], (0, 0, 1))
                courses(K, r, z)
        for i in range(len(ring)):            # eave: fascia and soffit follow the zigzag
            if level_of(i) != level:
                continue
            j = (i + 1) % len(ring)
            w, f = ak.Wall(ring[i], ring[j]), ak.Wall(off[i], off[j])
            pr = profile(level, off[i], off[j])
            for (t0, z0), (t1, z1) in zip(pr, pr[1:]):
                with K.tinted(FASCIA):
                    K.face("lo", ROOF, [f.p(t0 * f.L, 0, z0 - 0.35), f.p(t1 * f.L, 0, z1 - 0.35), f.p(t1 * f.L, 0, z1), f.p(t0 * f.L, 0, z0)], (*f.n, 0))
                    K.face("md", ROOF, [f.p(t0 * f.L, 0, z0 - 0.35), f.p(t1 * f.L, 0, z1 - 0.35), w.p(t1 * w.L, 0, z1 - 0.35), w.p(t0 * w.L, 0, z0 - 0.35)], (0, 0, -1))
    for hi, lo, i, j in (("high", "mid", 59, 30), ("mid", "low", 65, 15)):   # gable walls at the level steps
        a, b = ring[i], ring[j]
        w = ak.Wall(a, b)
        top = profile(hi, a, b)
        plain(K, STUCCO, [w.p(t * w.L, 0, z - 0.1) for t, z in profile(lo, a, b)] + [w.p(t * w.L, 0, z) for t, z in top[::-1]], w)
        rake(K, w, top)
        for p, q in ((off[i], a), (b, off[j])):    # ends of the two eaves, from the wall corner out
            rake(K, ak.Wall(p, q), profile(hi, p, q), 0.36)
            rake(K, ak.Wall(q, p), profile(lo, q, p), 0.36, 0.0)
    c = (A[0] + _d[0] * END_T, A[1] + _d[1] * END_T)
    s = END_DROP / SLOPE
    w = ak.Wall((c[0] - _d[1] * s, c[1] + _d[0] * s), (c[0] + _d[1] * s, c[1] - _d[0] * s))
    z = RIDGE["low"]
    plain(K, STUCCO, [w.p(0, 0, z - END_DROP), w.p(w.L, 0, z - END_DROP), w.p(s, 0, z)], w)
    rake(K, w, [(0, z - END_DROP), (0.5, z), (1, z - END_DROP)])


def rake(K, w, top, h=0.3, o=0.05):
    with K.tinted(FASCIA):
        for (t0, z0), (t1, z1) in zip(top, top[1:]):
            K.face("md", ROOF, [w.p(t0 * w.L, o, z0 - h), w.p(t1 * w.L, o, z1 - h), w.p(t1 * w.L, o, z1 + 0.03), w.p(t0 * w.L, o, z0 + 0.03)], (*w.n, 0))


def roof_details(K, off):
    """Tile strips meet in raised seams at each step of the wall; light ventilators [seen aerial Sep 2026]."""
    for i, i1, kind in FACES:
        if kind == "bays":
            for v in (i, i1):
                level, p = level_of(i), off[v]
                n = max(REGIONS[level], key=lambda r: min(k(p) for k in r[0]))
                g = uphill(n[1], p)
                s = 0.0
                while min(k((p[0] + g[0] * (s + 0.25), p[1] + g[1] * (s + 0.25))) for k in n[0]) > 0 and s < 12:
                    s += 0.25
                q = (p[0] + g[0] * s, p[1] + g[1] * s)
                with K.tinted((0.72, 0.7, 0.68)):
                    ak.rod(K, "hi", ROOF, (*p, n[1](p) + 0.03), (*q, n[1](q) + 0.03), 0.07)
    a, b, c, t = [(x, y, roof_z("low", (x, y)) - 0.05 + h) for x, y, h in ((-15.0, -27.3, 0), (-12.3, -28.5, 0), (-15.0, -30.7, 0), (-13.5, -27.9, 1.1))]
    K.face("hi", STUCCO, [a, b, t], (0.4, 0.9, 0))        # small dormer on the SW wing [seen aerial; height inferred]
    for q in ((b, c, t), (c, a, t)):
        K.face("hi", ROOF, q, (0, 0, 1))
    for x, y in VENTS:
        level = "high" if dot((x, y), (-6.62, 11.6), (-0.481, 0.877)) > 0 or y > 19 else "low" if dot((x, y), (1.67, -7.79), (0.527, 0.85)) < 0 else "mid"
        n = max(REGIONS[level], key=lambda r: min(k((x, y)) for k in r[0]))
        g = uphill(n[1], (x, y))
        w = ak.Wall((x + g[1] * 0.65 - g[0] * 0.15, y - g[0] * 0.65 - g[1] * 0.15), (x - g[1] * 0.65 - g[0] * 0.15, y + g[0] * 0.65 - g[1] * 0.15))
        z = n[1]((x, y))
        with K.tinted((0.86, 0.85, 0.8)):
            w.box(K, "hi", CREAM, 0, w.L, z - 0.1, z + 0.14, -0.3, 0)


# roof ventilators, read off the aerial and moved back for its lean (2 m on the north block, 0.7 m on the middle wings)
VENTS = [(-3.9, 31.4), (-6.9, 29.7), (-0.6, 26.7), (3.2, 35.3), (7.0, 37.5), (8.6, 31.4), (4.8, 29.2), (12.4, 33.5), (16.0, 35.7),
         (17.2, 33.6), (13.4, 31.7), (9.5, 29.5), (1.8, 24.9), (8.4, 22.3), (13.5, 25.5), (19.5, 28.7), (-3.2, 21.4), (-1.8, 19.2),
         (6.0, 11.8), (3.9, 11.0), (-3.0, 9.8), (6.2, 6.7), (8.5, 2.8), (10.2, 3.6), (15.0, 6.7), (19.9, -2.3), (10.0, -6.2),
         (12.0, -7.2), (1.8, -20.7), (0.3, -23.1), (2.0, -24.2), (-0.4, -28.1), (-7.6, -24.2),
         (-12.2, -24.9), (-17.9, -21.1), (-20.6, -26.6), (-21.6, -28.4), (-15.8, -31.9)]

# ------------------------------------------------------------------ FACADES ----
# (first ring vertex, last, kind): "bays" = brick piece with bays; "flat" = stucco over brick; "side" = return of a brick piece
FACES = [(0, 1, "flat"), (1, 2, "flat"), (2, 3, "flat"), (3, 4, "side"), (4, 5, "bays"), (5, 6, "side"), (6, 7, "flat"), (7, 8, "flat"),
         (8, 9, "flat"), (9, 10, "flat"), (10, 11, "flat"), (11, 12, "flat"), (12, 13, "side"), (13, 14, "bays"), (14, 15, "side"),
         (15, 16, "flat"), (16, 17, "flat"), (17, 20, "flat"), (20, 21, "flat"), (21, 22, "side"), (22, 23, "bays"), (23, 24, "side"),
         (24, 25, "flat"), (25, 26, "side"), (26, 28, "bays"), (28, 29, "notch"), (29, 30, "notch"), (30, 32, "notch"), (32, 33, "side"),
         (33, 35, "bays"), (35, 36, "side"), (36, 37, "flat"), (37, 38, "flat"), (38, 39, "flat"), (39, 40, "flat"), (40, 41, "flat"),
         (41, 42, "flat"), (42, 43, "flat"), (43, 44, "flat"), (44, 45, "flat"), (45, 46, "side"), (46, 48, "bays"), (48, 49, "side"),
         (49, 50, "ribbon"), (50, 51, "flat"), (51, 55, "flat"), (55, 58, "flat"), (58, 59, "flat"), (59, 60, "side"), (60, 61, "bays"),
         (61, 62, "side"), (62, 64, "flat"), (64, 65, "flat"), (65, 66, "side"), (66, 67, "bays"), (67, 68, "side"), (68, 69, "flat"),
         (69, 70, "side"), (70, 71, "bays"), (71, 72, "side"), (72, 73, "flat"), (73, 74, "flat"), (74, 75, "side"), (75, 76, "bays"),
         (76, 77, "side"), (77, 78, "flat"), (78, 81, "door"), (81, 82, "flat"), (82, 83, "wide"), (83, 84, "flat"), (84, 0, "flat")]
SW_DOOR = (3.95, 5.25)                        # u on face 78-81 [seen sv_E3_diag]


def level_of(i):
    return "low" if i < 15 or i >= 65 else "high" if 30 <= i < 59 else "mid"


class NoLo:
    """Kit that drops the lo_only faces: ak.punched joins the windows of a row into one band there."""
    def __init__(self, K):
        self.K = K

    def face(self, tag, *a):
        if tag != "lo_only":
            self.K.face(tag, *a)


def plain(K, mat, pts, w):
    """Blank wall patch: the real material in md and hi, its colour on the cream in lo."""
    K.face("md", mat, pts, (*w.n, 0))
    with K.tinted(LO_TINT[mat]):
        K.face("lo_only", CREAM, pts, (*w.n, 0))


def pane(K, w, u0, u1, z0, z1, o):
    x, y, _ = w.p(u0, 0, 0)
    if int(abs(7.3 * x + 3.1 * y + 5.7 * z0)) % 5 < 2:    # about 2 in 5 panes show a blind; which ones changes daily
        with K.tinted(BLIND):
            w.quad(K, "md", CREAM, u0, u1, z0, z1, o)
    else:
        w.quad(K, "md", GLASS, u0, u1, z0, z1, o)


def panes(K, w, u0, u1, z0, z1, o, parts):
    """Frame-coloured back sheet with glass panes on it; parts = relative pane widths."""
    f, s = 0.07, sum(parts)
    K.face("md", FRAME, [w.p(u0, o, z0), w.p(u1, o, z0), w.p(u1, o, z1), w.p(u0, o, z1)], (*w.n, 0))
    u = u0
    for p in parts:
        e = u + (u1 - u0) * p / s
        pane(K, w, u + f * 0.75, e - f * 0.75, z0 + f, z1 - f, o + 0.035)
        u = e


def wall(K, w, mat, z0, z1, wins, surround=0.0, u0=0.0, u1=None):
    """Wall with recessed windows (u0, u1, z0, z1, pane widths), each with a flat cream surround."""
    u1 = w.L if u1 is None else u1
    ak.punched(NoLo(K), w, z0, z1, mat, [o[:4] + (FRAME,) for o in wins], FRAME, depth=0.1, u0=u0, u1=u1)
    with K.tinted(LO_TINT[mat]):
        w.quad(K, "lo_only", CREAM, u0, u1, z0, z1)
    for a, b, c, d, parts in wins:
        panes_only(K, w, a, b, c, d, parts)
        w.quad(K, "lo_only", GLASS, a, b, c, d, 0.07)
        s = surround
        if s:
            with K.tinted(SURROUND):
                w.quad(K, "lo_only", CREAM, a - s, b + s, c - s, d + s, 0.035)
                for q in ((a - s, b + s, d, d + s), (a - s, b + s, c - s, c), (a - s, a, c, d), (b, b + s, c, d)):
                    w.quad(K, "md", CREAM, *q, 0.035)


def panes_only(K, w, u0, u1, z0, z1, parts):
    u, s = u0, sum(parts)
    for p in parts:
        e = u + (u1 - u0) * p / s
        pane(K, w, u + 0.055, e - 0.055, z0 + 0.07, z1 - 0.07, -0.065)
        u = e


def cap(K, level, w, mat, z):
    """Wall from the level top z up to the sloping roof."""
    pr = profile(level, w.a, w.p(w.L, 0, 0)[:2])
    plain(K, mat, [w.p(0, 0, z), w.p(w.L, 0, z)] + [w.p(t * w.L, 0, h - 0.02) for t, h in reversed(pr)], w)


def flat(K, w, n, zt, door=None, notch=False, ribbon=False, wide=False):
    """Stucco over a brick ground floor, two-lite windows about every 3 m [seen]."""
    k = max(1, round(w.L / 3.1)) if w.L > 2.7 else 0
    ww = min(1.35, w.L - 1.6) if not wide else 2.6
    if wide:
        k = 2
    us = [w.L * (i + 0.5) / k for i in range(k)]
    pr = (1, 1)
    up = [(u - ww / 2, u + ww / 2, s * ST + 1.05, s * ST + 2.3, pr) for s in range(1, n) for u in us if not (door and u > 3)]
    if ribbon:                                # [seen sv_north_block_N, sv_E2_from_NW]: one window, then 5 pairs of high panes
        gr = [(us[0] - 0.65, us[0] + 0.65, 0.95, 2.1, pr), (3.1, w.L - 0.4, 0.95, 2.35, (1,) * 5)]
    else:
        gr = [] if notch else [(u - ww / 2, u + ww / 2, 0.95, 2.1, pr) for u in us if not (door and u > 3)]
    wall(K, w, STUCCO, BASE, zt, up, 0.0 if wide else 0.27)
    spans = [(0, door[0]), (door[1], w.L)] if door else [(0, w.L)]
    for a, b in spans:
        wall(K, w, BRICK, 0, BASE, [o for o in gr if a <= o[0] and o[1] <= b], 0, a, b)
    if door:
        w.quad(K, "lo", CREAM, door[0], door[1], BASE - 0.05, BASE)
    if ribbon:                                # low row of panes under the high row
        w.box(K, "md", FRAME, 3.1, w.L - 0.4, 1.4, 1.5, -0.1, -0.04)
    w.box(K, "hi", BRICK, 0, w.L, BASE - 0.09, BASE, 0, 0.04)


def bays(K, level, w, n, zt):
    """Brick over all storeys; one three-sided bay per 3.8-4.8 m under its own gablet, a slot with narrow windows between two."""
    k = max(1, round(w.L / 4.6))
    step, sw, sd = w.L / k, 0.85, 0.5
    for i in range(k):
        c = (i + 0.5) * step
        a, b = i * step + (sw / 2 if i else 0), (i + 1) * step - (sw / 2 if i < k - 1 else 0)
        wall(K, w, BRICK, 0, zt, [(c - 1.25, c + 1.25, 0.85, 2.15, (1, 2.6, 1))], 0, a, b)
        bay(K, level, w, c, n)
        if i:                                 # slot
            u0, u1 = i * step - sw / 2, i * step + sw / 2
            P = w.p
            K.face("md", BRICK, [P(u0, 0, 0), P(u0, -sd, 0), P(u0, -sd, zt), P(u0, 0, zt)], (*w.t, 0))
            K.face("md", BRICK, [P(u1, 0, 0), P(u1, -sd, 0), P(u1, -sd, zt), P(u1, 0, zt)], (-w.t[0], -w.t[1], 0))
            K.face("md", BRICK, [P(u0, 0, zt), P(u1, 0, zt), P(u1, -sd, zt), P(u0, -sd, zt)], (0, 0, -1))
            with K.tinted(SLOT):
                w.quad(K, "md", BRICK, u0, u1, 0, zt, -sd)
                with K.tinted(LO_TINT[BRICK]):
                    w.quad(K, "lo_only", CREAM, u0, u1, 0, zt)
            for s in range(n):
                panes(K, w, u0 + 0.12, u1 - 0.12, s * ST + 0.95, s * ST + 2.25, -sd + 0.02, (1,))
    for u in (0.1, w.L - 0.1):                # downspouts at the ends of the brick piece [seen]
        with K.tinted(FASCIA):
            w.box(K, "hi", ROOF, u - 0.05, u + 0.05, 0.1, zt, 0, 0.1)


def bay(K, level, w, c, n, bw=3.0, out=0.55, sd=0.6):
    u0, u1 = c - bw / 2, c + bw / 2
    pts = [w.p(u0, 0, 0), w.p(u0 + sd, out, 0), w.p(u1 - sd, out, 0), w.p(u1, 0, 0)]
    e = w.p(c, OVER, 0)[:2]
    ze = roof_z(level, e)                     # roof edge
    zs = ze - 0.35
    z0 = BASE - 0.1
    for j, (a, b) in enumerate(zip(pts, pts[1:])):
        F = ak.Wall(a[:2], b[:2])
        with K.tinted(BAY):
            F.quad(K, "lo", CREAM, 0, F.L, z0, zs + (0.75 if j == 1 else 0))
        for s in range(1, n):
            z = s * ST + 1.05
            panes(K, F, 0.04, F.L - 0.04, z, z + 1.5, 0.02, (1,))
            F.quad(K, "lo_only", GLASS, 0.04, F.L - 0.04, z, z + 1.5, 0.04)
            F.box(K, "hi", FRAME, 0, F.L, z - 0.05, z, 0, 0.06)
    with K.tinted(BAY):
        K.poly("md", CREAM, [p[:2] for p in pts], z0, up=False)
    # gablet: yellow-cream front with a half-round opening, brown rakes, small roof back into the main slope
    hw, gf, za, r = 1.75, 0.74, zs + 1.05, 0.62
    arch = [w.p(c + r * math.cos(t), gf, zs + r * math.sin(t)) for t in [math.pi * i / 6 for i in range(7)]]
    with K.tinted(PEDIMENT):
        K.face("lo", CREAM, [w.p(c + hw, gf, zs), w.p(c, gf, za), w.p(c - hw, gf, zs), *arch[::-1]], (*w.n, 0))
    zb, zr = zs + 0.1, za + 0.2
    back = (zr - ze) / SLOPE - OVER
    for sg in (-1, 1):
        u = c + sg * (hw + 0.12)
        K.face("lo", ROOF, [w.p(u, gf + 0.12, zb), w.p(c, gf + 0.12, zr), w.p(c, -back, zr), w.p(u, OVER, zb)], (0, 0, 1))
        with K.tinted(FASCIA):
            K.face("md", ROOF, [w.p(u, gf + 0.12, zb - 0.22), w.p(c, gf + 0.12, zr - 0.24), w.p(c, gf + 0.12, zr), w.p(u, gf + 0.12, zb)], (*w.n, 0))
            K.face("md", ROOF, [w.p(u, gf + 0.12, zb - 0.22), w.p(c, gf + 0.12, zr - 0.24), w.p(c, gf, zr - 0.24), w.p(u, gf, zb - 0.22)], (0, 0, -1))
            K.face("md", ROOF, [w.p(u, gf + 0.12, zb - 0.22), w.p(u, gf + 0.12, zb), w.p(u, OVER, zb), w.p(u, OVER, zb - 0.22)], (sg * w.t[0], sg * w.t[1], 0))
    w.quad(K, "md", CREAM, c - hw, c + hw, zs - 0.02, zs, gf)


# ---------------------------------------------------------------- ENTRANCES ----
def main_porch(K, ring):
    """Glazed screen across the notch, open barrel arch on two round posts in front of it [seen sv Aug 2026, aerial]."""
    a, b = ring[28], ring[32]
    s = ak.Wall(a, b)
    ak.entrance(K, s, 0, s.L, z=0.0, doors=2, leaf=0.9, at=1.25, head=2.2, top=2.6, recess=0.05, glass=GLASS, frame=FRAME,
                wall=CREAM, stone=CONC)
    K.poly("lo", ROOF, [a, ring[29], ring[30], b], 2.75)             # vestibule roof behind the screen
    d, L, hw = unit((10.35, 18.6), (16.9, 17.6)), 6.5, 2.0
    F = ak.Wall((10.35 + d[0] * L + d[1] * hw, 18.6 + d[1] * L - d[0] * hw), (10.35 + d[0] * L - d[1] * hw, 18.6 + d[1] * L + d[0] * hw))
    P, ze, za, zs, r, rise = F.p, 2.72, 3.95, 2.45, 1.05, 0.82
    arc = [(hw + r * math.cos(t), zs + rise * math.sin(t)) for t in [math.pi * i / 8 for i in range(9)]]
    with K.tinted(PEDIMENT):
        K.face("lo", CREAM, [P(u, -0.12, z) for u, z in ((2 * hw - 0.05, zs), (2 * hw - 0.05, ze - 0.05), (hw, za - 0.08), (0.05, ze - 0.05), (0.05, zs), *arc[::-1])], (*F.n, 0))
        with K.tinted((0.92, 0.88, 0.8)):
            for (u0, z0), (u1, z1) in zip(arc, arc[1:]):              # underside of the vault
                K.face("md", CREAM, [P(u0, -0.12, z0), P(u1, -0.12, z1), P(u1, -L, z1), P(u0, -L, z0)], ((hw - (u0 + u1) / 2) * F.t[0], (hw - (u0 + u1) / 2) * F.t[1], -0.5))
            for u0, u1 in ((0, hw - r), (hw + r, 2 * hw)):
                K.face("md", CREAM, [P(u0, -0.12, zs), P(u1, -0.12, zs), P(u1, -L, zs), P(u0, -L, zs)], (0, 0, -1))
            K.face("md", CREAM, [P(hw - r, -L + 0.02, zs), P(hw + r, -L + 0.02, zs), P(hw + r, -L + 0.02, zs + rise), P(hw - r, -L + 0.02, zs + rise)], (*F.n, 0))
    for sg in (-1, 1):
        u = hw + sg * (hw + 0.1)
        side = (sg * F.t[0], sg * F.t[1], 0)
        K.face("lo", ROOF, [P(u, 0, ze), P(hw, 0, za), P(hw, -L, za), P(u, -L, ze)], (0, 0, 1))
        for j in range(1, 6):                 # courses of tiles
            q = j / 6
            with K.tinted((0.78, 0.75, 0.72)):
                ak.rod(K, "hi", ROOF, P(u + (hw - u) * q, 0, ze + (za - ze) * q), P(u + (hw - u) * q, -L, ze + (za - ze) * q), 0.025)
        with K.tinted(FASCIA):
            K.face("md", ROOF, [P(u, 0, ze - 0.27), P(hw, 0, za - 0.27), P(hw, 0, za), P(u, 0, ze)], (*F.n, 0))
            K.face("md", ROOF, [P(u, 0, ze - 0.27), P(hw, 0, za - 0.27), P(hw, -0.12, za - 0.27), P(u, -0.12, ze - 0.27)], (0, 0, -1))
            K.face("lo", ROOF, [P(u, 0, ze - 0.27), P(u, 0, ze), P(u, -L, ze), P(u, -L, ze - 0.27)], side)
        ak.cylinder(K, P(hw + sg * 1.4, -0.45, 0)[:2], 0.19, -0.3, zs, CREAM, n=10)


def sw_door(K, w):
    """Door in the inner corner under a small hipped tile canopy [seen sv_E3_diag, Aug 2026]; leaf colour [inferred]."""
    ak.entrance(K, w, *SW_DOOR, doors=1, leaf=0.95, head=2.2, top=BASE - 0.05, recess=0.5, glass=GLASS, frame=FRAME, wall=BRICK, stone=CONC)
    u0, u1, out, z, r = SW_DOOR[0] - 0.9, w.L, 3.1, 2.8, 0.85
    P = w.p
    a, b, c, d = P(u0, 0, z), P(u0, out, z), P(u1 + 0.6, out, z), P(u1 + 0.6, 2.67, z)
    k, back = P(u1 - 0.75, out - 1.1, z + r), P(u1 - 0.75, 0, z + r)
    K.face("lo", ROOF, [a, b, k, back], (0, 0, 1))
    K.face("lo", ROOF, [b, c, k], (0, 0, 1))
    K.face("lo", ROOF, [c, d, P(u1, 2.67, z + 0.25), k], (0, 0, 1))
    K.face("lo", ROOF, [P(u1, 2.67, z + 0.25), P(u1, 0, z + 0.25), back, k], (0, 0, 1))
    with K.tinted(FASCIA):
        w.box(K, "md", ROOF, u0, u1 - 0.01, z - 0.25, z - 0.01, 0, out)
        ak.Wall(P(u1, 0, 0)[:2], P(u1, 5, 0)[:2]).box(K, "md", ROOF, 2.7, out - 0.01, z - 0.25, z - 0.01, 0, 0.6)


def build():
    K = ak.Kit()
    K.tint.update(TINT)
    ring = mk.ring(O["osm_footprint"])
    off = mk.offset_ring(ring, OVER)
    roofs(K, ring, off)
    roof_details(K, off)
    for i, j, kind in FACES:
        w, level = ak.Wall(ring[i], ring[j]), level_of(i)
        n = STOREYS[level]
        zt = min(z for _, z in profile(level, w.a, w.p(w.L, 0, 0)[:2])) - 0.3
        brick = kind in ("bays", "side")
        if kind == "bays":
            bays(K, level, w, n, zt)
        elif kind == "side":
            wall(K, w, BRICK, 0, zt, [])
        else:
            flat(K, w, n, zt, door=SW_DOOR if kind == "door" else None, notch=kind == "notch", ribbon=kind == "ribbon", wide=kind == "wide")
        cap(K, level, w, BRICK if brick else STUCCO, zt)
        foot(K, w, CONC, DROP)                # foundation down to the sloping ground [lidar]
        if kind != "door":
            w.box(K, "hi", CONC, 0, w.L, 0, 0.12, 0, 0.03)
    main_porch(K, ring)
    sw_door(K, ak.Wall(ring[78], ring[81]))
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Olympus Hall",
                  storeys="2-3 wings, 4 north block",
                  notes="Roof heights from LiDAR (HRDEM 2020) and the City aerial of Sep 2026; bays, slots, windows and porch from Street View "
                        "Aug 2026; window rhythm of the south and west faces [inferred] from the seen ones. See refpack/REFS.md.")


if __name__ == "__main__":
    main()
